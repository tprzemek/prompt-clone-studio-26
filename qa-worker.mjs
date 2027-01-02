// Automated QA Suite for PromptClone Cloudflare Worker Backend (worker/src/index.js)
// Tests /api/info, credit gating (free 6/day -> 402), kid-safe moderation, VIP Host Code,
// Stripe HMAC-SHA256 webhook verification, /api/pass/claim, /api/pass/status, /api/ai/grade, R2 media, and /api/waitlist!

import worker, { RoomHub } from './worker/src/index.js';

function assert(cond, msg) {
  if (!cond) throw new Error('ASSERTION FAILED: ' + msg);
  console.log('  ✅', msg);
}

// Real in-memory Durable Object namespace hosting actual RoomHub instances (verifies atomic serialization!)
function createMockRoomHubNamespace() {
  const instances = new Map();
  return {
    idFromName(name) { return String(name); },
    get(id) {
      if (!instances.has(id)) {
        const kv = new Map();
        const sockets = [];
        const ctx = {
          storage: {
            async get(k) { return kv.has(k) ? structuredClone(kv.get(k)) : undefined; },
            async put(k, v) { kv.set(k, structuredClone(v)); },
            async delete(k) { kv.delete(k); },
          },
          acceptWebSocket(ws) { sockets.push(ws); },
          getWebSockets() { return sockets; },
        };
        const hub = new RoomHub(ctx, {});
        // Serialize fetch() calls per DO instance just like Cloudflare's single-threaded Durable Object runtime
        let chain = Promise.resolve();
        instances.set(id, {
          hub,
          fetch(reqOrUrl, init) {
            const req = reqOrUrl instanceof Request ? reqOrUrl : new Request(reqOrUrl, init);
            const run = chain.then(() => hub.fetch(req));
            chain = run.catch(() => {});
            return run;
          },
        });
      }
      return instances.get(id);
    },
  };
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
    ROOM_HUB: createMockRoomHubNamespace(),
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
    if (u.includes('challenges.cloudflare.com/turnstile/v0/siteverify')) {
      const form = new URLSearchParams(String(init?.body || ''));
      const ok = form.get('response') === 'valid_cf_turnstile_token';
      return new Response(JSON.stringify({ success: ok }), {
        status: 200, headers: { 'Content-Type': 'application/json' },
      });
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
    sitemapXml.includes('<loc>https://promptclone.party/guides</loc><lastmod>2027-01-01</lastmod>')
    && sitemapXml.includes('<loc>https://promptclone.party/reverse-prompt-game</loc><lastmod>2027-01-01</lastmod>')
    && sitemapXml.includes('<loc>https://promptclone.party/valentines-day-party-game</loc><lastmod>2027-01-01</lastmod>')
    && sitemapXml.includes('<loc>https://promptclone.party/prompt-engineering-game-for-teams</loc><lastmod>2027-01-01</lastmod>')
    && sitemapXml.includes('<loc>https://promptclone.party/super-bowl-party-game</loc><lastmod>2027-01-01</lastmod>')
    && sitemapXml.includes('<loc>https://promptclone.party/jackbox-alternative</loc><lastmod>2026-12-30</lastmod>'),
    '/sitemap.xml lists /guides and all Wave 1–2 SEO articles with honest staggered lastmod dates'
  );

  const llmsTxt = await (await worker.fetch(req('/llms.txt'), env)).text();
  assert(
    llmsTxt.includes('PromptClone') && llmsTxt.includes('$12.99') && llmsTxt.includes('/guides') && llmsTxt.includes('/reverse-prompt-game') && llmsTxt.includes('/valentines-day-party-game') && llmsTxt.includes('/prompt-engineering-game-for-teams') && llmsTxt.includes('/super-bowl-party-game') && !/api key/i.test(llmsTxt),
    '/llms.txt serves clean AI-discovery brief including /guides & Wave 2 articles (zero API key mentions)'
  );

  // Verify /guides hub (HTML + Markdown)
  const guidesRes = await worker.fetch(req('/guides'), env);
  const guidesHtml = await guidesRes.text();
  for (const m of guidesHtml.matchAll(/<script>([\s\S]*?)<\/script>/g)) new Function(m[1]);
  assert(
    guidesRes.status === 200
    && guidesHtml.includes('CollectionPage')
    && guidesHtml.includes('/reverse-prompt-game')
    && guidesHtml.includes('/valentines-day-party-game')
    && guidesHtml.includes('/super-bowl-party-game')
    && guidesHtml.includes('/prompt-engineering-game-for-teams')
    && !/api key/i.test(guidesHtml),
    '/guides editorial hub renders cleanly with links to all articles and valid inline JS'
  );
  const guidesMd = await (await worker.fetch(req('/guides', { headers: { Accept: 'text/markdown' } }), env)).text();
  assert(guidesMd.includes('# PromptClone Party & AI Workshop Guides') && guidesMd.includes('/reverse-prompt-game'),
    'GET /guides with Accept: text/markdown returns clean Markdown hub');

  for (const slug of ['/christmas-party-game', '/office-holiday-party-game', '/jackbox-alternative', '/prompt-engineering-game-for-teams', '/super-bowl-party-game', '/reverse-prompt-game', '/valentines-day-party-game']) {
    const r = await worker.fetch(req(slug), env);
    const html = await r.text();
    for (const m of html.matchAll(/<script>([\s\S]*?)<\/script>/g)) new Function(m[1]);
    assert(r.status === 200 && html.includes('"@type":"Article"') && html.includes('"@type":"FAQPage"') && html.includes(`https://promptclone.party${slug}`) && html.includes('pc_entry_slug') && !/api key/i.test(html),
      `SEO article ${slug} returns 200 with Article+FAQPage JSON-LD, canonical & valid inline JS`);
  }
  const revMd = await (await worker.fetch(req('/reverse-prompt-game', { headers: { Accept: 'text/markdown' } }), env)).text();
  const revWords = revMd.trim().split(/\s+/).length;
  assert(revWords > 700, `/reverse-prompt-game Markdown article is rich long-form (${revWords} words)`);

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

  // 10. P0 Security & Anti-Abuse Verification Suite
  console.log('\n🔒 Running P0 Security & Anti-Abuse Tests...');

  // 10a. Unauthenticated /api/ai/grade blocked (401) for fresh IP with zero generations
  const unauthGrade = await worker.fetch(new Request('https://promptclone.party/api/ai/grade', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '198.51.100.11' },
    body: JSON.stringify({
      targetDataUrl: 'data:image/jpeg;base64,AAAA',
      playerDataUrl: 'data:image/jpeg;base64,BBBB',
      playerPrompt: 'free proxy abuse attempt',
    }),
  }), env);
  assert(unauthGrade.status === 401, 'Unauthenticated /api/ai/grade blocked with HTTP 401 (no free Vision proxy!)');

  // Oversized /api/ai/grade payload rejected (413)
  const bigGrade = await worker.fetch(req('/api/ai/grade', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      passToken: claimed.passToken,
      targetDataUrl: 'data:image/jpeg;base64,' + 'A'.repeat(2_000_100),
      playerDataUrl: 'data:image/jpeg;base64,BBBB',
    }),
  }), env);
  assert(bigGrade.status === 413, 'Oversized /api/ai/grade image rejected with HTTP 413');

  // 10b. Atomic Concurrency Race Test — 15 parallel requests against 1 remaining pass credit -> ONLY 1 succeeds!
  const racePass = 'pass_race_test_0001';
  await env.STORE.put(`pass:${racePass}`, JSON.stringify({
    tier: 'night',
    creditsRemaining: 1,
    creditsTotal: 80,
    expiresAt: Date.now() + 86400000,
    revoked: false,
  }));
  const raceResults = await Promise.all(
    Array.from({ length: 15 }, (_, i) => worker.fetch(req('/api/ai/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt: `parallel race prompt ${i}`, passToken: racePass }),
    }), env))
  );
  const raceOk = raceResults.filter(r => r.status === 200).length;
  const race402 = raceResults.filter(r => r.status === 402).length;
  assert(raceOk === 1 && race402 === 14, `Atomic DO credit guard stopped 15x concurrent burst on 1 credit (${raceOk} succeeded, ${race402} rejected with 402)`);

  // 10c. Atomic Concurrency Race Test on Free Trial + IPv6 /56 Normalization
  const ipv6Race = await Promise.all(
    Array.from({ length: 10 }, (_, i) => worker.fetch(new Request('https://promptclone.party/api/ai/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': `2001:db8:abcd:1234::${i + 1}` },
      body: JSON.stringify({ prompt: `ipv6 rotate test ${i}`, roundId: 'r1' }),
    }), env))
  );
  const v6Ok = ipv6Race.filter(r => r.status === 200).length;
  const v6Blocked = ipv6Race.filter(r => r.status === 402).length;
  assert(v6Ok === 2 && v6Blocked === 8, `IPv6 /56 normalization + atomic DO trial guard capped rotating IPv6 burst (${v6Ok} allowed, ${v6Blocked} blocked)`);

  // 10d. Stripe charge.refunded immediately revokes pass inside BOTH KV and DO!
  const refEvt = JSON.stringify({
    type: 'checkout.session.completed',
    data: {
      object: {
        id: 'cs_ref_test_01',
        payment_status: 'paid',
        payment_intent: 'pi_ref_test_01',
        metadata: { tier: 'night' },
        customer_details: { email: 'refund@example.com' },
      },
    },
  });
  await worker.fetch(req('/api/stripe-webhook', {
    method: 'POST',
    headers: { 'Stripe-Signature': await signStripe(refEvt, env.STRIPE_WEBHOOK_SECRET) },
    body: refEvt,
  }), env);
  const refClaimed = await (await worker.fetch(req('/api/pass/claim?session_id=cs_ref_test_01'), env)).json();
  // Consume 1 credit so pass_state is cached inside DO
  const preRefGen = await worker.fetch(req('/api/ai/generate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ prompt: 'pre refund image', passToken: refClaimed.passToken }),
  }), env);
  assert(preRefGen.status === 200, 'Pre-refund generation succeeded & warmed DO state');
  const chargeRefund = JSON.stringify({
    type: 'charge.refunded',
    data: { object: { id: 'ch_1', payment_intent: 'pi_ref_test_01' } },
  });
  await worker.fetch(req('/api/stripe-webhook', {
    method: 'POST',
    headers: { 'Stripe-Signature': await signStripe(chargeRefund, env.STRIPE_WEBHOOK_SECRET) },
    body: chargeRefund,
  }), env);
  const postRefGen = await worker.fetch(req('/api/ai/generate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ prompt: 'post refund image', passToken: refClaimed.passToken }),
  }), env);
  assert(postRefGen.status === 402, 'Stripe charge.refunded webhook immediately revoked pass in both KV and DO (402)');

  // 10e. R2 /api/media Stored XSS & Magic-Byte Enforcement
  const xssUpload = await worker.fetch(req('/api/media', {
    method: 'POST',
    headers: { 'Content-Type': 'text/html' },
    body: '<script>alert(1)</script>',
  }), env);
  assert(xssUpload.status === 415, '/api/media rejects text/html upload with HTTP 415');

  const spoofedUpload = await worker.fetch(req('/api/media', {
    method: 'POST',
    headers: { 'Content-Type': 'image/jpeg' },
    body: '<script>alert(1)</script>',
  }), env);
  assert(spoofedUpload.status === 400, '/api/media rejects fake JPEG bytes via magic-byte check (HTTP 400)');

  const realJpgBytes = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01, 0x01]);
  const validUploadRes = await worker.fetch(req('/api/media', {
    method: 'POST',
    headers: { 'Content-Type': 'image/jpeg', 'X-Pass-Token': claimed.passToken },
    body: realJpgBytes,
  }), env);
  assert(validUploadRes.status === 200, '/api/media accepts valid JPEG magic bytes');
  const validUpload = await validUploadRes.json();
  const servedImg = await worker.fetch(req(validUpload.url), env);
  assert(
    servedImg.status === 200
    && servedImg.headers.get('X-Content-Type-Options') === 'nosniff'
    && (servedImg.headers.get('Content-Security-Policy') || '').includes('sandbox'),
    'GET /api/media/:key enforces nosniff + sandbox CSP headers'
  );

  // 10f. Resend Email Bombing Protection (/api/waitlist 5/hr/IP, /api/support/escalate 3/day/IP)
  for (let i = 0; i < 5; i++) {
    const r = await worker.fetch(new Request('https://promptclone.party/api/waitlist', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '198.51.100.55' },
      body: JSON.stringify({ email: `victim${i}@example.com` }),
    }), env);
    assert(r.status === 200, `Waitlist #${i + 1}/5 allowed for IP`);
  }
  const wl6 = await worker.fetch(new Request('https://promptclone.party/api/waitlist', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '198.51.100.55' },
    body: JSON.stringify({ email: 'victim6@example.com' }),
  }), env);
  assert(wl6.status === 429, '6th /api/waitlist from same IP blocked with HTTP 429 (stops Resend email bombing!)');

  for (let i = 0; i < 3; i++) {
    const r = await worker.fetch(new Request('https://promptclone.party/api/support/escalate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '198.51.100.56' },
      body: JSON.stringify({ contact: `help${i}@example.com`, note: 'Need help' }),
    }), env);
    assert(r.status === 200, `Support escalate #${i + 1}/3 allowed`);
  }
  const esc4 = await worker.fetch(new Request('https://promptclone.party/api/support/escalate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '198.51.100.56' },
    body: JSON.stringify({ contact: 'help4@example.com', note: 'Flood' }),
  }), env);
  assert(esc4.status === 429, '4th /api/support/escalate from same IP blocked with HTTP 429');

  // 10g. VIP Brute-Force Lockout (5 fails -> 6th blocked with 429 even with real code!)
  for (let i = 0; i < 5; i++) {
    const r = await worker.fetch(new Request('https://promptclone.party/api/pass/vip', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '198.51.100.66' },
      body: JSON.stringify({ code: `bad_${i}` }),
    }), env);
    assert(r.status === 401, `VIP bad guess #${i + 1} rejected (401)`);
  }
  const vipLocked = await worker.fetch(new Request('https://promptclone.party/api/pass/vip', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '198.51.100.66' },
    body: JSON.stringify({ code: 'HolidayVIP2026' }),
  }), env);
  assert(vipLocked.status === 429, 'VIP brute-force locked out IP on 6th try with HTTP 429');

  // 10h. Cross-origin CSRF rejected + Unknown funnel slug collapsed to "other" + RoomHub Host Ownership
  const csrfCo = await worker.fetch(req('/api/checkout', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: 'https://evil-site.example' },
    body: JSON.stringify({ tier: 'night' }),
  }), env);
  assert(csrfCo.status === 403, 'Cross-origin POST /api/checkout blocked with HTTP 403');

  await worker.fetch(req('/api/funnel/event', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ slug: 'bot-junk-slug-999', event: 'landing' }),
  }), env);
  const funAfter = await (await worker.fetch(req('/api/analytics/funnel', { headers: { 'X-Vip-Code': 'HolidayVIP2026' } }), env)).json();
  assert(!funAfter.pages.some(p => p.slug === 'bot-junk-slug-999') && funAfter.pages.some(p => p.slug === 'other'),
    'Unknown funnel slugs collapse to "other" and X-Vip-Code header auth works');

  // RoomHub host ownership: guest cannot clear or overwrite host's retained state
  const roomStub = env.ROOM_HUB.get(env.ROOM_HUB.idFromName('PARTY1'));
  const fakeWs = { send() {} };
  await roomStub.hub.webSocketMessage(fakeWs, JSON.stringify({ op: 'pub', subTopic: 'state', retain: true, msg: { sender: 'host_1', round: 1 } }));
  await roomStub.hub.webSocketMessage(fakeWs, JSON.stringify({ op: 'pub', subTopic: 'state', retain: true, msg: { sender: 'griefer_2', round: 999 } }));
  await roomStub.hub.webSocketMessage(fakeWs, JSON.stringify({ op: 'clear', subTopic: 'state', sender: 'griefer_2' }));
  const retainedState = (await roomStub.hub.ensureRetained()).state;
  assert(retainedState && retainedState.sender === 'host_1' && retainedState.round === 1,
    'RoomHub host-ownership guard blocked guest from hijacking or clearing live party state');

  // 10i. Cloudflare Turnstile Free-Trial Protection (paid & VIP bypass; bots blocked 403; IP-bound humanToken works across parallel round!)
  const tsEnv = { ...env, TURNSTILE_SITE_KEY: '0x4AAAAAAHNZlpWENonhSIny', TURNSTILE_SECRET_KEY: '0x4_test_secret_turnstile' };
  const tsInfo = await (await worker.fetch(req('/api/info'), tsEnv)).json();
  assert(tsInfo.turnstileSiteKey === '0x4AAAAAAHNZlpWENonhSIny', '/api/info advertises turnstileSiteKey when TURNSTILE_SECRET_KEY is configured');

  const botGen = await worker.fetch(new Request('https://promptclone.party/api/ai/generate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '198.51.100.201' },
    body: JSON.stringify({ prompt: 'bot without turnstile' }),
  }), tsEnv);
  const botJson = await botGen.json();
  assert(botGen.status === 403 && botJson.turnstileRequired === true, 'Free-trial /api/ai/generate without Turnstile rejected with HTTP 403');

  const badVerify = await worker.fetch(new Request('https://promptclone.party/api/trial/verify', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '198.51.100.201' },
    body: JSON.stringify({ turnstileToken: 'forged_token' }),
  }), tsEnv);
  assert(badVerify.status === 403, 'Forged Turnstile token rejected on /api/trial/verify (HTTP 403)');

  const okVerifyRes = await worker.fetch(new Request('https://promptclone.party/api/trial/verify', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '198.51.100.201' },
    body: JSON.stringify({ turnstileToken: 'valid_cf_turnstile_token' }),
  }), tsEnv);
  const okVerify = await okVerifyRes.json();
  assert(okVerifyRes.status === 200 && okVerify.humanToken?.startsWith('ht_'), 'Valid Turnstile token minted 20-min IP-bound humanToken');

  // Same IP can fire 2 parallel free-trial generations using that single humanToken!
  const parFree = await Promise.all([
    worker.fetch(new Request('https://promptclone.party/api/ai/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '198.51.100.201' },
      body: JSON.stringify({ prompt: 'human player 1', roundId: 'ts_r1', humanToken: okVerify.humanToken }),
    }), tsEnv),
    worker.fetch(new Request('https://promptclone.party/api/ai/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '198.51.100.201' },
      body: JSON.stringify({ prompt: 'human player 2', roundId: 'ts_r1', humanToken: okVerify.humanToken }),
    }), tsEnv),
  ]);
  assert(parFree.every(r => r.status === 200), 'IP-bound humanToken unlocked parallel free-trial generations seamlessly');

  // Reusing that humanToken from a DIFFERENT IP is blocked with 403!
  const stolenTokenRes = await worker.fetch(new Request('https://promptclone.party/api/ai/generate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '198.51.100.202' },
    body: JSON.stringify({ prompt: 'stolen humanToken replay', humanToken: okVerify.humanToken }),
  }), tsEnv);
  assert(stolenTokenRes.status === 403, 'Stolen humanToken replayed from a different IP rejected with HTTP 403');

  // Paid pass & VIP skip Turnstile completely (zero friction!)
  const paidNoTs = await worker.fetch(req('/api/ai/generate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ prompt: 'paid host no turnstile needed', passToken: claimed.passToken }),
  }), tsEnv);
  assert(paidNoTs.status === 200, 'Paid Party Pass skips Turnstile completely (zero friction)');

  const vipNoTs = await worker.fetch(req('/api/ai/generate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ prompt: 'vip host no turnstile needed', passToken: okVip.passToken }),
  }), tsEnv);
  assert(vipNoTs.status === 200, 'VIP Host Pass skips Turnstile completely (zero friction)');

  console.log('\n🎉 ALL COMMERCIAL WORKER BACKEND + P0 SECURITY + TURNSTILE QA TESTS PASSED 100%!\n');
}

main().catch((e) => {
  console.error('\n❌ WORKER QA FAILED:', e);
  process.exit(1);
});
