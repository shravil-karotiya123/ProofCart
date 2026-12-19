const fs = require('fs');
const path = require('path');

const wfPath = path.join(__dirname, 'product_truth_checker.json');
const raw = fs.readFileSync(wfPath, 'utf8');
const wf = JSON.parse(raw);

const errors = [];
const warnings = [];

// 1. Exact top-level keys
const expectedTopKeys = ['name', 'nodes', 'connections', 'pinData', 'settings', 'active'];
const actualTopKeys = Object.keys(wf);
if (expectedTopKeys.length !== actualTopKeys.length || !expectedTopKeys.every(k => actualTopKeys.includes(k))) {
  errors.push(`Top-level keys mismatch. Expected ${JSON.stringify(expectedTopKeys)}, got ${JSON.stringify(actualTopKeys)}`);
}
if (JSON.stringify(wf.pinData) !== '{}') errors.push('pinData must be {}');
if (JSON.stringify(wf.settings) !== '{"executionOrder":"v1"}') errors.push('settings must be {"executionOrder":"v1"}');
if (wf.active !== false) errors.push('active must be false');

// 2. Nodes validation
const uuidV4Re = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const ids = new Set();
const names = new Set();
const nodeByName = new Map();

for (const n of wf.nodes) {
  for (const req of ['id', 'name', 'type', 'typeVersion', 'position', 'parameters']) {
    if (!(req in n)) errors.push(`Node "${n.name || '?'}" missing required key "${req}"`);
  }
  if (!uuidV4Re.test(n.id)) errors.push(`Node "${n.name}" id "${n.id}" is not UUID v4`);
  if (ids.has(n.id)) errors.push(`Duplicate node id: ${n.id}`);
  ids.add(n.id);
  if (names.has(n.name)) errors.push(`Duplicate node name: ${n.name}`);
  names.add(n.name);
  nodeByName.set(n.name, n);

  if (!Array.isArray(n.position) || n.position.length !== 2 || !n.position.every(v => typeof v === 'number')) {
    errors.push(`Node "${n.name}" position invalid: ${JSON.stringify(n.position)}`);
  }

  // Check for $env references
  const serialized = JSON.stringify(n.parameters);
  if (/\$env\./.test(serialized)) errors.push(`Node "${n.name}" uses forbidden $env reference`);

  // Check for real-looking secret tokens
  if (/sk-[a-zA-Z0-9]{20,}|fc-[a-zA-Z0-9]{20,}/.test(serialized)) {
    errors.push(`Node "${n.name}" appears to contain a real API key`);
  }

  // Validate jsCode syntax
  if (n.type === 'n8n-nodes-base.code') {
    if (n.parameters.mode !== 'runOnceForAllItems') warnings.push(`Code node "${n.name}" mode is ${n.parameters.mode}`);
    try {
      new Function('$input', '$', '$now', 'DateTime', '$execution', n.parameters.jsCode);
    } catch (e) {
      errors.push(`Code node "${n.name}" JS syntax error: ${e.message}`);
    }
    if (!/\breturn\b/.test(n.parameters.jsCode)) {
      errors.push(`Code node "${n.name}" missing return statement`);
    }
  }

  // Validate expression syntax (= {{ ... }}) loosely
  const checkExprs = (obj, pth) => {
    if (typeof obj === 'string' && obj.startsWith('={{') && obj.endsWith('}}')) {
      const inner = obj.slice(3, -2);
      try {
        new Function('$json', '$', '$now', 'DateTime', '$execution', `return (${inner});`);
      } catch (e) {
        errors.push(`Expression syntax error in "${n.name}" at ${pth}: ${e.message}`);
      }
    } else if (Array.isArray(obj)) {
      obj.forEach((v, i) => checkExprs(v, `${pth}[${i}]`));
    } else if (obj && typeof obj === 'object') {
      Object.entries(obj).forEach(([k, v]) => checkExprs(v, `${pth}.${k}`));
    }
  };
  checkExprs(n.parameters, 'parameters');

  // Validate structured output JSON Schema
  if (n.type === '@n8n/n8n-nodes-langchain.outputParserStructured') {
    try {
      const s = JSON.parse(n.parameters.inputSchema);
      if (s.type !== 'object' || !s.properties) errors.push(`Parser "${n.name}" schema missing type=object or properties`);
    } catch (e) {
      errors.push(`Parser "${n.name}" invalid inputSchema JSON: ${e.message}`);
    }
    if (n.parameters.autoFix) {
      if (!n.parameters.prompt.includes('{instructions}') || !n.parameters.prompt.includes('{completion}') || !n.parameters.prompt.includes('{error}')) {
        errors.push(`Parser "${n.name}" retry prompt missing placeholders`);
      }
    }
  }

  // Check httpRequest auth shape
  if (n.type === 'n8n-nodes-base.httpRequest') {
    if (n.parameters.authentication === 'genericCredentialType') {
      const g = n.parameters.genericAuthType;
      if (!g || !n.credentials || !n.credentials[g]) {
        errors.push(`HTTP node "${n.name}" genericAuthType "${g}" missing matching credentials block`);
      }
    }
    if (n.parameters.authentication === 'none' && n.credentials) {
      errors.push(`HTTP node "${n.name}" has credentials block while authentication=none`);
    }
  }
}

// 3. Connections validation
const mainInCount = new Map();
const mergeInputsUsed = new Map();
const subnodeParents = new Map();
const mainOutCount = new Map();

