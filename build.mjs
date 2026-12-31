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

const ldJson = JSON.stringify({
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'WebApplication',
      name: 'PromptClone',
      alternateName: 'PromptClone Party Game',
      url: 'https://promptclone.party/',
      image: 'https://promptclone.party/assets/og-card.jpg?v=xmas3',
      applicationCategory: 'GameApplication',
      genre: ['Party Game', 'AI Art Game', 'Christmas Party Game', 'Trivia & Word Game'],
      operatingSystem: 'Any (iOS, Android, macOS, Windows via Web Browser)',
      browserRequirements: 'Requires Safari, Chrome, Edge, or Firefox. Zero app download.',
      inLanguage: 'en',
      isAccessibleForFree: true,
      description: 'PromptClone is a browser-based Christmas and holiday AI party game for 2 to 40 players. Guests scan a QR code on their phones with zero app download, study a studio holiday artwork, race to describe it in their own words, and watch AI recreate everyone\'s picture side-by-side.',
      audience: {
        '@type': 'PeopleAudience',
        audienceType: 'Families, Christmas parties, office holiday mixers, team events, friends',
      },
      offers: [
        {
          '@type': 'Offer',
          name: 'Free Trial Round',
          price: '0',
          priceCurrency: 'USD',
          description: '1 full free trial round included before buying so you can test PromptClone live with your group.',
          availability: 'https://schema.org/InStock',
        },
        {
          '@type': 'Offer',
          name: '48-Hour Party Pass',
          price: '12.99',
          priceCurrency: 'USD',
          description: 'One-time pass with 80 live AI images for 1–2 holiday parties (up to 15 guests, active 48 hours). No subscription.',
          availability: 'https://schema.org/InStock',
        },
        {
          '@type': 'Offer',
          name: 'Holiday Season Pass',
          price: '29.99',
          priceCurrency: 'USD',
          description: 'One-time pass with 250 live AI images for Christmas, New Year\'s & family nights (active 90 days). No subscription.',
          availability: 'https://schema.org/InStock',
        },
        {
          '@type': 'Offer',
          name: 'Corporate Event Pass',
          price: '149',
          priceCurrency: 'USD',
          description: 'One-time pass with 800 live AI images for office holiday parties and client mixers up to 40 guests (active 14 days). Automatic Stripe receipt for expensing.',
          availability: 'https://schema.org/InStock',
        },
      ],
    },
    {
      '@type': 'FAQPage',
      mainEntity: [
        {
          '@type': 'Question',
          name: 'Do guests need to download an app or sign up to play PromptClone?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'No. Guests simply scan the host QR code with their normal phone camera, enter their name, and start playing in Safari or Chrome in under 5 seconds.',
          },
        },
        {
          '@type': 'Question',
          name: 'Do I need a TV or laptop to host PromptClone?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'No. Your phone is all you need to host and play. Connecting a TV or laptop is completely optional for big-screen viewing.',
          },
        },
        {
          '@type': 'Question',
          name: 'How many people can play at a Christmas or office holiday party?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'PromptClone works for 2 to 20+ players at family and friend gatherings, and up to 40 guests with the Corporate Event Pass. Built-in kid-safe filtering keeps rounds family- and office-friendly.',
          },
        },
        {
          '@type': 'Question',
          name: 'How is PromptClone similar to Jackbox?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'Like Jackbox, everyone uses their own smartphone as a controller via a quick room code or QR scan. Unlike Jackbox, PromptClone runs 100% in any web browser with zero console or Steam download, lets hosts run a party from just a phone, and uses live AI image generation and judging every round.',
          },
        },
        {
          '@type': 'Question',
          name: 'How much does PromptClone cost?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'Every host gets 1 free trial round to try the game first. One-time Party Passes start at $12.99 (80 live AI images / 48 hours), $29.99 Holiday Season Pass (250 images / 90 days), or $149 Corporate Event Pass (800 images / 14 days for up to 40 guests). Only the host needs a pass; all guests play free. All purchases are one-time with no subscription and all sales are final.',
          },
        },
      ],
    },
  ],
});

