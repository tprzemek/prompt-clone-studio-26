// Automated QA Suite for PromptClone Cloudflare Worker Backend (worker/src/index.js)
// Tests /api/info, credit gating (free 6/day -> 402), kid-safe moderation, VIP Host Code,
// Stripe HMAC-SHA256 webhook verification, /api/pass/claim, /api/pass/status, /api/ai/grade, R2 media, and /api/waitlist!

import worker from './worker/src/index.js';

function assert(cond, msg) {
  if (!cond) throw new Error('ASSERTION FAILED: ' + msg);
  console.log('  ✅', msg);
}

// In-memory KV & R2 mocks
function createMockKV() {
  const map = new Map();
  return {
    async get(k) { return map.has(k) ? map.get(k) : null; },
    async put(k, v) { map.set(k, String(v)); },
    async delete(k) { map.delete(k); },
    async list({ prefix = '' } = {}) {
      const keys = [];
      for (const k of map.keys()) if (k.startsWith(prefix)) keys.push({ name: k });
      return { keys };
    },
  };
}

function createMockR2() {
  const map = new Map();
  return {
    async put(k, body, opts = {}) { map.set(k, { body, opts }); },
    async get(k) {
      const hit = map.get(k);
      if (!hit) return null;
      return {
        body: hit.body,
        writeHttpMetadata(h) {
          if (hit.opts?.httpMetadata?.contentType) h.set('Content-Type', hit.opts.httpMetadata.contentType);
        },
      };
    },
  };
}

async function signStripe(rawBody, secret) {
  const ts = Math.floor(Date.now() / 1000);
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const mac = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(`${ts}.${rawBody}`));
  const v1 = Array.from(new Uint8Array(mac), b => b.toString(16).padStart(2, '0')).join('');
  return `t=${ts},v1=${v1}`;
}