for (const [src, typesObj] of Object.entries(wf.connections)) {
  if (!nodeByName.has(src)) {
    errors.push(`Connection source "${src}" does not exist in nodes`);
    continue;
  }
  const srcNode = nodeByName.get(src);
  for (const [connType, branches] of Object.entries(typesObj)) {
    if (!Array.isArray(branches)) {
      errors.push(`Connection ${src}.${connType} is not an array`);
      continue;
    }
    branches.forEach((targets, srcIdx) => {
      if (!Array.isArray(targets)) return;
      targets.forEach(t => {
        if (!nodeByName.has(t.node)) {
          errors.push(`Connection target "${t.node}" (from "${src}" ${connType}[${srcIdx}]) does not exist`);
          return;
        }
        if (t.type !== connType) {
          errors.push(`Connection type mismatch from "${src}" -> "${t.node}": key=${connType}, target.type=${t.type}`);
        }
        if (connType === 'main') {
          mainInCount.set(t.node, (mainInCount.get(t.node) || 0) + 1);
          mainOutCount.set(`${src}:${srcIdx}`, (mainOutCount.get(`${src}:${srcIdx}`) || 0) + 1);
          const targetNode = nodeByName.get(t.node);
          if (targetNode.type === 'n8n-nodes-base.merge') {
            if (!mergeInputsUsed.has(t.node)) mergeInputsUsed.set(t.node, new Set());
            mergeInputsUsed.get(t.node).add(t.index);
          }
        } else if (connType.startsWith('ai_')) {
          if (!subnodeParents.has(src)) subnodeParents.set(src, []);
          subnodeParents.get(src).push(t.node);
        }
      });
    });
  }
}

// 4. Verify Merge input slots
for (const n of wf.nodes) {
  if (n.type === 'n8n-nodes-base.merge') {
    const declared = n.parameters.numberInputs ?? 2;
    const used = mergeInputsUsed.get(n.name) || new Set();
    for (let i = 0; i < declared; i++) {
      if (!used.has(i)) errors.push(`Merge node "${n.name}" declares numberInputs=${declared} but input index ${i} is unwired`);
    }
    for (const u of used) {
      if (u >= declared) errors.push(`Merge node "${n.name}" wires index ${u} >= numberInputs=${declared}`);
    }
  }
}

// 5. Verify onError: continueErrorOutput pairing
for (const n of wf.nodes) {
  const hasErrWire = (mainOutCount.get(`${n.name}:1`) || 0) > 0;
  const isBranching = ['n8n-nodes-base.if', 'n8n-nodes-base.switch', 'n8n-nodes-base.splitInBatches'].includes(n.type);
  if (n.onError === 'continueErrorOutput' && !hasErrWire) {
    errors.push(`Node "${n.name}" has onError=continueErrorOutput but main[1] is unwired`);
  }
  if (!isBranching && hasErrWire && n.onError !== 'continueErrorOutput') {
    errors.push(`Node "${n.name}" wires main[1] but lacks onError=continueErrorOutput`);
  }
}

// 6. Verify all non-trigger, non-sticky nodes are reachable (main BFS + reverse AI sub-node edges)
const triggerName = wf.nodes.find(n => n.type === 'n8n-nodes-base.webhook')?.name;
const reachable = new Set();
if (triggerName) {
  const queue = [triggerName];
  reachable.add(triggerName);
  while (queue.length > 0) {
    const cur = queue.shift();
    const c = wf.connections[cur]?.main || [];
    for (const branch of c) {
      for (const edge of branch) {
        if (!reachable.has(edge.node)) {
          reachable.add(edge.node);
          queue.push(edge.node);
        }
      }
    }
  }
}

// Propagate reachability backwards from AI parents to AI sub-nodes (fixed-point loop)
let changed = true;
while (changed) {
  changed = false;
  for (const [sub, parents] of subnodeParents.entries()) {
    if (!reachable.has(sub) && parents.some(p => reachable.has(p))) {
      reachable.add(sub);
      changed = true;
    }
  }
}

for (const n of wf.nodes) {
  if (n.type === 'n8n-nodes-base.stickyNote') continue;
  if (!reachable.has(n.name)) {
    errors.push(`Node "${n.name}" (${n.type}) is NOT reachable from webhook trigger`);
  }
}

// 7. Verify all $('Node Name') references inside expressions and jsCode exist
const refRe = /\$\(\s*['"]([^'"]+)['"]\s*\)/g;
for (const n of wf.nodes) {
  const blob = JSON.stringify(n.parameters);
  let m;
  while ((m = refRe.exec(blob)) !== null) {
    if (!nodeByName.has(m[1])) {
      errors.push(`Node "${n.name}" references non-existent node $('${m[1]}')`);
    }
  }
}

// 8. Check for duplicate positions among non-sticky nodes
const posMap = new Map();
for (const n of wf.nodes) {
  if (n.type === 'n8n-nodes-base.stickyNote') continue;
  const key = n.position.join(',');
  if (posMap.has(key)) warnings.push(`Overlapping position [${key}]: "${posMap.get(key)}" and "${n.name}"`);
  posMap.set(key, n.name);
}

console.log(`Nodes: ${wf.nodes.length} | Connection sources: ${Object.keys(wf.connections).length}`);
console.log(`Raw JSON bytes: ${raw.length}`);
if (warnings.length) console.log('WARNINGS:', warnings);
if (errors.length) {
  console.error('ERRORS:', errors);
  process.exit(1);
}
console.log('ALL STRUCTURAL CHECKS PASSED!');
