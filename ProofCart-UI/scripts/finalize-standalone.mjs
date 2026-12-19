import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const distDir = path.join(rootDir, 'dist');

function buildHtml({ assetPrefix, inlineBaseScript }) {
  const baseTag = inlineBaseScript
    ? `    <script>window.__PROOFCART_ASSET_BASE__ = ${JSON.stringify(inlineBaseScript)};</script>\n`
    : '';

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>ProofCart — Product Truth &amp; Evidence Checker</title>
    <meta
      name="description"
      content="See the facts, claims, and sources behind every product. Check listings, spot misleading specs, and compare products fairly before buying."
    />
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link
      href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=Noto+Sans+Devanagari:wght@400;500;700&family=Noto+Sans+Gujarati:wght@400;500;700&family=Plus+Jakarta+Sans:wght@500;600;700;800&display=swap"
      rel="stylesheet"
    />
${baseTag}    <link rel="stylesheet" href="${assetPrefix}assets/app.css" />
    <script defer src="${assetPrefix}assets/app.js"></script>
  </head>
  <body>
    <div id="root"></div>
    <noscript>
      <div style="font-family: Arial, sans-serif; padding: 32px; max-width: 600px; margin: 40px auto; border: 1px solid #d2d2d2; background: #fff;">
        <h1 style="margin: 0 0 8px;">ProofCart requires JavaScript</h1>
        <p style="margin: 0; color: #565656;">Enable JavaScript in your browser to inspect product reports, comparisons, and the scroll animation.</p>
      </div>
    </noscript>
  </body>
</html>
`;
}

// Sanity check generated classic bundle files
const jsPath = path.join(distDir, 'assets', 'app.js');
const cssPath = path.join(distDir, 'assets', 'app.css');
if (!fs.existsSync(jsPath)) {
  throw new Error(`Missing built JS bundle: ${jsPath}`);
}
if (!fs.existsSync(cssPath)) {
  throw new Error(`Missing built CSS bundle: ${cssPath}`);
}

const jsSource = fs.readFileSync(jsPath, 'utf8');
if (/\bimport\.meta\b/.test(jsSource)) {
  console.warn('Warning: found import.meta token in classic IIFE bundle!');
}

// 1. Portable dist/index.html (works via file:// or any static host)
fs.writeFileSync(
  path.join(distDir, 'index.html'),
  buildHtml({ assetPrefix: './', inlineBaseScript: null }),
  'utf8'
);

// 2. Root H:\ProofCart\index.html (double-clicking the project's index.html opens the full app directly via file://)
fs.writeFileSync(
  path.join(rootDir, 'index.html'),
  buildHtml({ assetPrefix: './dist/', inlineBaseScript: './dist/' }),
  'utf8'
);

const frameCount = fs.existsSync(path.join(distDir, 'images', 'production'))
  ? fs.readdirSync(path.join(distDir, 'images', 'production')).length
  : 0;
const productCount = fs.existsSync(path.join(distDir, 'images', 'products'))
  ? fs.readdirSync(path.join(distDir, 'images', 'products')).length
  : 0;

console.log(
  `Standalone index.html written at root and dist/ (assets/app.js + app.css, ${frameCount} frames, ${productCount} product images).`
);
