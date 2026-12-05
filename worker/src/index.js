// PromptClone Production Backend — Cloudflare Workers + Durable Objects + R2 + KV + Stripe Checkout
// Zero external npm dependencies (100% Web Standards APIs).

// Single source of truth for pricing — the Pass modal renders these via /api/info.
// COGS reference: gemini-3.1-flash-image @1K ≈ $0.067/img + vision grade ≈ $0.003 → ~$0.07/credit.
const PASS_TIERS = {
  night: {
    name: 'PromptClone Party Night Pass',
    description: '80 AI image generations + 5-axis Vision judging for tonight (48h access)',
    amountCents: 1299,
    credits: 80,
    ttlSeconds: 48 * 3600,
    badge: '🎉 TONIGHT',
    title: 'Party Night Pass',
    sub: 'One-time · 48 hours',
    perks: ['80 live AI images (~8 rounds for 10 guests)', '5-axis AI Vision judging + recap cards', 'Up to 20 guests on phones via QR'],
    featured: false,
  },
  season: {
    name: 'PromptClone Holiday Season Pass',
    description: '250 AI image generations + 5-axis Vision judging for all holiday parties (90d access)',
    amountCents: 2999,
    credits: 250,
    ttlSeconds: 90 * 24 * 3600,
    badge: '⭐ BEST VALUE',
    title: 'Holiday Season Pass',
    sub: 'One-time · 90 days',
    perks: ['250 live AI images for every gathering', 'Christmas, NYE & family parties covered', 'All 40 artworks + Custom Photo Mode'],
    featured: true,
  },
  team: {
    name: 'PromptClone Office / Client Event Pack',
    description: '800 AI image generations + 5-axis Vision judging for up to 40 guests (14d access)',
    amountCents: 14900,
    credits: 800,
    ttlSeconds: 14 * 24 * 3600,
    badge: '🏢 TEAMS & CLIENTS',
    title: 'Office / Client Event Pack',
    sub: 'One-time · 14 days · receipt for expensing',
    perks: ['800 live AI images, up to 40 guests', 'Built for office parties & client mixers', '1-tap Shareable Round Recap Cards'],
    featured: false,
  },
};

function publicTiers() {
  return Object.entries(PASS_TIERS).map(([key, t]) => ({
    key,
    price: `$${(t.amountCents / 100).toFixed(2).replace(/\.00$/, '')}`,
    credits: t.credits,
    badge: t.badge,
    title: t.title,
    sub: t.sub,
    perks: t.perks,
    featured: t.featured,
  }));
}

const BLOCKED_TERMS = /\b(nude|naked|nsfw|porn|gore|bloody|behead|suicide|terrorism|explicit|erotic)\b/i;

function json(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      ...extraHeaders,
    },
  });
}

function randomToken(prefix = 'pc', len = 24) {
  const bytes = new Uint8Array(len);
  crypto.getRandomValues(bytes);
  const hex = Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('');
  return `${prefix}_${hex.slice(0, len)}`;
}

function safeEqual(a, b) {
  const sa = String(a || '');
  const sb = String(b || '');
  if (!sa || sa.length !== sb.length) return false;
  let diff = 0;
  for (let i = 0; i < sa.length; i++) diff |= sa.charCodeAt(i) ^ sb.charCodeAt(i);
  return diff === 0;
}

async function hmacHex(secret, message) {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const mac = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(message));
  return Array.from(new Uint8Array(mac), b => b.toString(16).padStart(2, '0')).join('');
}

async function isValidVipToken(env, passToken) {
  if (!env.VIP_HOST_CODE || !passToken || !String(passToken).startsWith('vip_')) return false;
  const expected = 'vip_' + (await hmacHex(env.VIP_HOST_CODE, 'promptclone-vip-host-v1')).slice(0, 32);
  return safeEqual(passToken, expected);
}

async function mintVipToken(env) {
  return 'vip_' + (await hmacHex(env.VIP_HOST_CODE, 'promptclone-vip-host-v1')).slice(0, 32);
}

