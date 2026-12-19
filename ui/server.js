const http = require('http');
const https = require('https');
const fs = require('fs');
const path = require('path');

const PORT = Number(process.env.PORT || 8787);
const HTML_PATH = path.join(__dirname, 'index.html');

// Strictly allowlisted ProofCart webhook targets (no arbitrary proxy / SSRF)
const TARGETS = {
  test: 'https://shravil.app.n8n.cloud/webhook-test/check-product',
  prod: 'https://shravil.app.n8n.cloud/webhook/check-product',
};

function sendJson(res, status, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(body);
}

function proxyToN8n(targetUrl, payloadStr, res) {
  const u = new URL(targetUrl);
  const req = https.request(
    {
      hostname: u.hostname,
      port: u.port || 443,
      path: u.pathname + u.search,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(payloadStr),
      },
      timeout: 180000,
    },
    (upstream) => {
      const chunks = [];
      upstream.on('data', (c) => chunks.push(c));
      upstream.on('end', () => {
        const raw = Buffer.concat(chunks);
        res.writeHead(upstream.statusCode || 502, {
          'Content-Type': upstream.headers['content-type'] || 'application/json; charset=utf-8',
          'Cache-Control': 'no-store',
        });
        res.end(raw);
      });
    }
  );

  req.on('timeout', () => {
    req.destroy(new Error('Upstream n8n webhook timed out after 180s'));
  });
  req.on('error', (err) => {
    sendJson(res, 502, {
      error: 'proxy_error',
      message: `Failed to reach n8n webhook: ${err.message}`,
    });
  });

  req.write(payloadStr);
  req.end();
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url || '/', `http://127.0.0.1:${PORT}`);

  if (req.method === 'GET' && (url.pathname === '/' || url.pathname === '/index.html')) {
    fs.readFile(HTML_PATH, (err, content) => {
      if (err) {
        sendJson(res, 500, { error: 'read_error', message: 'Could not read index.html' });
        return;
      }
      res.writeHead(200, {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'no-store',
      });
      res.end(content);
    });
    return;
  }

  if (req.method === 'GET' && url.pathname === '/health') {
    sendJson(res, 200, { status: 'ok', proxy: 'proofcart-local-ui' });
    return;
  }

  if (req.method === 'POST' && url.pathname === '/api/check-product') {
    const chunks = [];
    let size = 0;
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > 1_000_000) {
        sendJson(res, 413, { error: 'payload_too_large', message: 'Request exceeds 1 MB limit.' });
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      let envelope;
      try {
        envelope = JSON.parse(Buffer.concat(chunks).toString('utf8'));
      } catch {
        sendJson(res, 400, { error: 'bad_json', message: 'Invalid JSON sent to local proxy.' });
        return;
      }
      const mode = envelope?.mode === 'test' ? 'test' : 'prod';
      const payload = envelope?.payload ?? {};
      proxyToN8n(TARGETS[mode], JSON.stringify(payload), res);
    });
    return;
  }

  sendJson(res, 404, { error: 'not_found', message: 'Route not found.' });
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`ProofCart Test Console running at http://127.0.0.1:${PORT}`);
  console.log('Proxying /api/check-product server-side to n8n (no CORS errors).');
  console.log('Press Ctrl+C to stop.');
});
