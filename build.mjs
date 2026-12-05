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
  <meta name="theme-color" content="#C85525" />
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

console.log(`Built index.html (${(html.length / 1024).toFixed(1)} KB) + synced worker/public/`);