async function verifyStripeSignature(rawBody, sigHeader, secret) {
  if (!sigHeader || !secret) return false;
  const parts = Object.fromEntries(
    sigHeader.split(',').map(kv => {
      const idx = kv.indexOf('=');
      return idx > 0 ? [kv.slice(0, idx).trim(), kv.slice(idx + 1).trim()] : ['', ''];
    })
  );
  const ts = parts.t;
  const sig = parts.v1;
  if (!ts || !sig) return false;
  if (Math.abs(Math.floor(Date.now() / 1000) - Number(ts)) > 300) return false;
  const expected = await hmacHex(secret, `${ts}.${rawBody}`);
  return safeEqual(expected, sig);
}

async function mintPaidPassForSession(env, session) {
  if (!session || !session.id) return null;
  if (env.STORE) {
    const existing = await env.STORE.get(`session:${session.id}`);
    if (existing) {
      const raw = await env.STORE.get(`pass:${existing}`);
      return { passToken: existing, pass: raw ? JSON.parse(raw) : null };
    }
  }
  const tierKey = PASS_TIERS[session?.metadata?.tier] ? session.metadata.tier : 'night';
  const tier = PASS_TIERS[tierKey];
  const passToken = randomToken('pass', 24);
  const record = {
    tier: tierKey,
    creditsRemaining: tier.credits,
    creditsTotal: tier.credits,
    expiresAt: Date.now() + tier.ttlSeconds * 1000,
    email: session?.customer_details?.email || '',
    createdAt: Date.now(),
  };
  if (env.STORE) {
    await env.STORE.put(`pass:${passToken}`, JSON.stringify(record), { expirationTtl: tier.ttlSeconds });
    await env.STORE.put(`session:${session.id}`, passToken, { expirationTtl: tier.ttlSeconds });
  }
  return { passToken, pass: record };
}

async function getFreeUsage(env, request) {
  const limit = Number(env.FREE_DAILY_LIMIT || 6);
  if (!env.STORE) return { used: 0, limit, remaining: limit, key: null };
  const ip = request.headers.get('CF-Connecting-IP') || 'anon';
  const day = new Date().toISOString().slice(0, 10);
  const key = `free:${day}:${ip}`;
  const used = Number((await env.STORE.get(key)) || 0);
  return { used, limit, remaining: Math.max(0, limit - used), key };
}

async function checkAndConsumeCredit(env, request, passToken) {
  // 0. Host VIP Token (unlimited managed AI for the site owner's own parties!)
  if (await isValidVipToken(env, passToken)) {
    return { ok: true, tier: 'vip', remaining: 999 };
  }

  // 1. Paid Party Pass in KV
  if (passToken && env.STORE) {
    const raw = await env.STORE.get(`pass:${passToken}`);
    if (raw) {
      const rec = JSON.parse(raw);
      if (rec.expiresAt && Date.now() > rec.expiresAt) {
        return { ok: false, status: 402, error: 'Your Party Pass has expired. Grab a fresh pass to keep generating!' };
      }
      if ((rec.creditsRemaining || 0) <= 0) {
        return { ok: false, status: 402, error: 'All Party Pass credits used! Upgrade or add another pass to continue.' };
      }
      rec.creditsRemaining -= 1;
      const ttl = Math.max(60, Math.floor(((rec.expiresAt || Date.now() + 86400000) - Date.now()) / 1000));
      await env.STORE.put(`pass:${passToken}`, JSON.stringify(rec), { expirationTtl: ttl });
      return { ok: true, tier: rec.tier, remaining: rec.creditsRemaining };
    }
  }

  // 2. Free Demo Trial (1 full 6-player round per IP per day so hosts can try before buying!)
  const free = await getFreeUsage(env, request);
  if (!env.STORE) return { ok: true, tier: 'dev', remaining: 99 };
  if (free.used >= free.limit) {
    return {
      ok: false,
      status: 402,
      error: `Free demo round complete (${free.limit}/${free.limit} AI images today). Unlock a Party Night Pass ($12.99) for 80 more live AI images tonight!`,
    };
  }
  await env.STORE.put(free.key, String(free.used + 1), { expirationTtl: 86400 });
  return { ok: true, tier: 'free', remaining: free.limit - free.used - 1 };
}

