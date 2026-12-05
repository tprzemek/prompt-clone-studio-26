import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const read = (rel) => fs.readFileSync(path.join(__dirname, rel), 'utf8');

const css = read('src/styles.css');
const scripts = [
  read('src/qr.js'),
  read('src/audio.js'),
  read('src/art.js'),
  read('src/data.js'),
  read('src/sync.js'),
  read('src/games.js'),
  read('src/app.js'),
].join('\n\n');

const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <title>PromptClone — The AI Reverse-Prompt Party Game (promptclone.party)</title>
  <meta name="description" content="Study the picture, describe it in your own words, and watch AI regenerate everyone's prompt side-by-side! Zero app download — guests join in 4 seconds via QR code." />
  <meta property="og:title" content="PromptClone — The AI Reverse-Prompt Party Game" />
  <meta property="og:description" content="Jackbox meets AI Art! Everyone scans the QR code, reverse-prompts the same studio picture, and competes for the closest AI match. Play free at promptclone.party!" />
  <meta property="og:type" content="website" />
  <meta name="theme-color" content="#0F3D29" />
  <link rel="icon" type="image/svg+xml" href="/assets/favicon.svg?v=xmas2" />
  <link rel="icon" type="image/png" sizes="32x32" href="/assets/favicon-32.png?v=xmas2" />
  <link rel="alternate icon" href="/favicon.ico?v=xmas2" sizes="any" />
  <link rel="apple-touch-icon" sizes="180x180" href="/assets/apple-touch-icon.png?v=xmas2" />
  <link rel="manifest" href="/site.webmanifest?v=xmas2" />
  <meta name="apple-mobile-web-app-title" content="PromptClone" />
  <meta property="og:image" content="https://promptclone.party/assets/icon-512.png?v=xmas2" />
  <meta name="twitter:card" content="summary" />
  <style>
${css}
  </style>
</head>
<body>
  <div id="app"></div>
  <script>
${scripts}
  </script>
</body>
</html>
`;

fs.writeFileSync(path.join(__dirname, 'index.html'), html, 'utf8');

// Mirror clean static bundle (index.html + assets/) into worker/public/ for Cloudflare Workers Assets!
const workerPub = path.join(__dirname, 'worker', 'public');
const workerAssets = path.join(workerPub, 'assets');
fs.mkdirSync(workerAssets, { recursive: true });
fs.writeFileSync(path.join(workerPub, 'index.html'), html, 'utf8');
const srcAssets = path.join(__dirname, 'assets');
if (fs.existsSync(srcAssets)) {
  for (const f of fs.readdirSync(srcAssets)) {
    if (/\.(jpe?g|png|webp|svg|ico)$/i.test(f)) {
      fs.copyFileSync(path.join(srcAssets, f), path.join(workerAssets, f));
    }
  }
}

// Root-level icon files browsers request automatically (/favicon.ico) + home-screen manifest
const manifest = JSON.stringify({
  name: 'PromptClone — AI Reverse-Prompt Party Game',
  short_name: 'PromptClone',
  start_url: '/',
  display: 'standalone',
  background_color: '#0F3D29',
  theme_color: '#0F3D29',
  icons: [
    { src: '/assets/icon-192.png', sizes: '192x192', type: 'image/png' },
    { src: '/assets/icon-512.png', sizes: '512x512', type: 'image/png' },
    { src: '/assets/favicon.svg', sizes: 'any', type: 'image/svg+xml' },
  ],
}, null, 2);
for (const dir of [__dirname, workerPub]) {
  fs.writeFileSync(path.join(dir, 'site.webmanifest'), manifest, 'utf8');
  if (fs.existsSync(path.join(srcAssets, 'favicon.ico'))) {
    fs.copyFileSync(path.join(srcAssets, 'favicon.ico'), path.join(dir, 'favicon.ico'));
  }
}

console.log(`Built index.html (${(html.length / 1024).toFixed(1)} KB) + synced worker/public/`);