async function main() {
  console.log('\n🧪 Starting PromptClone Commercial Worker Backend QA...\n');

  const env = {
    STORE: createMockKV(),
    MEDIA: createMockR2(),
    GEMINI_API_KEY: 'test_gemini_key',
    STRIPE_SECRET_KEY: 'sk_test_12345',
    STRIPE_WEBHOOK_SECRET: 'whsec_test_secret_999',
    VIP_HOST_CODE: 'HolidayVIP2026',
    RESEND_API_KEY: 're_test_12345',
    RESEND_AUDIENCE_ID: 'aud_test_123',
    PUBLIC_URL: 'https://promptclone.party',
    FREE_DAILY_LIMIT: '2', // Use 2 for fast exhaustion test
  };

  let resendEmailsSent = 0;
  let resendContactsAdded = 0;

  // Mock outbound Gemini, Stripe & Resend API calls cleanly
  const origFetch = globalThis.fetch;
  globalThis.fetch = async (url, init) => {
    const u = String(url);
    if (u.includes('api.resend.com/emails')) {
      resendEmailsSent += 1;
      return new Response(JSON.stringify({ id: 'email_test_001' }), {
        status: 200, headers: { 'Content-Type': 'application/json' },
      });
    }
    if (u.includes('api.resend.com/audiences/')) {
      resendContactsAdded += 1;
      return new Response(JSON.stringify({ id: 'contact_test_001' }), {
        status: 200, headers: { 'Content-Type': 'application/json' },
      });
    }
    if (u.includes('generativelanguage.googleapis.com') && (u.includes('flash-image') || u.includes('nano-banana'))) {
      return new Response(JSON.stringify({
        candidates: [{
          content: {
            parts: [{ inlineData: { mimeType: 'image/jpeg', data: Buffer.from('fakejpgbytes').toString('base64') } }],
          },
        }],
      }), { status: 200, headers: { 'Content-Type': 'application/json' } });
    }
    if (u.includes('generativelanguage.googleapis.com') && (u.includes('gemini-2.5-flash') || u.includes('gemini-3-flash'))) {
      return new Response(JSON.stringify({
        candidates: [{
          content: {
            parts: [{
              text: JSON.stringify({
                subject: 27, setting: 18, props: 17, style: 14, composition: 13,
                notes: { subject: 'Exact match', setting: 'Snowy village', props: 'Candy lifts', style: '3D miniature', composition: 'Warm glow' },
                comment: 'Outstanding holiday recreation with spot-on lighting and candy cane ski lifts.',
              }),
            }],
          },
        }],
      }), { status: 200, headers: { 'Content-Type': 'application/json' } });
    }
    if (u.includes('api.stripe.com/v1/checkout/sessions')) {
      return new Response(JSON.stringify({
        id: 'cs_test_checkout_001',
        url: 'https://checkout.stripe.com/c/pay/cs_test_checkout_001',
        payment_status: 'paid',
        metadata: { tier: 'night', roomCode: 'ABCD' },
        customer_details: { email: 'host@example.com' },
      }), { status: 200, headers: { 'Content-Type': 'application/json' } });
    }
    return origFetch(url, init);
  };

  const req = (path, opts = {}) => new Request(`https://promptclone.party${path}`, {
    headers: { 'CF-Connecting-IP': '203.0.113.10', ...(opts.headers || {}) },
    ...opts,
  });

  // 1. /api/info
  const info = await (await worker.fetch(req('/api/info'), env)).json();
  assert(info.mode === 'worker' && info.managedAI && info.stripeEnabled && info.vipEnabled, '/api/info advertises worker + managedAI + stripeEnabled + vipEnabled');

  // 2. Kid-safe moderation
  const modRes = await worker.fetch(req('/api/ai/generate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ prompt: 'explicit gore scene' }),
  }), env);
  assert(modRes.status === 400, 'Kid-safe prompt filter blocks unsafe prompts with HTTP 400');

  // 3. Free trial credit gating (limit = 2 -> 3rd returns 402!)
  const g1 = await worker.fetch(req('/api/ai/generate', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ prompt: 'gingerbread ski resort at dusk' }),
  }), env);
  const g1j = await g1.json();
  assert(g1.status === 200 && g1j.remaining === 1 && g1j.url?.startsWith('/api/media/'), `Free demo #1 generated + stored in R2 (${g1j.url})`);

  // Verify R2 media serves back cleanly
  const mediaRes = await worker.fetch(req(g1j.url), env);
  assert(mediaRes.status === 200 && mediaRes.headers.get('Content-Type') === 'image/jpeg', 'R2 media endpoint serves generated image cleanly');

  const g2 = await worker.fetch(req('/api/ai/generate', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ prompt: 'baroque bulldog in christmas sweater' }),
  }), env);
  assert(g2.status === 200, 'Free demo #2 succeeded (0 remaining)');

  const g3 = await worker.fetch(req('/api/ai/generate', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ prompt: 'cyberpunk hover santa' }),
  }), env);
  assert(g3.status === 402, 'Free demo #3 cleanly gated with HTTP 402 upgrade prompt!');

  // 4. VIP Host Code redemption + unlimited generation
  const badVip = await worker.fetch(req('/api/pass/vip', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ code: 'WrongCode' }),
  }), env);
  assert(badVip.status === 401, 'Wrong VIP Host Code rejected with HTTP 401');

  const okVip = await (await worker.fetch(req('/api/pass/vip', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ code: 'HolidayVIP2026' }),
  }), env)).json();
  assert(okVip.ok && okVip.passToken?.startsWith('vip_'), 'Valid VIP Host Code minted signed VIP token');

  const vipGen = await worker.fetch(req('/api/ai/generate', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ prompt: 'origami polar bear orchestra', passToken: okVip.passToken }),
  }), env);
  assert(vipGen.status === 200, 'VIP Host token bypasses free cap for unlimited party hosting!');

  // 5. Stripe Checkout creation
  const co = await (await worker.fetch(req('/api/checkout', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ tier: 'season', roomCode: 'XMAS' }),
  }), env)).json();
  assert(co.ok && co.url.includes('checkout.stripe.com'), 'Stripe Checkout session created cleanly');

  // 6. Stripe Webhook HMAC verification + Pass minting + Claim + Credit deduction
  const evtBody = JSON.stringify({
    type: 'checkout.session.completed',
    data: {
      object: {
        id: 'cs_live_season_777',
        payment_status: 'paid',
        metadata: { tier: 'season' },
        customer_details: { email: 'guest@clientparty.com' },
      },
    },
  });
  const badSigRes = await worker.fetch(req('/api/stripe-webhook', {
    method: 'POST', headers: { 'Stripe-Signature': 't=123,v1=deadbeef' }, body: evtBody,
  }), env);
  assert(badSigRes.status === 400, 'Forged Stripe webhook rejected with HTTP 400');

  const goodSig = await signStripe(evtBody, env.STRIPE_WEBHOOK_SECRET);
  const goodWhRes = await worker.fetch(req('/api/stripe-webhook', {
    method: 'POST', headers: { 'Stripe-Signature': goodSig }, body: evtBody,
  }), env);
  assert(goodWhRes.status === 200, 'Valid HMAC-SHA256 Stripe webhook verified & minted Season Pass');

  const claimed = await (await worker.fetch(req('/api/pass/claim?session_id=cs_live_season_777'), env)).json();
  assert(claimed.ok && claimed.passToken?.startsWith('pass_') && claimed.pass.creditsRemaining === 250,
    'Claimed paid Holiday Season Pass (250 credits)');

  const paidGen = await (await worker.fetch(req('/api/ai/generate', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ prompt: 'art deco tuxedo cat with champagne', passToken: claimed.passToken }),
  }), env)).json();
  assert(paidGen.ok && paidGen.remaining === 249, 'Paid Season Pass decremented cleanly (250 -> 249 credits)');

  // 7. Managed 5-Axis Vision Grading
  const vRes = await (await worker.fetch(req('/api/ai/grade', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      targetDataUrl: 'data:image/jpeg;base64,AAAA',
      playerDataUrl: 'data:image/jpeg;base64,BBBB',
      playerPrompt: 'gingerbread ski resort',
      playerName: 'Sarah',
    }),
  }), env)).json();
  assert(vRes.score === 89 && vRes.axes.length === 5, `Managed 5-axis Vision grader returned exact score (${vRes.score}% across 5 axes)`);

  // 8. Waitlist Capture, Resend Email Delivery & Protected Owner Export (JSON + CSV)
  const wl = await (await worker.fetch(req('/api/waitlist', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'sarah.client@company.com', name: 'Sarah', roomCode: 'XMAS' }),
  }), env)).json();
  assert(wl.ok && wl.emailed === true && resendEmailsSent === 1 && resendContactsAdded === 1,
    'Waitlist captured guest email into KV, sent host link via Resend, and synced Audience contact');

  const unauthExp = await worker.fetch(req('/api/waitlist/export?vip=wrong'), env);
  assert(unauthExp.status === 401, 'Waitlist export protected by VIP_HOST_CODE (401 on bad code)');

  const exp = await (await worker.fetch(req('/api/waitlist/export?vip=HolidayVIP2026'), env)).json();
  assert(exp.count === 1 && exp.leads[0].email === 'sarah.client@company.com', 'Owner exported captured guest waitlist leads cleanly');

  const csvExp = await worker.fetch(req('/api/waitlist/export?vip=HolidayVIP2026&format=csv'), env);
  const csvTxt = await csvExp.text();
  assert(csvExp.status === 200 && csvTxt.includes('sarah.client@company.com'), 'Owner exported subscribers CSV cleanly');

  // 9. SEO & AI-Search Discovery (/robots.txt, /sitemap.xml, /llms.txt, Markdown Negotiation, Content Signals, static landing pages)
  const robotsRes = await worker.fetch(req('/robots.txt'), env);
  const robotsTxt = await robotsRes.text();
  assert(robotsTxt.includes('Sitemap: https://promptclone.party/sitemap.xml') && robotsTxt.includes('Content-signal: search=yes, ai-input=yes, ai-train=yes'),
    '/robots.txt serves valid sitemap pointer + Content-signal directives');

  const mdHomeRes = await worker.fetch(req('/', { headers: { Accept: 'text/markdown' } }), env);
  const mdHomeTxt = await mdHomeRes.text();
  assert(mdHomeRes.status === 200
    && (mdHomeRes.headers.get('content-type') || '').includes('text/markdown')
    && (mdHomeRes.headers.get('vary') || '').includes('Accept')
    && (mdHomeRes.headers.get('content-signal') || '').includes('search=yes')
    && (mdHomeRes.headers.get('link') || '').includes('/llms.txt')
    && mdHomeTxt.includes('# PromptClone'),
    'GET / with Accept: text/markdown returns clean Markdown + Content-Signal + Link headers');

  const mdGuideRes = await worker.fetch(req('/christmas-party-game', { headers: { Accept: 'text/markdown' } }), env);
  const mdGuideTxt = await mdGuideRes.text();
  assert(mdGuideRes.status === 200
    && (mdGuideRes.headers.get('content-type') || '').includes('text/markdown')
    && mdGuideTxt.includes('# The Hilarious Christmas Party Game'),
    'GET /christmas-party-game with Accept: text/markdown returns Markdown guide');

  const sitemapXml = await (await worker.fetch(req('/sitemap.xml'), env)).text();
  assert(
    sitemapXml.includes('<loc>https://promptclone.party/prompt-engineering-game-for-teams</loc><lastmod>2026-12-31</lastmod>')
    && sitemapXml.includes('<loc>https://promptclone.party/super-bowl-party-game</loc><lastmod>2026-12-31</lastmod>')
    && sitemapXml.includes('<loc>https://promptclone.party/jackbox-alternative</loc><lastmod>2026-12-30</lastmod>'),
    '/sitemap.xml lists all SEO landing pages with honest staggered lastmod dates'
  );

  const llmsTxt = await (await worker.fetch(req('/llms.txt'), env)).text();
  assert(
    llmsTxt.includes('PromptClone') && llmsTxt.includes('$12.99') && llmsTxt.includes('/prompt-engineering-game-for-teams') && llmsTxt.includes('/super-bowl-party-game') && !/api key/i.test(llmsTxt),
    '/llms.txt serves clean AI-discovery brief including Wave 1 pages (zero API key mentions)'
  );

  for (const slug of ['/christmas-party-game', '/office-holiday-party-game', '/jackbox-alternative', '/prompt-engineering-game-for-teams', '/super-bowl-party-game']) {
    const r = await worker.fetch(req(slug), env);
    const html = await r.text();
    for (const m of html.matchAll(/<script>([\s\S]*?)<\/script>/g)) new Function(m[1]);
    assert(r.status === 200 && html.includes('application/ld+json') && html.includes(`https://promptclone.party${slug}`) && html.includes('pc_entry_slug') && !/api key/i.test(html),
      `SEO landing page ${slug} returns 200 with canonical + JSON-LD + valid inline JS`);
  }

  // 9b. IndexNow ownership verification key file
  const idxEnv = { ...env, INDEXNOW_KEY: 'pc7a4d9f1e8b3c602e5a9d4b8c1f7e23' };
  const idxRes = await worker.fetch(req('/pc7a4d9f1e8b3c602e5a9d4b8c1f7e23.txt'), idxEnv);
  assert(idxRes.status === 200 && (await idxRes.text()).trim() === 'pc7a4d9f1e8b3c602e5a9d4b8c1f7e23',
    'IndexNow ownership verification key file returns 200 with exact key');

  // 9c. Zero-Cookie Funnel Attribution (/api/funnel/event + /api/analytics/funnel)
  const badFun = await worker.fetch(req('/api/funnel/event', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ slug: 'super-bowl-party-game', event: 'paid' }) }), env);
  assert(badFun.status === 400, 'Client cannot forge paid events on /api/funnel/event');
  const okFun = await worker.fetch(req('/api/funnel/event', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ slug: 'prompt-engineering-game-for-teams', event: 'landing' }) }), env);
  assert(okFun.status === 200, 'POST /api/funnel/event records landing event');
  const unauthFun = await worker.fetch(req('/api/analytics/funnel?vip=wrong'), env);
  assert(unauthFun.status === 401, 'GET /api/analytics/funnel protected by VIP_HOST_CODE (401)');
  const funStats = await (await worker.fetch(req('/api/analytics/funnel?vip=HolidayVIP2026'), env)).json();
  assert(funStats.ok === true && funStats.pages.some(p => p.slug === 'prompt-engineering-game-for-teams' && p.landings === 1),
    'GET /api/analytics/funnel returns per-page landings & revenue stats cleanly');

  const getApiRes = await worker.fetch(req('/api/checkout'), env);
  assert(getApiRes.status === 404 && (getApiRes.headers.get('x-robots-tag') || '').includes('noindex'),
    'GET /api/checkout returns 404 + X-Robots-Tag: noindex (never falls through to SPA HTML)');

  const wwwRes = await worker.fetch(new Request('https://www.promptclone.party/christmas-party-game'), env);
  assert(wwwRes.status === 301 && wwwRes.headers.get('location') === 'https://promptclone.party/christmas-party-game',
    'www.promptclone.party 301-redirects cleanly to canonical https://promptclone.party');

  console.log('\n🎉 ALL COMMERCIAL WORKER BACKEND QA TESTS PASSED 100%!\n');
}

main().catch((e) => {
  console.error('\n❌ WORKER QA FAILED:', e);
  process.exit(1);
});