async function callGeminiImage(apiKey, prompt) {
  const models = [
    'gemini-3.1-flash-image',
    'gemini-2.5-flash-image',
    'gemini-3.1-flash-lite-image',
  ];
  let lastErr = 'Image generation failed';
  for (const model of models) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          responseModalities: ['IMAGE'],
          imageConfig: { aspectRatio: '4:3' },
        },
      }),
    });
    if (!res.ok) {
      lastErr = `HTTP ${res.status}`;
      continue;
    }
    const j = await res.json();
    const parts = j?.candidates?.[0]?.content?.parts || [];
    const imgPart = parts.find(p => (p.inlineData && p.inlineData.data) || (p.inline_data && p.inline_data.data));
    if (imgPart) {
      const idata = imgPart.inlineData || imgPart.inline_data;
      const mime = idata.mimeType || idata.mime_type || 'image/png';
      return { ok: true, mime, base64: idata.data, model };
    }
  }
  return { ok: false, error: lastErr };
}

async function callGeminiVisionGrade(apiKey, body) {
  const { targetDataUrl, playerDataUrl, refPrompt, playerPrompt, playerName, rubric } = body;
  const splitB64 = (du) => {
    const m = String(du || '').match(/^data:(image\/[a-zA-Z0-9+.-]+);base64,(.+)$/);
    return m ? { mimeType: m[1], data: m[2] } : null;
  };
  const imgA = splitB64(targetDataUrl);
  const imgB = splitB64(playerDataUrl);
  if (!imgA || !imgB) return { error: 'Invalid image data URL' };

  const rubricText = rubric
    ? `\nOFFICIAL GROUND-TRUTH VISUAL REFERENCE KEY FOR IMAGE 1:\n- Subject (30 pts): ${rubric.subject}\n- Setting (20 pts): ${rubric.setting}\n- Props (20 pts): ${rubric.props}\n- Style (15 pts): ${rubric.style}\n- Palette & Layout (15 pts): ${rubric.palette}\n`
    : `\nReference description of Image 1: "${refPrompt || ''}"\n`;

  // gemini-3-flash-preview is verified live on the production key; low thinking keeps latency party-friendly.
  // If the thinkingConfig is rejected, the same model is retried without it before falling back.
  const attempts = [
    { model: 'gemini-3-flash-preview', thinkingConfig: { thinkingLevel: 'low' } },
    { model: 'gemini-3-flash-preview' },
    { model: 'gemini-2.5-flash', thinkingConfig: { thinkingBudget: 0 } },
    { model: 'gemini-2.5-flash-lite' },
    { model: 'gemini-3.1-flash-lite-preview' },
    { model: 'gemini-2.0-flash' },
  ];
  let lastErr = 'No Vision model responded';
  const skipped = [];

  for (const { model, thinkingConfig } of attempts) {
    if (lastErr && lastErr !== 'No Vision model responded') skipped.push(lastErr);
    try {
      const generationConfig = { responseMimeType: 'application/json', temperature: 0.3 };
      if (thinkingConfig) generationConfig.thinkingConfig = thinkingConfig;
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{
              parts: [
                {
                  text: `You are a strict, fair, highly quantified visual art judge for a competitive PromptClone game.
Image 1 is the ORIGINAL target artwork. Image 2 was AI-generated from ${playerName || 'Player'}'s prompt: "${playerPrompt || ''}".${rubricText}
Grade Image 2 against Image 1 strictly and objectively across these 5 quantified axes (use exact discriminating integers across the full range — NEVER default to 70 or cluster scores!):
- subject (0-30): exact species/character, pose, expression, count (wrong main subject = 0-8)
- setting (0-20): exact environment, background landmarks, time of day, weather
- props (0-20): clothing, hats, held items, secondary characters/objects (deduct clearly for missing or invented props)
- style (0-15): exact art medium & rendering technique (wrong medium = 0-5)
- composition (0-15): color palette, lighting temperature, camera angle, framing
CALIBRATION (use the FULL range): visually near-identical to Image 1 = 92-99 total; strong clone with the right subject, setting, style and most props = 75-90; right subject but wrong style or setting = 45-70; loosely related theme only = 20-40; unrelated image = 3-15. Award each axis its full max when that aspect genuinely matches — do not hold back points out of strictness.
Return ONLY valid JSON:
{"subject": int, "setting": int, "props": int, "style": int, "composition": int, "notes": {"subject": "4-9 word reason", "setting": "4-9 word reason", "props": "4-9 word reason", "style": "4-9 word reason", "composition": "4-9 word reason"}, "comment": "2-3 concrete sentences: praise the strongest specific visual matches and explain the exact missing/different details that cost points."}`,
                },
                { inlineData: imgA },
                { inlineData: imgB },
              ],
            }],
            generationConfig,
          }),
        }
      );
      if (!res.ok) {
        const errBody = await res.text().catch(() => '');
        lastErr = `${model} HTTP ${res.status}: ${errBody.slice(0, 140)}`;
        continue;
      }
      const data = await res.json();
      const parts = data?.candidates?.[0]?.content?.parts || [];
      const textPart = parts.filter(p => !p.thought && typeof p.text === 'string').pop() || parts[0];
      const rawTxt = textPart?.text || '';
      const txt = rawTxt.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim();
      if (!txt) { lastErr = `${model}: empty text`; continue; }
      const j = JSON.parse(txt);
      const clamp = (v, max) => Math.max(0, Math.min(max, Math.round(Number(v) || 0)));
      const sub = clamp(j.subject, 30);
      const set = clamp(j.setting, 20);
      const prp = clamp(j.props, 20);
      const sty = clamp(j.style, 15);
      const cmp = clamp(j.composition, 15);
      const total = Math.max(5, Math.min(99, sub + set + prp + sty + cmp));
      const notes = j.notes && typeof j.notes === 'object' ? j.notes : {};
      return {
        score: total,
        visionScore: total,
        model,
        axes: [
          { k: 'Subject', s: sub, m: 30, n: String(notes.subject || '').slice(0, 72) },
          { k: 'Setting', s: set, m: 20, n: String(notes.setting || '').slice(0, 72) },
          { k: 'Props', s: prp, m: 20, n: String(notes.props || '').slice(0, 72) },
          { k: 'Style', s: sty, m: 15, n: String(notes.style || '').slice(0, 72) },
          { k: 'Palette', s: cmp, m: 15, n: String(notes.composition || '').slice(0, 72) },
        ],
        breakdown: [
          { label: `Subject ${sub}/30`, hit: sub >= 23, partial: sub >= 14 && sub < 23 },
          { label: `Setting ${set}/20`, hit: set >= 15, partial: set >= 9 && set < 15 },
          { label: `Props ${prp}/20`, hit: prp >= 15, partial: prp >= 9 && prp < 15 },
          { label: `Style ${sty}/15`, hit: sty >= 11, partial: sty >= 6 && sty < 11 },
          { label: `Palette ${cmp}/15`, hit: cmp >= 11, partial: cmp >= 6 && cmp < 11 },
        ],
        comment: j.comment || '',
        skipped: skipped.map(s => String(s).slice(0, 160)),
      };
    } catch (e) {
      lastErr = `${model}: ${e.message || 'parse error'}`;
    }
  }
  return { error: lastErr };
}