const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <script async src="https://www.googletagmanager.com/gtm.js?id=GTM-KGPC59JN"></script>
  <script>
    window.dataLayer = window.dataLayer || [];
    function gtag(){dataLayer.push(arguments);}
    gtag('js', new Date());
  </script>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <title>PromptClone - Christmas &amp; Holiday AI Party Game on Phones</title>
  <meta name="description" content="Play PromptClone at Christmas &amp; office parties (2-40 players). Guests scan a QR on their phones - no app download - to recreate holiday art with AI. Try free!" />
  <meta name="robots" content="index, follow, max-image-preview:large" />
  <link rel="canonical" href="https://promptclone.party/" />
  <meta property="og:site_name" content="PromptClone" />
  <meta property="og:url" content="https://promptclone.party/" />
  <meta property="og:title" content="PromptClone - The AI Christmas &amp; Holiday Party Game on Phones" />
  <meta property="og:description" content="Jackbox meets AI Art in your browser! Guests scan a QR code (zero app download), reverse-prompt the same holiday artwork, and compete for the closest AI match. Free trial round at promptclone.party!" />
  <meta property="og:type" content="website" />
  <meta property="og:image" content="https://promptclone.party/assets/og-card.jpg?v=xmas3" />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta property="og:image:alt" content="PromptClone - Christmas &amp; Holiday AI Party Game with Santa's sleigh, glowing tree, presents, and holiday artwork cards" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="PromptClone - Christmas &amp; Holiday AI Party Game (No Download)" />
  <meta name="twitter:description" content="Scan QR, describe the holiday artwork fast, and watch AI clone every guest's prompt live! Great for 2-40 players. Free trial round included." />
  <meta name="twitter:image" content="https://promptclone.party/assets/og-card.jpg?v=xmas3" />
  <meta name="theme-color" content="#0F3D29" />
  <link rel="icon" type="image/svg+xml" href="/assets/favicon.svg?v=xmas2" />
  <link rel="icon" type="image/png" sizes="32x32" href="/assets/favicon-32.png?v=xmas2" />
  <link rel="alternate icon" href="/favicon.ico?v=xmas2" sizes="any" />
  <link rel="apple-touch-icon" sizes="180x180" href="/assets/apple-touch-icon.png?v=xmas2" />
  <link rel="manifest" href="/site.webmanifest?v=xmas2" />
  <meta name="apple-mobile-web-app-title" content="PromptClone" />
  <script type="application/ld+json">${ldJson}</script>
  <script>
    (function(){try{var q=new URLSearchParams(location.search).get('theme'),ov=q||localStorage.getItem('pc26_theme_override_v1')||'';var ok={nye:1,christmas:1,superbowl:1,valentines:1,stpatricks:1,cincodemayo:1,spring:1,july4:1,summer:1,halloween:1,thanksgiving:1,party:1};var id=ok[ov]?ov:(function(){var n=new Date(),y=n.getFullYear(),m=n.getMonth()+1,d=n.getDate();if((m===12&&d>=26)||(m===1&&d<=5))return'nye';if(m===12&&d<=25)return'christmas';if(m===2){var s=1+((7-new Date(y,1,1).getDay())%7)+7;if(d>=s-2&&d<=s)return'superbowl';if(d<=16)return'valentines';return'party';}if(m===3&&d>=10&&d<=20)return'stpatricks';if(m===5&&d>=1&&d<=6)return'cincodemayo';if((m===3&&d>=21)||m===4||m===5)return'spring';if(m===7&&d>=1&&d<=6)return'july4';if(m>=6&&m<=8)return'summer';if(m===10||(m===11&&d<=2))return'halloween';if(m===11&&d>=3)return'thanksgiving';return'party';})();document.documentElement.dataset.theme=id;}catch(_){}})();
  </script>
  <style>
${css}
  </style>
</head>
<body>
  <div id="app">
    <main style="max-width:960px;margin:0 auto;padding:24px 16px;font-family:system-ui,-apple-system,sans-serif;">
      <header>
        <h1>PromptClone — The AI Christmas &amp; Holiday Party Game on Your Phones</h1>
        <p>The zero-download browser party game for Christmas parties, office holiday mixers, and family game nights (2 to 40 players). Guests scan a QR code on their phone, study a festive studio artwork, race to describe it in their own words, and watch AI recreate every player's picture side-by-side.</p>
      </header>
      <section>
        <h2>How PromptClone Works in 3 Steps</h2>
        <ol>
          <li><strong>Open on Any Device:</strong> Host right from your phone, laptop, or TV (a TV or laptop is optional).</li>
          <li><strong>Guests Scan the QR Code:</strong> Zero app install, zero login — everyone joins live in 4 seconds on iPhone or Android.</li>
          <li><strong>Describe &amp; Reveal:</strong> Everyone writes a short description of the target artwork before the timer runs out. AI generates every guest's image, scores the closest match, and builds a shareable Round Recap Card.</li>
        </ol>
      </section>
      <section>
        <h2>One-Time Party Passes (No Subscriptions)</h2>
        <ul>
          <li><strong>Free Trial Round:</strong> 1 free trial round included before purchasing.</li>
          <li><strong>48-Hour Party Pass — $12.99:</strong> 80 live AI images for 1–2 parties (up to 15 guests).</li>
          <li><strong>Holiday Season Pass — $29.99:</strong> 250 live AI images for Christmas, New Year's &amp; family nights (active 90 days).</li>
          <li><strong>Corporate Event Pass — $149:</strong> 800 live AI images for office holiday parties &amp; mixers up to 40 guests (active 14 days, automatic Stripe receipt for expensing).</li>
        </ul>
      </section>
      <section>
        <h2>Party Guides</h2>
        <ul>
          <li><a href="/christmas-party-game">Christmas Party Game for Families &amp; Adults (No Download)</a></li>
          <li><a href="/office-holiday-party-game">Office Holiday Party Game for Teams &amp; Client Mixers</a></li>
          <li><a href="/jackbox-alternative">Best Browser Jackbox Alternative on Phones</a></li>
        </ul>
      </section>
    </main>
  </div>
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