// ---- Hibernatable WebSocket Room Hub Durable Object ----
export class RoomHub {
  constructor(ctx, env) {
    this.ctx = ctx;
    this.env = env;
    this.retained = null;
  }

  async ensureRetained() {
    if (this.retained) return this.retained;
    const saved = await this.ctx.storage.get('retained');
    this.retained = saved && typeof saved === 'object' ? saved : {};
    return this.retained;
  }

  async persistRetained() {
    if (!this.retained) return;
    const keys = Object.keys(this.retained);
    if (keys.length > 70) {
      for (const k of keys.slice(0, keys.length - 60)) {
        if (k !== 'state' && k !== 'results') delete this.retained[k];
      }
    }
    await this.ctx.storage.put('retained', this.retained);
  }

  async fetch(request) {
    if (request.headers.get('Upgrade') !== 'websocket') {
      return new Response('Expected WebSocket upgrade', { status: 426 });
    }
    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);
    this.ctx.acceptWebSocket(server);

    const retained = await this.ensureRetained();
    for (const msg of Object.values(retained)) {
      try { server.send(JSON.stringify({ op: 'msg', msg })); } catch (_) {}
    }

    return new Response(null, { status: 101, webSocket: client });
  }

  async webSocketMessage(ws, raw) {
    let pkt;
    try { pkt = JSON.parse(typeof raw === 'string' ? raw : new TextDecoder().decode(raw)); } catch (_) { return; }

    if (pkt.op === 'ping') {
      try { ws.send(JSON.stringify({ op: 'pong', ts: Date.now() })); } catch (_) {}
      return;
    }

    const retained = await this.ensureRetained();

    if (pkt.op === 'sync') {
      for (const msg of Object.values(retained)) {
        try { ws.send(JSON.stringify({ op: 'msg', msg })); } catch (_) {}
      }
      return;
    }

    if (pkt.op === 'clear' && pkt.subTopic) {
      delete retained[pkt.subTopic];
      await this.persistRetained();
      return;
    }

    if (pkt.op === 'pub' && pkt.msg) {
      if (pkt.retain && pkt.subTopic) {
        retained[pkt.subTopic] = pkt.msg;
        await this.persistRetained();
      }
      const out = JSON.stringify({ op: 'msg', msg: pkt.msg });
      for (const peer of this.ctx.getWebSockets()) {
        if (peer === ws) continue;
        try { peer.send(out); } catch (_) {}
      }
    }
  }

  async webSocketClose(ws) {
    try { ws.close(); } catch (_) {}
  }
}

// ---- Worker HTTP Router ----
export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const { pathname } = url;

    // 1. Runtime capability discovery for frontend auto-detection
    if (pathname === '/api/info') {
      return json({
        mode: 'worker',
        managedAI: !!env.GEMINI_API_KEY,
        stripeEnabled: !!env.STRIPE_SECRET_KEY,
        vipEnabled: !!env.VIP_HOST_CODE,
        freeLimit: Number(env.FREE_DAILY_LIMIT || 6),
        publicUrl: env.PUBLIC_URL || url.origin,
        tiers: publicTiers(),
      });
    }

    // 2. Durable Object WebSocket Room Bridge
    const wsMatch = pathname.match(/^\/api\/room\/([A-Za-z0-9_-]{2,16})\/ws$/);
    if (wsMatch) {
      const code = wsMatch[1].toUpperCase();
      const id = env.ROOM_HUB.idFromName(code);
      return env.ROOM_HUB.get(id).fetch(request);
    }

    // 3. Managed AI Image Generation (Credit-Gated Nano Banana Proxy)
    if (pathname === '/api/ai/generate' && request.method === 'POST') {
      if (!env.GEMINI_API_KEY) return json({ error: 'Managed AI not configured on this server.' }, 503);
      const body = await request.json().catch(() => ({}));
      const prompt = String(body.prompt || '').trim().slice(0, 600);
      if (!prompt) return json({ error: 'Missing prompt' }, 400);
      if (BLOCKED_TERMS.test(prompt)) {
        return json({ error: 'Please keep prompts party-friendly and safe for all ages!' }, 400);
      }

      const gate = await checkAndConsumeCredit(env, request, body.passToken);
      if (!gate.ok) return json({ error: gate.error }, gate.status);

      const gen = await callGeminiImage(env.GEMINI_API_KEY, prompt);
      if (!gen.ok) return json({ error: gen.error }, 502);

      const dataUrl = `data:${gen.mime};base64,${gen.base64}`;
      let mediaUrl = null;
      if (env.MEDIA) {
        try {
          const ext = gen.mime.includes('jpeg') ? 'jpg' : 'png';
          const key = `gen/${Date.now()}_${randomToken('img', 10)}.${ext}`;
          const bin = Uint8Array.from(atob(gen.base64), c => c.charCodeAt(0));
          await env.MEDIA.put(key, bin, { httpMetadata: { contentType: gen.mime } });
          mediaUrl = `/api/media/${key}`;
        } catch (_) {}
      }
      return json({
        ok: true,
        url: mediaUrl,
        dataUrl,
        model: gen.model,
        remaining: gate.remaining,
        tier: gate.tier,
      });
    }

    // 4. Managed 5-Axis Vision Grading Proxy
    if (pathname === '/api/ai/grade' && request.method === 'POST') {
      if (!env.GEMINI_API_KEY) return json({ error: 'Managed AI not configured' }, 503);
      const body = await request.json().catch(() => ({}));
      const graded = await callGeminiVisionGrade(env.GEMINI_API_KEY, body);
      if (!graded || graded.error) return json({ error: 'Vision grading unavailable', detail: graded?.error || 'unknown' }, 502);
      return json(graded);
    }

    // 5. R2 Media Upload & Serving
    if (pathname === '/api/media' && request.method === 'POST') {
      if (!env.MEDIA) return json({ error: 'R2 media bucket not bound' }, 503);
      const ct = request.headers.get('Content-Type') || 'image/jpeg';
      const ext = ct.includes('png') ? 'png' : 'jpg';
      const key = `up/${Date.now()}_${randomToken('u', 10)}.${ext}`;
      const buf = await request.arrayBuffer();
      if (buf.byteLength > 4 * 1024 * 1024) return json({ error: 'Image too large (4MB max)' }, 413);
      await env.MEDIA.put(key, buf, { httpMetadata: { contentType: ct } });
      return json({ url: `/api/media/${key}` });
    }

    if (pathname.startsWith('/api/media/') && request.method === 'GET') {
      if (!env.MEDIA) return new Response('Not found', { status: 404 });
      const key = pathname.slice('/api/media/'.length);
      const obj = await env.MEDIA.get(key);
      if (!obj) return new Response('Not found', { status: 404 });
      const headers = new Headers();
      obj.writeHttpMetadata(headers);
      headers.set('Cache-Control', 'public, max-age=86400');
      return new Response(obj.body, { headers });
    }

    // 6. Stripe Checkout Session Creation ($12.99 Night / $29.99 Season / $149 Team)
    if (pathname === '/api/checkout' && request.method === 'POST') {
      if (!env.STRIPE_SECRET_KEY) return json({ error: 'Stripe Checkout not configured yet' }, 503);
      const body = await request.json().catch(() => ({}));
      const tierKey = PASS_TIERS[body.tier] ? body.tier : 'night';
      const tier = PASS_TIERS[tierKey];
      const base = (env.PUBLIC_URL || url.origin).replace(/\/+$/, '');

      const form = new URLSearchParams({
        mode: 'payment',
        'line_items[0][quantity]': '1',
        'line_items[0][price_data][currency]': 'usd',
        'line_items[0][price_data][unit_amount]': String(tier.amountCents),
        'line_items[0][price_data][product_data][name]': tier.name,
        'line_items[0][price_data][product_data][description]': tier.description,
        success_url: `${base}/?pass_session={CHECKOUT_SESSION_ID}`,
        cancel_url: `${base}/?checkout=cancelled`,
        'metadata[tier]': tierKey,
        'metadata[roomCode]': String(body.roomCode || ''),
        'payment_intent_data[description]': tier.name,
        'payment_intent_data[metadata][tier]': tierKey,
        allow_promotion_codes: 'true',
        billing_address_collection: 'auto',
        submit_type: 'pay',
      });

      const res = await fetch('https://api.stripe.com/v1/checkout/sessions', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${env.STRIPE_SECRET_KEY}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: form.toString(),
      });
      const j = await res.json();
      if (!res.ok) return json({ error: j?.error?.message || 'Stripe error' }, 502);
      return json({ ok: true, url: j.url, sessionId: j.id });
    }

    // 7. Stripe Webhook -> Mint Party Pass Token in KV
    if (pathname === '/api/stripe-webhook' && request.method === 'POST') {
      const rawBody = await request.text();
      const sig = request.headers.get('Stripe-Signature');
      const valid = await verifyStripeSignature(rawBody, sig, env.STRIPE_WEBHOOK_SECRET);
      if (!valid) return json({ error: 'Invalid webhook signature' }, 400);

      const event = JSON.parse(rawBody);
      if (event.type === 'checkout.session.completed') {
        await mintPaidPassForSession(env, event.data?.object);
      }
      return json({ received: true });
    }

    // 8. VIP Host Code Redemption (for the owner's own live parties!)
    if (pathname === '/api/pass/vip' && request.method === 'POST') {
      if (!env.VIP_HOST_CODE) return json({ ok: false, error: 'VIP codes not configured.' }, 403);
      const body = await request.json().catch(() => ({}));
      const code = String(body.code || '').trim();
      if (!safeEqual(code, env.VIP_HOST_CODE)) {
        return json({ ok: false, error: 'Invalid VIP host code.' }, 401);
      }
      const passToken = await mintVipToken(env);
      return json({
        ok: true,
        passToken,
        pass: { tier: 'vip', creditsRemaining: 999, creditsTotal: 999, active: true },
      });
    }

    // 9. Claim & Status Endpoints for Party Passes (with instant Stripe fallback if webhook hasn't arrived yet!)
    if (pathname === '/api/pass/claim' && request.method === 'GET') {
      const sid = url.searchParams.get('session_id') || '';
      if (!sid) return json({ ok: false }, 400);
      if (env.STORE) {
        const token = await env.STORE.get(`session:${sid}`);
        if (token) {
          const raw = await env.STORE.get(`pass:${token}`);
          return json({ ok: true, passToken: token, pass: raw ? JSON.parse(raw) : null });
        }
      }
      // Fallback: verify directly with Stripe API so users NEVER wait on webhook latency!
      if (env.STRIPE_SECRET_KEY && sid.startsWith('cs_')) {
        try {
          const sRes = await fetch(`https://api.stripe.com/v1/checkout/sessions/${encodeURIComponent(sid)}`, {
            headers: { Authorization: `Bearer ${env.STRIPE_SECRET_KEY}` },
          });
          if (sRes.ok) {
            const session = await sRes.json();
            if (session.payment_status === 'paid') {
              const minted = await mintPaidPassForSession(env, session);
              if (minted) return json({ ok: true, passToken: minted.passToken, pass: minted.pass });
            }
          }
        } catch (_) {}
      }
      return json({ ok: false, pending: true }, 404);
    }

    if (pathname === '/api/pass/status' && request.method === 'GET') {
      const token = url.searchParams.get('token') || '';
      const free = await getFreeUsage(env, request);
      const baseMeta = {
        freeRemaining: free.remaining,
        freeLimit: free.limit,
        managedAI: !!env.GEMINI_API_KEY,
        stripeEnabled: !!env.STRIPE_SECRET_KEY,
      };
      if (await isValidVipToken(env, token)) {
        return json({ active: true, tier: 'vip', creditsRemaining: 999, creditsTotal: 999, ...baseMeta });
      }
      if (token && env.STORE) {
        const raw = await env.STORE.get(`pass:${token}`);
        if (raw) {
          const rec = JSON.parse(raw);
          const active = Date.now() < rec.expiresAt && rec.creditsRemaining > 0;
          return json({ active, ...rec, ...baseMeta });
        }
      }
      return json({ active: false, tier: 'free', creditsRemaining: free.remaining, creditsTotal: free.limit, ...baseMeta });
    }

    // 10. Early-Access Waitlist Lead Capture & Owner Export
    if (pathname === '/api/waitlist' && request.method === 'POST') {
      const body = await request.json().catch(() => ({}));
      const email = String(body.email || '').trim().toLowerCase();
      if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return json({ error: 'Please enter a valid email address.' }, 400);
      }
      if (env.STORE) {
        const key = `waitlist:${Date.now()}:${randomToken('w', 6)}`;
        await env.STORE.put(key, JSON.stringify({
          email,
          name: String(body.name || '').slice(0, 40),
          source: String(body.source || 'guest_phone').slice(0, 40),
          roomCode: String(body.roomCode || '').slice(0, 12),
          ts: Date.now(),
        }));
      }
      return json({ ok: true });
    }

    if (pathname === '/api/waitlist/export' && request.method === 'GET') {
      const vip = url.searchParams.get('vip') || '';
      if (!env.VIP_HOST_CODE || !safeEqual(vip, env.VIP_HOST_CODE)) {
        return json({ error: 'Unauthorized' }, 401);
      }
      if (!env.STORE) return json({ leads: [] });
      const listed = await env.STORE.list({ prefix: 'waitlist:' });
      const leads = [];
      for (const k of listed.keys) {
        const v = await env.STORE.get(k.name);
        if (v) { try { leads.push(JSON.parse(v)); } catch (_) {} }
      }
      return json({ count: leads.length, leads });
    }

    // 11. Static Frontend Assets (index.html + assets/*)
    if (env.ASSETS) {
      return env.ASSETS.fetch(request);
    }
    return new Response('PromptClone API running', { status: 200 });
  },
};
