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
    name: 'PromptClone Season Party Pass',
    description: '250 AI image generations + 5-axis Vision judging for all parties & seasonal themes (90d access)',
    amountCents: 2999,
    credits: 250,
    ttlSeconds: 90 * 24 * 3600,
    badge: '⭐ BEST VALUE',
    title: 'Season Party Pass',
    sub: 'One-time · 90 days',
    perks: ['250 live AI images for every gathering', 'All 12 seasonal themes & parties covered', 'All 56 artworks + Custom Photo Mode'],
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
      'X-Robots-Tag': 'noindex, nofollow',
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

const HUMAN_TOKEN_TTL_MS = 20 * 60 * 1000; // 20 min IP-bound clearance for a single free trial round

async function mintHumanToken(env, clientIp) {
  const exp = Date.now() + HUMAN_TOKEN_TTL_MS;
  const sig = (await hmacHex(env.TURNSTILE_SECRET_KEY, `pc-human-v1:${clientIp}:${exp}`)).slice(0, 32);
  return { humanToken: `ht_${exp}.${sig}`, expiresAt: exp };
}

async function isValidHumanToken(env, clientIp, token) {
  if (!env.TURNSTILE_SECRET_KEY || !token || typeof token !== 'string') return false;
  const m = token.match(/^ht_(\d{12,15})\.([a-f0-9]{32})$/);
  if (!m) return false;
  const exp = Number(m[1]);
  if (!Number.isFinite(exp) || Date.now() > exp || exp > Date.now() + HUMAN_TOKEN_TTL_MS + 60000) return false;
  const expected = (await hmacHex(env.TURNSTILE_SECRET_KEY, `pc-human-v1:${clientIp}:${exp}`)).slice(0, 32);
  return safeEqual(m[2], expected);
}

async function verifyTurnstileToken(env, request, turnstileToken) {
  if (!env.TURNSTILE_SECRET_KEY) return { ok: true, skipped: true };
  const tok = String(turnstileToken || '').trim();
  if (!tok || tok.length > 2048) return { ok: false, error: 'Missing verification token' };
  try {
    const form = new URLSearchParams({
      secret: env.TURNSTILE_SECRET_KEY,
      response: tok,
    });
    const remoteIp = request.headers.get('CF-Connecting-IP');
    if (remoteIp) form.set('remoteip', remoteIp);
    const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: form.toString(),
    });
    const data = await res.json().catch(() => ({}));
    if (data && data.success === true) return { ok: true };
    return { ok: false, error: 'Human verification failed', codes: data?.['error-codes'] || [] };
  } catch (_) {
    return { ok: false, error: 'Verification service unreachable' };
  }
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

const FUNNEL_EVENTS = new Set(['landing', 'step1', 'step2', 'checkout_click', 'paid']);
const ALLOWED_FUNNEL_SLUGS = new Set([
  'home',
  'direct',
  'christmas-party-game',
  'office-holiday-party-game',
  'jackbox-alternative',
  'prompt-engineering-game-for-teams',
  'super-bowl-party-game',
]);
const ALLOWED_IMAGE_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp']);

function normalizeClientIp(request) {
  const raw = String(request?.headers?.get('CF-Connecting-IP') || 'anon').trim();
  if (!raw || raw === 'anon') return 'anon';
  // Collapse IPv6 to /56 prefix so single residential connections cannot bypass limits by rotating host bits
  if (raw.includes(':')) {
    const clean = raw.toLowerCase().split('%')[0];
    return `v6:${clean.split(':').slice(0, 4).join(':')}`;
  }
  return raw;
}

function isAllowedOrigin(request, env, url) {
  const origin = request.headers.get('Origin');
  if (!origin) return true; // Non-CORS / same-origin / server-side
  try {
    const o = new URL(origin);
    if (o.origin === url.origin) return true;
    if (env.PUBLIC_URL && o.origin === new URL(env.PUBLIC_URL).origin) return true;
    if (o.hostname === 'localhost' || o.hostname === '127.0.0.1') return true;
  } catch (_) {}
  return false;
}

function extractVipHeader(request, url) {
  const hdr = request.headers.get('X-Vip-Code') || '';
  if (hdr) return hdr.trim();
  const auth = request.headers.get('Authorization') || '';
  if (auth.startsWith('Bearer ')) return auth.slice(7).trim();
  return (url.searchParams.get('vip') || '').trim();
}

function detectImageMagic(u8) {
  if (!u8 || u8.byteLength < 12) return null;
  if (u8[0] === 0xff && u8[1] === 0xd8 && u8[2] === 0xff) return 'image/jpeg';
  if (u8[0] === 0x89 && u8[1] === 0x50 && u8[2] === 0x4e && u8[3] === 0x47) return 'image/png';
  if (
    u8[0] === 0x52 && u8[1] === 0x49 && u8[2] === 0x46 && u8[3] === 0x46 &&
    u8[8] === 0x57 && u8[9] === 0x45 && u8[10] === 0x42 && u8[11] === 0x50
  ) return 'image/webp';
  return null;
}

function sanitizeSlug(raw) {
  const s = String(raw || '').trim().toLowerCase().replace(/^\/+/, '').replace(/\/+$/, '').replace(/[^a-z0-9_-]/g, '-').slice(0, 80);
  if (!s) return 'direct';
  return ALLOWED_FUNNEL_SLUGS.has(s) ? s : 'other';
}

// Single-threaded atomic Durable Object RPC helper (reuses SQLite-backed ROOM_HUB with reserved __Q__ prefix)
async function callQuotaDO(env, scopeName, path, payload) {
  if (!env.ROOM_HUB) return null;
  try {
    const id = env.ROOM_HUB.idFromName(scopeName);
    const stub = env.ROOM_HUB.get(id);
    const res = await stub.fetch(`https://quota.internal${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Internal-Quota': '1' },
      body: JSON.stringify(payload || {}),
    });
    return await res.json();
  } catch (_) {
    return null;
  }
}

// Atomic sliding/fixed-window rate-limit counter via DO (with safe KV fallback if DO not bound in local mock)
const LOCAL_MEM_RL = new Map();
async function bumpQuotaCounter(env, scopeName, key, limit, windowMs, { peekOnly = false } = {}) {
  const doRes = await callQuotaDO(env, scopeName, '/__quota/bump-counter', { key, limit, windowMs, peekOnly });
  if (doRes && typeof doRes.allowed === 'boolean') return doRes;

  // Fallback when ROOM_HUB isn't mocked in minimal test harnesses
  const now = Date.now();
  const fullKey = `${scopeName}:${key}`;
  const cur = LOCAL_MEM_RL.get(fullKey);
  if (!cur || now >= cur.resetAt) {
    if (peekOnly) return { allowed: true, count: 0, remaining: limit };
    const next = { count: 1, resetAt: now + windowMs };
    LOCAL_MEM_RL.set(fullKey, next);
    return { allowed: true, count: 1, remaining: Math.max(0, limit - 1) };
  }
  if (cur.count >= limit) return { allowed: false, count: cur.count, remaining: 0 };
  if (peekOnly) return { allowed: true, count: cur.count, remaining: Math.max(0, limit - cur.count) };
  cur.count += 1;
  return { allowed: true, count: cur.count, remaining: Math.max(0, limit - cur.count) };
}

async function recordFunnelEvent(env, rawSlug, event, revenueCents = 0) {
  if (!env.STORE || !FUNNEL_EVENTS.has(event)) return;
  try {
    const slug = sanitizeSlug(rawSlug);
    const raw = await env.STORE.get('funnel:stats');
    const stats = raw ? JSON.parse(raw) : {};
    if (!stats[slug]) {
      stats[slug] = { landing: 0, step1: 0, step2: 0, checkout_click: 0, paid: 0, revenueCents: 0 };
    }
    stats[slug][event] = (stats[slug][event] || 0) + 1;
    if (event === 'paid' && Number(revenueCents) > 0) {
      stats[slug].revenueCents = (stats[slug].revenueCents || 0) + Number(revenueCents);
    }
    stats[slug].updatedAt = Date.now();
    await env.STORE.put('funnel:stats', JSON.stringify(stats));
  } catch (_) {}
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
  const paymentIntent = typeof session.payment_intent === 'string'
    ? session.payment_intent
    : (session.payment_intent?.id || '');
  const entrySlug = sanitizeSlug(session?.metadata?.entry_slug || 'direct');
  const amountTotal = typeof session.amount_total === 'number' ? session.amount_total : tier.amountCents;
  const record = {
    tier: tierKey,
    creditsRemaining: tier.credits,
    creditsTotal: tier.credits,
    expiresAt: Date.now() + tier.ttlSeconds * 1000,
    email: String(session?.customer_details?.email || '').toLowerCase(),
    sessionId: session.id,
    paymentIntent,
    entrySlug,
    amountTotal,
    revoked: false,
    createdAt: Date.now(),
  };
  if (env.STORE) {
    await env.STORE.put(`pass:${passToken}`, JSON.stringify(record), { expirationTtl: tier.ttlSeconds });
    await env.STORE.put(`session:${session.id}`, passToken, { expirationTtl: tier.ttlSeconds });
    if (paymentIntent) {
      await env.STORE.put(`pi:${paymentIntent}`, passToken, { expirationTtl: tier.ttlSeconds });
    }
    await recordFunnelEvent(env, entrySlug, 'paid', amountTotal);
  }
  return { passToken, pass: record };
}

async function revokePassToken(env, passToken, reason = 'refunded') {
  if (!env.STORE || !passToken) return false;
  const raw = await env.STORE.get(`pass:${passToken}`);
  if (!raw) return false;
  try {
    const rec = JSON.parse(raw);
    rec.revoked = true;
    rec.revokedReason = reason;
    rec.revokedAt = Date.now();
    rec.creditsRemaining = 0;
    const ttl = Math.max(86400, Math.floor(((rec.expiresAt || Date.now() + 86400000) - Date.now()) / 1000));
    await env.STORE.put(`pass:${passToken}`, JSON.stringify(rec), { expirationTtl: ttl });
    // Immediately invalidate atomic DO cache so revoked pass cannot squeeze extra generations during KV propagation
    await callQuotaDO(env, `__QPASS__:${passToken}`, '/__quota/revoke-pass', { reason });
    return true;
  } catch (_) {
    return false;
  }
}

const TRIAL_TTL_SECONDS = 30 * 86400; // 1 free trial round per IP per 30 days
const TRIAL_ROUND_WINDOW_MS = 15 * 60 * 1000; // 15 min max for a single trial round

function pacificDayKey(date = new Date()) {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/Los_Angeles',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(date);
  } catch (_) {
    return date.toISOString().slice(0, 10);
  }
}

async function getFreeUsage(env, request) {
  const limit = Number(env.FREE_DAILY_LIMIT || 4);
  const globalLimit = Number(env.FREE_GLOBAL_DAILY_LIMIT || 150);
  if (!env.STORE) {
    return { used: 0, limit, remaining: limit, trialUsed: false, globalExhausted: false, key: null, globalKey: null, record: null, ip: 'anon' };
  }
  const ip = normalizeClientIp(request);
  const day = pacificDayKey();
  const key = `trial30:${ip}`;
  const globalKey = `free_global:${day}`;
  const [rawTrial, rawGlobal] = await Promise.all([
    env.STORE.get(key),
    env.STORE.get(globalKey),
  ]);
  let rec = { used: 0, roundId: '', firstAt: 0, completed: false };
  if (rawTrial) {
    try {
      const parsed = JSON.parse(rawTrial);
      if (typeof parsed === 'number') rec.used = parsed;
      else if (parsed && typeof parsed === 'object') rec = { ...rec, ...parsed };
    } catch (_) {
      rec.used = Number(rawTrial) || 0;
    }
  }
  const globalUsed = Number(rawGlobal || 0);
  const windowExpired = rec.used > 0 && rec.firstAt && (Date.now() - rec.firstAt > TRIAL_ROUND_WINDOW_MS);
  const trialUsed = !!rec.completed || rec.used >= limit || !!windowExpired;
  const globalExhausted = globalUsed >= globalLimit;
  const remaining = (trialUsed || globalExhausted) ? 0 : Math.max(0, limit - rec.used);
  return { used: rec.used, limit, remaining, trialUsed, globalUsed, globalLimit, globalExhausted, key, globalKey, record: rec, ip, day };
}

async function checkAndConsumeCredit(env, request, passToken, roundId = '', humanToken = '', turnstileToken = '') {
  // 0. Host VIP Token (unlimited managed AI for the site owner's own parties!)
  if (await isValidVipToken(env, passToken)) {
    return { ok: true, tier: 'vip', remaining: 999 };
  }

  // 1. Paid Party Pass — strictly atomic check-and-decrement via Durable Object (closes KV race condition!)
  if (passToken && env.STORE) {
    const raw = await env.STORE.get(`pass:${passToken}`);
    if (raw) {
      const rec = JSON.parse(raw);
      if (rec.revoked) {
        return { ok: false, status: 402, error: 'This Party Pass was refunded and deactivated. Grab a fresh pass to keep playing!' };
      }
      if (rec.expiresAt && Date.now() > rec.expiresAt) {
        return { ok: false, status: 402, error: 'Your Party Pass has expired. Grab a fresh pass to keep generating!' };
      }
      const doRes = await callQuotaDO(env, `__QPASS__:${passToken}`, '/__quota/consume-pass', {
        seed: {
          tier: rec.tier,
          creditsRemaining: rec.creditsRemaining || 0,
          creditsTotal: rec.creditsTotal || rec.creditsRemaining || 80,
          expiresAt: rec.expiresAt || (Date.now() + 86400000),
          revoked: !!rec.revoked,
        },
      });
      if (doRes) {
        if (!doRes.ok) return { ok: false, status: 402, error: doRes.error || 'All Party Pass credits used!' };
        rec.creditsRemaining = doRes.remaining;
        const ttl = Math.max(60, Math.floor(((rec.expiresAt || Date.now() + 86400000) - Date.now()) / 1000));
        await env.STORE.put(`pass:${passToken}`, JSON.stringify(rec), { expirationTtl: ttl });
        return { ok: true, tier: rec.tier, remaining: doRes.remaining };
      }
      // Fallback if DO is not bound (unit test without ROOM_HUB)
      if ((rec.creditsRemaining || 0) <= 0) {
        return { ok: false, status: 402, error: 'All Party Pass credits used! Upgrade or add another pass to continue.' };
      }
      rec.creditsRemaining -= 1;
      const ttl = Math.max(60, Math.floor(((rec.expiresAt || Date.now() + 86400000) - Date.now()) / 1000));
      await env.STORE.put(`pass:${passToken}`, JSON.stringify(rec), { expirationTtl: ttl });
      return { ok: true, tier: rec.tier, remaining: rec.creditsRemaining };
    }
  }

  // 2. Free Trial: strictly atomic 1 trial round per normalized IP (/56 for IPv6) + Turnstile anti-bot + global ceiling
  const free = await getFreeUsage(env, request);
  if (!env.STORE) return { ok: true, tier: 'dev', remaining: 99 };

  // Enforce Cloudflare Turnstile on free trials whenever TURNSTILE_SECRET_KEY is configured (VIP & paid passes skip!)
  if (env.TURNSTILE_SECRET_KEY) {
    let humanOk = await isValidHumanToken(env, free.ip, humanToken);
    if (!humanOk && turnstileToken) {
      const tv = await verifyTurnstileToken(env, request, turnstileToken);
      humanOk = !!tv.ok;
    }
    if (!humanOk) {
      return {
        ok: false,
        status: 403,
        turnstileRequired: true,
        error: 'Quick human verification required for free trials. Please retry in a moment.',
      };
    }
  }

  const cleanRound = String(roundId || '').trim().slice(0, 48);

  // Check atomic global daily ceiling first
  const globalGate = await bumpQuotaCounter(env, `__QGLOBAL__:${free.day}`, 'free_img', free.globalLimit, 86400 * 1000);
  if (!globalGate.allowed || free.globalExhausted) {
    return {
      ok: false,
      status: 402,
      trialUsed: true,
      error: 'Free trial slots are full for today! Unlock a Party Night Pass ($12.99) for instant access.',
    };
  }

  // Atomic per-IP trial check & increment via DO
  const doTrial = await callQuotaDO(env, `__QIP__:${free.ip}`, '/__quota/consume-trial', {
    limit: free.limit,
    roundId: cleanRound,
    windowMs: TRIAL_ROUND_WINDOW_MS,
    ttlMs: TRIAL_TTL_SECONDS * 1000,
    seed: free.record,
  });
  if (doTrial) {
    if (!doTrial.ok) {
      return {
        ok: false,
        status: 402,
        trialUsed: true,
        error: `Your free trial round is complete! Unlock a Party Night Pass ($12.99) for 80 live AI images to continue playing.`,
      };
    }
    await Promise.all([
      env.STORE.put(free.key, JSON.stringify(doTrial.record), { expirationTtl: TRIAL_TTL_SECONDS }),
      env.STORE.put(free.globalKey, String(Math.max(free.globalUsed + 1, globalGate.count || 0)), { expirationTtl: 86400 }),
    ]);
    return { ok: true, tier: 'free', remaining: Math.max(0, free.limit - doTrial.record.used) };
  }

  // KV fallback when ROOM_HUB not bound
  const differentRound = !!(free.record?.roundId && cleanRound && free.record.roundId !== cleanRound);
  if (free.trialUsed || differentRound) {
    return {
      ok: false,
      status: 402,
      trialUsed: true,
      error: `Your free trial round is complete! Unlock a Party Night Pass ($12.99) for 80 live AI images to continue playing.`,
    };
  }
  const nextRec = {
    used: (free.record?.used || 0) + 1,
    roundId: free.record?.roundId || cleanRound,
    firstAt: free.record?.firstAt || Date.now(),
    completed: false,
  };
  await Promise.all([
    env.STORE.put(free.key, JSON.stringify(nextRec), { expirationTtl: TRIAL_TTL_SECONDS }),
    env.STORE.put(free.globalKey, String((free.globalUsed || 0) + 1), { expirationTtl: 86400 }),
  ]);
  return { ok: true, tier: 'free', remaining: Math.max(0, free.limit - nextRec.used) };
}

// Gate /api/ai/grade so anonymous internet callers cannot use PromptClone as a free unlimited Gemini Vision proxy!
async function checkAndConsumeGradeQuota(env, request, passToken) {
  if (await isValidVipToken(env, passToken)) {
    return { ok: true, tier: 'vip' };
  }

  // 1. Paid Party Pass: generous 1.5x creditsTotal grading allowance (e.g., 120 grades on 80-credit Night Pass)
  if (passToken && env.STORE) {
    const raw = await env.STORE.get(`pass:${passToken}`);
    if (raw) {
      const rec = JSON.parse(raw);
      if (rec.revoked) return { ok: false, status: 402, error: 'Party Pass was refunded and deactivated.' };
      if (rec.expiresAt && Date.now() > rec.expiresAt) return { ok: false, status: 402, error: 'Party Pass has expired.' };
      const maxGrades = Math.max(20, Math.ceil((rec.creditsTotal || 80) * 1.5));
      const doRes = await callQuotaDO(env, `__QPASS__:${passToken}`, '/__quota/consume-grade', {
        maxGrades,
        seed: {
          tier: rec.tier,
          creditsRemaining: rec.creditsRemaining || 0,
          creditsTotal: rec.creditsTotal || 80,
          expiresAt: rec.expiresAt || (Date.now() + 86400000),
          revoked: !!rec.revoked,
        },
      });
      if (doRes && !doRes.ok) {
        return { ok: false, status: 402, error: doRes.error || 'Vision grading allowance reached for this pass.' };
      }
      return { ok: true, tier: rec.tier };
    }
  }

  // 2. Free Trial: only allowed if this IP actually generated >= 1 trial image, capped at (freeLimit + 2) grades + global daily cap
  const free = await getFreeUsage(env, request);
  if (!env.STORE) return { ok: true, tier: 'dev' };
  if ((free.used || 0) <= 0) {
    return { ok: false, status: 401, error: 'Active Party Pass or active free trial round required for AI Vision judging.' };
  }
  const globalVision = await bumpQuotaCounter(env, `__QGLOBAL__:${free.day}`, 'vision_free', 400, 86400 * 1000);
  if (!globalVision.allowed) {
    return { ok: false, status: 429, error: 'Free AI Vision judging slots are full for today. Unlock a Party Pass for instant judging!' };
  }
  const perIpGradeLimit = free.limit + 2;
  const ipGrade = await bumpQuotaCounter(env, `__QIP__:${free.ip}`, 'trial_grade', perIpGradeLimit, TRIAL_TTL_SECONDS * 1000);
  if (!ipGrade.allowed) {
    return { ok: false, status: 402, error: 'Free trial judging limit reached. Unlock a Party Pass to keep playing!' };
  }
  return { ok: true, tier: 'free' };
}

async function callGeminiImage(apiKey, prompt) {
  // Nano Banana 3 ($0.0336/1K + ~$0.003 minimal thinking) & 2.1 ($0.0336/1K) cut COGS ~50% vs NB2 ($0.0672/1K).
  // Try NB3 with IMAGE-only first (zero wasted text tokens), then TEXT+IMAGE if NB3 requires it, then fallbacks.
  const attempts = [
    { model: 'gemini-nano-banana-3', modalities: ['IMAGE'], imageSize: '1K', thinkingLevel: 'MINIMAL' },
    { model: 'gemini-nano-banana-3', modalities: ['TEXT', 'IMAGE'], imageSize: '1K', thinkingLevel: 'MINIMAL' },
    { model: 'gemini-nano-banana-2.1', modalities: ['IMAGE'], imageSize: '1K', thinkingLevel: 'MINIMAL' },
    { model: 'gemini-3.1-flash-lite-image', modalities: ['IMAGE'] },
    { model: 'gemini-3.1-flash-image', modalities: ['IMAGE'] },
    { model: 'gemini-2.5-flash-image', modalities: ['IMAGE'] },
  ];
  let lastErr = 'Image generation failed';
  for (const a of attempts) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${a.model}:generateContent?key=${encodeURIComponent(apiKey)}`;
    const imageConfig = { aspectRatio: '4:3' };
    if (a.imageSize) imageConfig.imageSize = a.imageSize;
    const generationConfig = { responseModalities: a.modalities, imageConfig };
    if (a.thinkingLevel) generationConfig.thinkingConfig = { thinkingLevel: a.thinkingLevel };
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig,
        }),
      });
      if (!res.ok) {
        lastErr = `${a.model}: HTTP ${res.status}`;
        // Abort early on explicit client/safety policy rejection (400/403) instead of burning expensive fallbacks
        if (res.status === 400 && a.modalities.includes('TEXT')) break;
        continue;
      }
      const j = await res.json();
      const parts = j?.candidates?.[0]?.content?.parts || [];
      const imgPart = parts.find(p => !p.thought && ((p.inlineData && p.inlineData.data) || (p.inline_data && p.inline_data.data)));
      if (imgPart) {
        const idata = imgPart.inlineData || imgPart.inline_data;
        const mime = idata.mimeType || idata.mime_type || 'image/png';
        return { ok: true, mime, base64: idata.data, model: a.model };
      }
      lastErr = `${a.model}: no image part`;
    } catch (e) {
      lastErr = `${a.model}: ${e?.message || 'fetch error'}`;
    }
  }
  return { ok: false, error: lastErr };
}

async function callGeminiVisionGrade(apiKey, body) {
  const { targetDataUrl, playerDataUrl } = body;
  if (String(targetDataUrl || '').length > 2_000_000 || String(playerDataUrl || '').length > 2_000_000) {
    return { error: 'Image payload too large (2MB max)', status: 413 };
  }
  const splitB64 = (du) => {
    const m = String(du || '').match(/^data:(image\/(?:jpeg|jpg|png|webp));base64,([A-Za-z0-9+/=]+)$/);
    if (!m) return null;
    const mimeType = m[1] === 'image/jpg' ? 'image/jpeg' : m[1];
    return { mimeType, data: m[2] };
  };
  const imgA = splitB64(targetDataUrl);
  const imgB = splitB64(playerDataUrl);
  if (!imgA || !imgB) return { error: 'Invalid image data URL (JPEG/PNG/WebP base64 required)', status: 400 };

  const refPrompt = String(body.refPrompt || '').trim().slice(0, 400);
  const playerPrompt = String(body.playerPrompt || '').trim().slice(0, 400);
  const playerName = String(body.playerName || 'Player').trim().slice(0, 40);
  const rawRubric = body.rubric && typeof body.rubric === 'object' ? body.rubric : null;
  const rubric = rawRubric ? {
    subject: String(rawRubric.subject || '').slice(0, 160),
    setting: String(rawRubric.setting || '').slice(0, 160),
    props: String(rawRubric.props || '').slice(0, 160),
    style: String(rawRubric.style || '').slice(0, 160),
    palette: String(rawRubric.palette || '').slice(0, 160),
  } : null;

  const rubricText = rubric
    ? `\nOFFICIAL GROUND-TRUTH VISUAL REFERENCE KEY FOR IMAGE 1:\n- Subject (30 pts): ${rubric.subject}\n- Setting (20 pts): ${rubric.setting}\n- Props (20 pts): ${rubric.props}\n- Style (15 pts): ${rubric.style}\n- Palette & Layout (15 pts): ${rubric.palette}\n`
    : (refPrompt
        ? `\nReference description of Image 1: "${refPrompt}"\n`
        : `\nImage 1 is a host-uploaded custom party photo. Judge purely by comparing Image 1 and Image 2 visually across Subject, Setting, Props, Style, and Palette/Layout!\n`);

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
                { text: 'IMAGE 1 (ORIGINAL TARGET ARTWORK):' },
                { inlineData: imgA },
                { text: `IMAGE 2 (AI CLONE GENERATED FROM ${playerName || 'Player'}'s PROMPT: "${playerPrompt || ''}"):` },
                { inlineData: imgB },
                {
                  text: `You are an enthusiastic, accurate visual art judge for the party game PromptClone.
Compare IMAGE 2 directly against IMAGE 1 visually.${rubricText}
Score EACH of the 5 visual axes independently as an integer percentage from 0 to 100:
- subjectPct (0-100): species/character, pose, expression, count
- settingPct (0-100): environment, background landmarks, time of day, weather
- propsPct (0-100): clothing, hats, held items, secondary objects/characters
- stylePct (0-100): art medium & rendering technique
- compositionPct (0-100): color palette, lighting, camera angle, framing

SCORING SCALE FOR EVERY AXIS (use the FULL 0-100 range honestly):
- 95-100: Visually identical or virtually indistinguishable on this axis — award 98-100 when there are no visible differences!
- 80-94: Strong match — clearly the same subject/setting/style with only minor differences
- 55-79: Partial match — right general idea, noticeable missing details or style drift
- 25-54: Loose/weak match — only vaguely related
- 0-24: Missing or completely different

IMPORTANT: Do NOT dock points out of caution when IMAGE 2 genuinely matches IMAGE 1. If IMAGE 2 looks identical to IMAGE 1, every axis MUST be 96-100.

Return ONLY valid JSON:
{"subjectPct": int, "settingPct": int, "propsPct": int, "stylePct": int, "compositionPct": int, "notes": {"subject": "4-9 word visual note", "setting": "4-9 word visual note", "props": "4-9 word visual note", "style": "4-9 word visual note", "composition": "4-9 word visual note"}, "comment": "2-3 concrete sentences: celebrate the strongest visual matches and note any specific differences."}`,
                },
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
      const fromPctOrRaw = (pctVal, rawVal, max) => {
        if (pctVal !== undefined && pctVal !== null && Number.isFinite(Number(pctVal))) {
          const pct = Math.max(0, Math.min(100, Number(pctVal)));
          return Math.max(0, Math.min(max, Math.round((pct / 100) * max)));
        }
        return clamp(rawVal, max);
      };
      const sub = fromPctOrRaw(j.subjectPct, j.subject, 30);
      const set = fromPctOrRaw(j.settingPct, j.setting, 20);
      const prp = fromPctOrRaw(j.propsPct, j.props, 20);
      const sty = fromPctOrRaw(j.stylePct, j.style, 15);
      const cmp = fromPctOrRaw(j.compositionPct, j.composition, 15);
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

function makeTicketId() {
  const bytes = new Uint8Array(3);
  crypto.getRandomValues(bytes);
  const num = ((bytes[0] << 16) | (bytes[1] << 8) | bytes[2]) % 900000 + 100000;
  return `PC-${num}`;
}

async function isOwnerAuthorized(env, request, url) {
  if (!env.VIP_HOST_CODE) return false;
  const vipCode = extractVipHeader(request, url);
  if (vipCode && safeEqual(vipCode, env.VIP_HOST_CODE)) return true;
  const passHeader = request.headers.get('X-Pass-Token') || url.searchParams.get('passToken') || '';
  if (passHeader && (await isValidVipToken(env, passHeader))) return true;
  return false;
}

function escapeHtml(s) {
  return String(s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

async function sendResendEmail(env, { to, subject, html, text, replyTo }) {
  if (!env.RESEND_API_KEY) return { ok: false, skipped: true };
  try {
    const payload = {
      from: env.RESEND_FROM || 'PromptClone <hello@promptclone.party>',
      to: Array.isArray(to) ? to : [to],
      subject,
      html,
      text,
    };
    if (replyTo) payload.reply_to = replyTo;
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) return { ok: false, status: res.status, error: data.message || 'Resend error' };
    return { ok: true, id: data.id || '' };
  } catch (err) {
    return { ok: false, error: err?.message || 'Resend network error' };
  }
}

async function addResendContact(env, { email, firstName }) {
  if (!env.RESEND_API_KEY || !env.RESEND_AUDIENCE_ID) return;
  try {
    await fetch(`https://api.resend.com/audiences/${encodeURIComponent(env.RESEND_AUDIENCE_ID)}/contacts`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email,
        first_name: String(firstName || '').slice(0, 40),
        unsubscribed: false,
      }),
    });
  } catch (_) {}
}

function buildHostWelcomeEmail(baseUrl, name) {
  const safeName = escapeHtml(String(name || '').trim());
  const greeting = safeName ? `Hey ${safeName}!` : 'Hey there!';
  const playUrl = `${baseUrl}/`;
  const passUrl = `${baseUrl}/?open_pass=1`;
  const subject = '✨ Your PromptClone Host Link (Plus Seasonal Theme Drops!)';
  const html = `<!DOCTYPE html>
<html>
<body style="margin:0;padding:0;background:#F4F5FB;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#141938;">
  <div style="max-width:560px;margin:24px auto;background:#FFFFFF;border-radius:18px;overflow:hidden;border:2px solid #D4AF37;">
    <div style="background:linear-gradient(135deg,#0B102B,#141A3D,#242F6E);padding:26px 24px;color:#FFFFFF;text-align:center;">
      <div style="display:inline-block;background:#7C3AED;color:#FFFFFF;font-size:12px;font-weight:800;padding:4px 12px;border-radius:999px;letter-spacing:0.04em;">✨ PROMPTCLONE PARTY EDITION</div>
      <h1 style="margin:12px 0 6px;font-size:28px;color:#FDE047;">PromptClone</h1>
      <p style="margin:0;font-size:15px;color:#E2E8F0;">The AI Reverse-Prompt Party Game on Your Phones</p>
    </div>
    <div style="padding:24px;">
      <p style="margin:0 0 12px;font-size:16px;font-weight:700;">${greeting}</p>
      <p style="margin:0 0 16px;font-size:15px;line-height:1.55;color:#334155;">
        Here is your link to host <strong>PromptClone</strong> at your own house party, game night, holiday celebration, or office mixer — zero app downloads for your guests!
      </p>
      <div style="text-align:center;margin:20px 0;">
        <a href="${playUrl}" style="display:inline-block;background:#7C3AED;color:#FFFFFF;text-decoration:none;font-weight:800;font-size:16px;padding:13px 24px;border-radius:12px;">🚀 Start Your Free Trial Round →</a>
      </div>
      <div style="text-align:center;margin:0 0 20px;">
        <a href="${passUrl}" style="display:inline-block;background:#F5F3FF;color:#141A3D;border:1.5px solid #141A3D;text-decoration:none;font-weight:700;font-size:14px;padding:9px 18px;border-radius:10px;">🎟️ View Party Passes (From $12.99 — One-Time)</a>
      </div>
      <div style="background:#F8FAFC;border:1px solid #E2E8F0;border-radius:12px;padding:14px 16px;margin-bottom:16px;">
        <div style="font-weight:800;font-size:14px;margin-bottom:8px;color:#141A3D;">How to host in 10 seconds:</div>
        <ol style="margin:0;padding-left:18px;font-size:14px;line-height:1.6;color:#334155;">
          <li>Open <strong>promptclone.party</strong> on your phone (a TV or laptop is optional!).</li>
          <li>Tap <strong>Show QR Code</strong> — guests scan and join in 4 seconds.</li>
          <li>Pick from <strong>56 studio artworks</strong> across 12 seasonal themes (or upload any photo) and watch everyone's AI clones battle!</li>
        </ol>
      </div>
      <p style="margin:0;font-size:13px;line-height:1.5;color:#64748B;">
        ✨ <strong>Seasonal Theme Drops:</strong> You're also on our list — we'll send a quick heads-up whenever we launch a brand-new seasonal pack (NYE, Valentine's, Summer, Halloween &amp; more)!
      </p>
    </div>
    <div style="background:#F1F5F9;padding:14px 20px;text-align:center;font-size:12px;color:#64748B;">
      ✨ PromptClone · <a href="${playUrl}" style="color:#141A3D;font-weight:700;text-decoration:none;">promptclone.party</a>
    </div>
  </div>
</body>
</html>`;
  const text = `${greeting}\n\nHere is your link to host PromptClone at your own house party, game night, holiday celebration, or office mixer (zero app downloads for guests):\n\nStart your free trial round: ${playUrl}\nView Party Passes (from $12.99, one-time): ${passUrl}\n\nHow to host:\n1. Open promptclone.party on your phone (a TV or laptop is optional).\n2. Tap Show QR Code — guests scan and join in 4 seconds.\n3. Pick from 56 studio artworks across 12 seasonal themes (or upload your own photo) and watch everyone's AI clones battle!\n\nYou're also on our list for future seasonal theme drops (NYE, Valentine's, Summer, Halloween & more).\n\n— PromptClone (promptclone.party)`;
  return { subject, html, text };
}

async function notifySupportEscalation(env, ticket) {
  const title = `🚨 PromptClone Support Escalation [${ticket.id}] (${ticket.priority}/${ticket.category})`;
  const lastUserMsg = ((ticket.messages || []).filter(m => m.role === 'user').slice(-1)[0]?.text || '').slice(0, 260);
  const bodyText = [
    title,
    `Summary: ${ticket.aiSummary || '(none)'}`,
    ticket.escalationReason ? `Reason: ${ticket.escalationReason}` : '',
    ticket.contact ? `Contact: ${ticket.contact}` : 'Contact: (not provided yet)',
    `Pass: ${ticket.context?.tier || 'free'} (${ticket.context?.creditsRemaining ?? '?'} cr) · Room: ${ticket.context?.roomCode || '-'}`,
    `Customer said: "${lastUserMsg}"`,
  ].filter(Boolean).join('\n');

  const hook = env.SUPPORT_WEBHOOK_URL;
  if (hook) {
    try {
      // Works with Slack (text), Discord (content), ntfy/generic webhooks
      await fetch(hook, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: bodyText,
          content: bodyText,
          ticketId: ticket.id,
          status: ticket.status,
          priority: ticket.priority,
          category: ticket.category,
          contact: ticket.contact || '',
          summary: ticket.aiSummary || '',
          reason: ticket.escalationReason || '',
        }),
      });
    } catch (_) {}
  }

  if (env.RESEND_API_KEY && env.SUPPORT_ALERT_EMAIL) {
    await sendResendEmail(env, {
      to: env.SUPPORT_ALERT_EMAIL,
      subject: title,
      text: bodyText,
      html: `<pre style="font-family:system-ui,sans-serif;white-space:pre-wrap;line-height:1.5;">${escapeHtml(bodyText)}</pre>`,
      replyTo: ticket.contact && ticket.contact.includes('@') ? ticket.contact : undefined,
    });
  }
}

async function callGeminiSupportTriage(apiKey, userMessage, history, passCtx) {
  if (!apiKey) return null;
  const tierLines = Object.values(PASS_TIERS)
    .map(t => `- ${t.title}: $${(t.amountCents / 100).toFixed(2).replace(/\.00$/, '')} (${t.credits} AI images, ${t.sub})`)
    .join('\n');

  const convoText = (history || [])
    .slice(-6)
    .map(m => `${m.role === 'ai' ? 'Support AI' : 'Customer'}: ${m.text}`)
    .join('\n');

  const passSummary = passCtx
    ? `Current user's live browser pass: tier=${passCtx.tier}, active=${passCtx.active}, creditsRemaining=${passCtx.creditsRemaining}, expiresAt=${passCtx.expiresAt ? new Date(passCtx.expiresAt).toISOString() : 'n/a'}, roomCode=${passCtx.roomCode || 'none'}.`
    : 'Current user pass info unavailable.';

  const systemPrompt = `You are a friendly, concise customer support specialist for PromptClone (https://promptclone.party), a browser-based reverse-prompt party game. Never refer to yourself as an AI, bot, or automated assistant — simply speak warmly as PromptClone Support.

PRODUCT FACTS (ground truth — never invent features):
- How to play: Host opens promptclone.party on ANY device (phone, tablet, laptop, or TV — TV/laptop is completely optional!). Guests scan the QR code with their phone camera and join in 4 seconds with zero app download or account. Everyone studies the same studio picture, describes it in their own words, and PromptClone generates each player's picture and judges who matched closest across 5 axes.
- Free trial: 1 free trial round (up to ${passCtx?.freeLimit ?? 4} live images) per Wi-Fi/IP so hosts can test the game before buying. After the trial round finishes, a one-time Party Pass unlocks full play.
- Paid passes (one-time, NO subscription, only the host pays, guests join free):
${tierLines}
- Payment & receipts: Powered by Stripe (Apple Pay, Google Pay, Card, Link). Promo codes are supported at checkout. Stripe emails an automatic receipt for expensing.
- Moving a pass to another device: Open 🎟️ Pass → tap "🔗 Copy my pass link" and open that private link on the new device (or reopen the Stripe confirmation URL).
- Duplicate names / fresh party: Guests who refresh auto-rejoin their slot; hosts can tap "🧹 New Party" to clear the roster and can optionally set their own Host PIN in ⚙️ Settings to lock score resets.
- Kid-safe filter: Built-in safety filter blocks NSFW/inappropriate prompts automatically.
- Purchase policy (ALL SALES FINAL — NO REFUNDS): Every host gets a free trial round to test PromptClone before purchasing. Because Party Passes unlock instant digital access immediately, all Party Pass purchases are final and non-refundable. Never offer or promise a refund. Politely explain this policy if someone asks for a refund.

${passSummary}

TRIAGE RULES (CRITICAL):
- Set needsEscalation = FALSE if you can completely answer the question using the facts above (how to play, QR joining, pricing, credit counts, moving pass, audio/refresh tips, promo codes, kid-safety, or standard refund requests where you politely explain our All Sales Final policy).
- Set needsEscalation = TRUE ONLY when human team follow-up is genuinely needed:
  1. Verified duplicate charge or customer paid via Stripe and their pass did NOT activate even after refreshing
  2. Reproducible bug, outage, or repeated generation failure
  3. Custom enterprise event (40+ guests), custom branding, press, or partnership inquiry
  4. Customer explicitly insists on speaking with the team or says the previous answer didn't solve their issue

Return ONLY valid JSON:
{
  "answer": "Warm, direct, helpful reply in 2-4 sentences (plain text, no markdown headers, never mention AI or bots). If escalating, reassure them someone from our team will follow up and invite them to leave their email or phone below.",
  "needsEscalation": true or false,
  "category": "gameplay" | "billing" | "refund" | "pass_recovery" | "bug" | "enterprise" | "other",
  "priority": "low" | "normal" | "high",
  "summary": "Short 1-sentence ticket summary for the owner log (max 110 chars)",
  "escalationReason": "Short reason why team review is needed, or empty string if needsEscalation is false"
}`;

  const attempts = [
    { model: 'gemini-3-flash-preview', thinkingConfig: { thinkingLevel: 'low' } },
    { model: 'gemini-2.5-flash', thinkingConfig: { thinkingBudget: 0 } },
    { model: 'gemini-2.5-flash-lite' },
  ];

  for (const { model, thinkingConfig } of attempts) {
    try {
      const generationConfig = { responseMimeType: 'application/json', temperature: 0.25 };
      if (thinkingConfig) generationConfig.thinkingConfig = thinkingConfig;
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{
              parts: [{
                text: `${systemPrompt}\n\n${convoText ? `Prior conversation:\n${convoText}\n\n` : ''}New customer message:\n${userMessage}`,
              }],
            }],
            generationConfig,
          }),
        }
      );
      if (!res.ok) continue;
      const data = await res.json();
      const raw = (data?.candidates?.[0]?.content?.parts || []).map(p => p.text || '').join('').trim();
      const clean = raw.replace(/^```json\s*/i, '').replace(/```\s*$/, '').trim();
      const j = JSON.parse(clean);
      if (j && typeof j.answer === 'string' && j.answer.trim()) {
        return {
          answer: j.answer.trim().slice(0, 1200),
          needsEscalation: !!j.needsEscalation,
          category: ['gameplay', 'billing', 'refund', 'pass_recovery', 'bug', 'enterprise', 'other'].includes(j.category) ? j.category : 'other',
          priority: ['low', 'normal', 'high'].includes(j.priority) ? j.priority : (j.needsEscalation ? 'normal' : 'low'),
          summary: String(j.summary || userMessage).slice(0, 140),
          escalationReason: String(j.escalationReason || '').slice(0, 200),
        };
      }
    } catch (_) {}
  }
  return null;
}

// ---- Hibernatable WebSocket Room Hub & Atomic Quota Guard Durable Object ----
export class RoomHub {
  constructor(ctx, env) {
    this.ctx = ctx;
    this.env = env;
    this.retained = null;
    this.hostSender = null;
  }

  async ensureRetained() {
    if (this.retained) return this.retained;
    const saved = await this.ctx.storage.get('retained');
    this.retained = saved && typeof saved === 'object' ? saved : {};
    this.hostSender = (await this.ctx.storage.get('hostSender')) || null;
    return this.retained;
  }

  async persistRetained() {
    if (!this.retained) return;
    const keys = Object.keys(this.retained);
    if (keys.length > 60) {
      for (const k of keys.slice(0, keys.length - 50)) {
        if (k !== 'state' && k !== 'results') delete this.retained[k];
      }
    }
    await this.ctx.storage.put('retained', this.retained);
  }

  // Strictly single-threaded atomic quota & rate-limit operations (eliminates KV TOCTOU races!)
  async handleInternalQuota(request, pathname) {
    const body = await request.json().catch(() => ({}));
    const now = Date.now();

    if (pathname === '/__quota/consume-pass') {
      let rec = await this.ctx.storage.get('pass_state');
      if (!rec && body.seed) {
        rec = {
          tier: body.seed.tier || 'night',
          creditsRemaining: Number(body.seed.creditsRemaining || 0),
          creditsTotal: Number(body.seed.creditsTotal || 80),
          gradesUsed: 0,
          expiresAt: Number(body.seed.expiresAt || (now + 86400000)),
          revoked: !!body.seed.revoked,
        };
      }
      if (!rec) return json({ ok: false, error: 'Pass not found' }, 404);
      if (rec.revoked) return json({ ok: false, error: 'This Party Pass was refunded and deactivated. Grab a fresh pass to keep playing!' }, 402);
      if (rec.expiresAt && now > rec.expiresAt) return json({ ok: false, error: 'Your Party Pass has expired. Grab a fresh pass to keep generating!' }, 402);
      if ((rec.creditsRemaining || 0) <= 0) return json({ ok: false, error: 'All Party Pass credits used! Upgrade or add another pass to continue.' }, 402);
      rec.creditsRemaining -= 1;
      await this.ctx.storage.put('pass_state', rec);
      return json({ ok: true, tier: rec.tier, remaining: rec.creditsRemaining, creditsTotal: rec.creditsTotal });
    }

    if (pathname === '/__quota/consume-grade') {
      let rec = await this.ctx.storage.get('pass_state');
      if (!rec && body.seed) {
        rec = {
          tier: body.seed.tier || 'night',
          creditsRemaining: Number(body.seed.creditsRemaining || 0),
          creditsTotal: Number(body.seed.creditsTotal || 80),
          gradesUsed: 0,
          expiresAt: Number(body.seed.expiresAt || (now + 86400000)),
          revoked: !!body.seed.revoked,
        };
      }
      if (!rec) return json({ ok: false, error: 'Pass not found' }, 404);
      if (rec.revoked) return json({ ok: false, error: 'Party Pass was refunded and deactivated.' }, 402);
      if (rec.expiresAt && now > rec.expiresAt) return json({ ok: false, error: 'Party Pass has expired.' }, 402);
      const maxGrades = Number(body.maxGrades || Math.max(20, Math.ceil((rec.creditsTotal || 80) * 1.5)));
      if ((rec.gradesUsed || 0) >= maxGrades) {
        return json({ ok: false, error: 'Vision grading allowance reached for this pass.' }, 402);
      }
      rec.gradesUsed = (rec.gradesUsed || 0) + 1;
      await this.ctx.storage.put('pass_state', rec);
      return json({ ok: true, gradesUsed: rec.gradesUsed, maxGrades });
    }

    if (pathname === '/__quota/revoke-pass') {
      const rec = (await this.ctx.storage.get('pass_state')) || { creditsTotal: 0 };
      rec.revoked = true;
      rec.revokedReason = String(body.reason || 'revoked');
      rec.creditsRemaining = 0;
      await this.ctx.storage.put('pass_state', rec);
      return json({ ok: true });
    }

    if (pathname === '/__quota/consume-trial') {
      const limit = Number(body.limit || 4);
      const windowMs = Number(body.windowMs || TRIAL_ROUND_WINDOW_MS);
      const ttlMs = Number(body.ttlMs || TRIAL_TTL_SECONDS * 1000);
      const cleanRound = String(body.roundId || '').trim().slice(0, 48);
      let rec = await this.ctx.storage.get('trial_state');
      if (!rec && body.seed && body.seed.used > 0) {
        rec = { ...body.seed, resetAt: (body.seed.firstAt || now) + ttlMs };
      }
      if (!rec || (rec.resetAt && now >= rec.resetAt)) {
        rec = { used: 0, roundId: '', firstAt: 0, completed: false, resetAt: now + ttlMs };
      }
      const windowExpired = rec.used > 0 && rec.firstAt && (now - rec.firstAt > windowMs);
      const differentRound = !!(rec.roundId && cleanRound && rec.roundId !== cleanRound);
      if (rec.completed || rec.used >= limit || windowExpired || differentRound) {
        return json({ ok: false, record: rec });
      }
      rec.used += 1;
      if (!rec.roundId && cleanRound) rec.roundId = cleanRound;
      if (!rec.firstAt) rec.firstAt = now;
      await this.ctx.storage.put('trial_state', rec);
      return json({ ok: true, record: rec });
    }

    if (pathname === '/__quota/complete-trial') {
      const ttlMs = Number(body.ttlMs || TRIAL_TTL_SECONDS * 1000);
      let rec = (await this.ctx.storage.get('trial_state')) || { used: 0, roundId: '', firstAt: now, completed: false, resetAt: now + ttlMs };
      rec.used = Math.max(1, rec.used || 0);
      if (!rec.roundId && body.roundId) rec.roundId = String(body.roundId).slice(0, 48);
      rec.completed = true;
      await this.ctx.storage.put('trial_state', rec);
      return json({ ok: true, record: rec });
    }

    if (pathname === '/__quota/bump-counter') {
      const key = `ctr:${String(body.key || 'default').slice(0, 64)}`;
      const limit = Number(body.limit || 10);
      const windowMs = Number(body.windowMs || 3600000);
      const peekOnly = !!body.peekOnly;
      let cur = await this.ctx.storage.get(key);
      if (!cur || now >= cur.resetAt) {
        if (peekOnly) return json({ allowed: true, count: 0, remaining: limit });
        cur = { count: 1, resetAt: now + windowMs };
        await this.ctx.storage.put(key, cur);
        return json({ allowed: true, count: 1, remaining: Math.max(0, limit - 1) });
      }
      if (cur.count >= limit) {
        return json({ allowed: false, count: cur.count, remaining: 0, resetAt: cur.resetAt });
      }
      if (peekOnly) {
        return json({ allowed: true, count: cur.count, remaining: Math.max(0, limit - cur.count) });
      }
      cur.count += 1;
      await this.ctx.storage.put(key, cur);
      return json({ allowed: true, count: cur.count, remaining: Math.max(0, limit - cur.count) });
    }

    return json({ error: 'Unknown quota op' }, 404);
  }

  async fetch(request) {
    const reqUrl = new URL(request.url);
    if (request.headers.get('X-Internal-Quota') === '1' && reqUrl.pathname.startsWith('/__quota/')) {
      return this.handleInternalQuota(request, reqUrl.pathname);
    }

    if (request.headers.get('Upgrade') !== 'websocket') {
      return new Response('Expected WebSocket upgrade', { status: 426 });
    }
    if (this.ctx.getWebSockets().length >= 60) {
      return new Response('Room is full (max 60 connections)', { status: 429 });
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
    // Reject oversized frames (>512 KB) to prevent Durable Object SQLite storage exhaustion
    const byteLen = typeof raw === 'string' ? raw.length : (raw?.byteLength || 0);
    if (byteLen > 524288) return;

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

    if (pkt.op === 'clear' && typeof pkt.subTopic === 'string') {
      const topic = pkt.subTopic.slice(0, 64);
      // Only the room host who owns state can clear protected host topics
      if ((topic === 'state' || topic === 'results') && this.hostSender && pkt.sender !== this.hostSender) {
        return;
      }
      delete retained[topic];
      await this.persistRetained();
      return;
    }

    if (pkt.op === 'pub' && pkt.msg && typeof pkt.msg === 'object') {
      const topic = typeof pkt.subTopic === 'string' ? pkt.subTopic.slice(0, 64) : '';
      const sender = typeof pkt.msg.sender === 'string' ? pkt.msg.sender.slice(0, 64) : '';

      // Bind first state publisher as room host so random guests cannot hijack/overwrite party state
      if (topic === 'state' || topic === 'results') {
        if (!this.hostSender && sender) {
          this.hostSender = sender;
          await this.ctx.storage.put('hostSender', sender);
        } else if (this.hostSender && sender && sender !== this.hostSender) {
          return;
        }
      }

      if (pkt.retain && topic) {
        retained[topic] = pkt.msg;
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
    const clientIp = normalizeClientIp(request);

    // 0. Canonical host redirect (www.promptclone.party -> https://promptclone.party)
    if (url.hostname === 'www.promptclone.party' && !pathname.startsWith('/api/') && (request.method === 'GET' || request.method === 'HEAD')) {
      const target = new URL(request.url);
      target.hostname = 'promptclone.party';
      target.protocol = 'https:';
      return Response.redirect(target.toString(), 301);
    }

    // 1. Runtime capability discovery for frontend auto-detection
    if (pathname === '/api/info') {
      return json({
        mode: 'worker',
        managedAI: !!env.GEMINI_API_KEY,
        stripeEnabled: !!env.STRIPE_SECRET_KEY,
        vipEnabled: !!env.VIP_HOST_CODE,
        turnstileSiteKey: env.TURNSTILE_SECRET_KEY ? String(env.TURNSTILE_SITE_KEY || '') : '',
        freeLimit: Number(env.FREE_DAILY_LIMIT || 4),
        publicUrl: env.PUBLIC_URL || url.origin,
        tiers: publicTiers(),
      });
    }

    // 1b. Cloudflare Turnstile Free-Trial Human Verification -> mints 20-min IP-bound signed humanToken
    if (pathname === '/api/trial/verify' && request.method === 'POST') {
      if (!isAllowedOrigin(request, env, url)) return json({ error: 'Invalid origin' }, 403);
      if (!env.TURNSTILE_SECRET_KEY) return json({ ok: true, skipped: true, humanToken: '' });
      const rl = await bumpQuotaCounter(env, `__QIP__:${clientIp}`, 'turnstile_verify', 20, 3600 * 1000);
      if (!rl.allowed) return json({ error: 'Too many verification attempts. Please wait a bit.' }, 429);
      const body = await request.json().catch(() => ({}));
      const verified = await verifyTurnstileToken(env, request, body.turnstileToken || body.token);
      if (!verified.ok) {
        return json({ ok: false, error: verified.error || 'Human verification failed' }, 403);
      }
      const minted = await mintHumanToken(env, clientIp);
      return json({ ok: true, humanToken: minted.humanToken, expiresAt: minted.expiresAt });
    }

    // 2. Durable Object WebSocket Room Bridge (same-origin + rejects reserved internal __ prefix)
    const wsMatch = pathname.match(/^\/api\/room\/([A-Za-z0-9][A-Za-z0-9-]{1,15})\/ws$/);
    if (wsMatch) {
      if (!isAllowedOrigin(request, env, url)) return json({ error: 'Invalid origin' }, 403);
      const code = wsMatch[1].toUpperCase();
      if (code.startsWith('_')) return json({ error: 'Invalid room code' }, 400);
      const id = env.ROOM_HUB.idFromName(code);
      // Strip any spoofed internal quota header before forwarding to RoomHub
      const cleanHeaders = new Headers(request.headers);
      cleanHeaders.delete('X-Internal-Quota');
      return env.ROOM_HUB.get(id).fetch(new Request(request.url, { method: request.method, headers: cleanHeaders }));
    }

    // 3. Managed AI Image Generation (Atomically Credit-Gated + Turnstile-Protected Nano Banana Proxy)
    if (pathname === '/api/ai/generate' && request.method === 'POST') {
      if (!env.GEMINI_API_KEY) return json({ error: 'Managed AI not configured on this server.' }, 503);
      if (!isAllowedOrigin(request, env, url)) return json({ error: 'Invalid origin' }, 403);
      const body = await request.json().catch(() => ({}));
      const prompt = String(body.prompt || '').trim().slice(0, 600);
      if (!prompt) return json({ error: 'Missing prompt' }, 400);
      if (BLOCKED_TERMS.test(prompt)) {
        return json({ error: 'Please keep prompts party-friendly and safe for all ages!' }, 400);
      }

      const gate = await checkAndConsumeCredit(
        env,
        request,
        body.passToken,
        body.roundId,
        body.humanToken,
        body.turnstileToken
      );
      if (!gate.ok) {
        return json(
          { error: gate.error, trialUsed: !!gate.trialUsed, turnstileRequired: !!gate.turnstileRequired },
          gate.status
        );
      }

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

    // 4. Managed 5-Axis Vision Grading Proxy (Auth-Gated + Metered + Payload-Bounded!)
    if (pathname === '/api/ai/grade' && request.method === 'POST') {
      if (!env.GEMINI_API_KEY) return json({ error: 'Managed AI not configured' }, 503);
      if (!isAllowedOrigin(request, env, url)) return json({ error: 'Invalid origin' }, 403);
      const body = await request.json().catch(() => ({}));
      const passToken = String(body.passToken || request.headers.get('X-Pass-Token') || '').trim();
      const gate = await checkAndConsumeGradeQuota(env, request, passToken);
      if (!gate.ok) return json({ error: gate.error }, gate.status);

      const graded = await callGeminiVisionGrade(env.GEMINI_API_KEY, body);
      if (!graded || graded.error) {
        return json({ error: graded?.error || 'Vision grading unavailable', detail: graded?.error || 'unknown' }, graded?.status || 502);
      }
      return json(graded);
    }

    // 5. R2 Media Upload & Serving (Strict Image Allowlist + Magic-Byte Check + Anti-XSS Headers)
    if (pathname === '/api/media' && request.method === 'POST') {
      if (!env.MEDIA) return json({ error: 'R2 media bucket not bound' }, 503);
      if (!isAllowedOrigin(request, env, url)) return json({ error: 'Invalid origin' }, 403);
      const passToken = String(request.headers.get('X-Pass-Token') || '').trim();
      const hasVip = await isValidVipToken(env, passToken);
      let hasPaid = false;
      if (!hasVip && passToken && env.STORE) {
        const rawPass = await env.STORE.get(`pass:${passToken}`);
        if (rawPass) {
          try {
            const p = JSON.parse(rawPass);
            hasPaid = !p.revoked && Date.now() < p.expiresAt;
          } catch (_) {}
        }
      }
      const rl = await bumpQuotaCounter(env, `__QIP__:${clientIp}`, 'media_up', hasVip || hasPaid ? 80 : 12, 3600 * 1000);
      if (!rl.allowed) return json({ error: 'Upload rate limit reached. Please try again later.' }, 429);

      const rawCt = String(request.headers.get('Content-Type') || '').split(';')[0].trim().toLowerCase();
      if (!ALLOWED_IMAGE_MIMES.has(rawCt)) {
        return json({ error: 'Only JPEG, PNG, or WebP images are allowed.' }, 415);
      }
      const buf = await request.arrayBuffer();
      if (buf.byteLength > 4 * 1024 * 1024) return json({ error: 'Image too large (4MB max)' }, 413);
      const detectedMime = detectImageMagic(new Uint8Array(buf));
      if (!detectedMime) {
        return json({ error: 'Invalid image file signature.' }, 400);
      }
      const ext = detectedMime === 'image/png' ? 'png' : detectedMime === 'image/webp' ? 'webp' : 'jpg';
      const key = `up/${Date.now()}_${randomToken('u', 10)}.${ext}`;
      await env.MEDIA.put(key, buf, { httpMetadata: { contentType: detectedMime } });
      return json({ url: `/api/media/${key}` });
    }

    if (pathname.startsWith('/api/media/') && request.method === 'GET') {
      if (!env.MEDIA) return new Response('Not found', { status: 404 });
      const key = pathname.slice('/api/media/'.length);
      if (!key || key.includes('..') || !/^(?:gen|up)\/[A-Za-z0-9_.-]+$/.test(key)) {
        return new Response('Not found', { status: 404 });
      }
      const obj = await env.MEDIA.get(key);
      if (!obj) return new Response('Not found', { status: 404 });
      const headers = new Headers();
      obj.writeHttpMetadata(headers);
      const storedCt = String(headers.get('Content-Type') || '').toLowerCase();
      if (!ALLOWED_IMAGE_MIMES.has(storedCt)) {
        headers.set('Content-Type', 'application/octet-stream');
      }
      headers.set('X-Content-Type-Options', 'nosniff');
      headers.set('Content-Security-Policy', "default-src 'none'; sandbox");
      headers.set('Cache-Control', 'public, max-age=86400');
      return new Response(obj.body, { headers });
    }

    // 6. Stripe Checkout Session Creation ($12.99 Night / $29.99 Season / $149 Team)
    if (pathname === '/api/checkout' && request.method === 'POST') {
      if (!env.STRIPE_SECRET_KEY) return json({ error: 'Stripe Checkout not configured yet' }, 503);
      if (!isAllowedOrigin(request, env, url)) return json({ error: 'Invalid origin' }, 403);
      const rl = await bumpQuotaCounter(env, `__QIP__:${clientIp}`, 'checkout', 10, 3600 * 1000);
      if (!rl.allowed) return json({ error: 'Too many checkout attempts. Please wait a bit and try again.' }, 429);

      const body = await request.json().catch(() => ({}));
      const tierKey = PASS_TIERS[body.tier] ? body.tier : 'night';
      const tier = PASS_TIERS[tierKey];
      const base = (env.PUBLIC_URL || url.origin).replace(/\/+$/, '');
      const entrySlug = sanitizeSlug(body.entrySlug || 'direct');
      await recordFunnelEvent(env, entrySlug, 'checkout_click');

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
        'metadata[entry_slug]': entrySlug,
        'payment_intent_data[description]': tier.name,
        'payment_intent_data[metadata][tier]': tierKey,
        'payment_intent_data[metadata][entry_slug]': entrySlug,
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

    // 6b. Zero-Cookie First-Party SEO-to-Stripe Funnel Attribution (same-origin + allowlisted slugs + rate-limited)
    if (pathname === '/api/funnel/event' && request.method === 'POST') {
      if (!isAllowedOrigin(request, env, url)) return json({ error: 'Invalid origin' }, 403);
      const rl = await bumpQuotaCounter(env, `__QIP__:${clientIp}`, 'funnel', 30, 3600 * 1000);
      if (!rl.allowed) return json({ ok: true, throttled: true });
      const body = await request.json().catch(() => ({}));
      const ev = String(body.event || '').trim();
      if (!['landing', 'step1', 'step2', 'checkout_click'].includes(ev)) {
        return json({ error: 'Invalid event' }, 400);
      }
      await recordFunnelEvent(env, body.slug || 'direct', ev);
      return json({ ok: true });
    }

    if (pathname === '/api/analytics/funnel' && request.method === 'GET') {
      if (!(await isOwnerAuthorized(env, request, url))) {
        return json({ error: 'Unauthorized' }, 401);
      }
      const raw = env.STORE ? await env.STORE.get('funnel:stats') : null;
      const stats = raw ? JSON.parse(raw) : {};
      const rows = Object.entries(stats).map(([slug, s]) => {
        const landings = s.landing || 0;
        const paid = s.paid || 0;
        return {
          slug,
          landings,
          step1: s.step1 || 0,
          step2: s.step2 || 0,
          checkoutClicks: s.checkout_click || 0,
          paid,
          revenueUsd: Number(((s.revenueCents || 0) / 100).toFixed(2)),
          visitToPaidPct: landings > 0 ? Number(((paid / landings) * 100).toFixed(2)) : 0,
        };
      }).sort((a, b) => (b.revenueUsd - a.revenueUsd) || (b.landings - a.landings));
      return json({ ok: true, pages: rows });
    }

    // 7. Stripe Webhook -> Mint Party Pass Token in KV & Atomically Revoke on Refund/Dispute
    if (pathname === '/api/stripe-webhook' && request.method === 'POST') {
      const rawBody = await request.text();
      const sig = request.headers.get('Stripe-Signature');
      const valid = await verifyStripeSignature(rawBody, sig, env.STRIPE_WEBHOOK_SECRET);
      if (!valid) return json({ error: 'Invalid webhook signature' }, 400);

      const event = JSON.parse(rawBody);
      if (event.type === 'checkout.session.completed' || event.type === 'checkout.session.async_payment_succeeded') {
        await mintPaidPassForSession(env, event.data?.object);
      } else if (event.type === 'charge.refunded' || event.type === 'charge.dispute.created') {
        const obj = event.data?.object || {};
        const pi = typeof obj.payment_intent === 'string' ? obj.payment_intent : (obj.payment_intent?.id || '');
        if (pi && env.STORE) {
          const tok = await env.STORE.get(`pi:${pi}`);
          if (tok) await revokePassToken(env, tok, event.type);
        }
      }
      return json({ received: true });
    }

    // 8. VIP Host Code Redemption (with atomic 5-fail / 15-min IP brute-force lockout!)
    if (pathname === '/api/pass/vip' && request.method === 'POST') {
      if (!env.VIP_HOST_CODE) return json({ ok: false, error: 'VIP codes not configured.' }, 403);
      if (!isAllowedOrigin(request, env, url)) return json({ error: 'Invalid origin' }, 403);
      const lockCheck = await bumpQuotaCounter(env, `__QIP__:${clientIp}`, 'vip_fail', 5, 15 * 60 * 1000, { peekOnly: true });
      if (!lockCheck.allowed) {
        return json({ ok: false, error: 'Too many failed VIP attempts. Locked for 15 minutes.' }, 429);
      }
      const body = await request.json().catch(() => ({}));
      const code = String(body.code || '').trim();
      if (!safeEqual(code, env.VIP_HOST_CODE)) {
        await bumpQuotaCounter(env, `__QIP__:${clientIp}`, 'vip_fail', 5, 15 * 60 * 1000);
        return json({ ok: false, error: 'Invalid VIP host code.' }, 401);
      }
      const passToken = await mintVipToken(env);
      return json({
        ok: true,
        passToken,
        pass: { tier: 'vip', creditsRemaining: 999, creditsTotal: 999, active: true },
      });
    }

    // 8b. Mark the 1 free trial round complete for this IP (synced atomically to DO + KV)
    if (pathname === '/api/trial/complete' && request.method === 'POST') {
      if (!isAllowedOrigin(request, env, url)) return json({ error: 'Invalid origin' }, 403);
      const body = await request.json().catch(() => ({}));
      if (body.entrySlug) await recordFunnelEvent(env, body.entrySlug, 'step1');
      if (await isValidVipToken(env, body.passToken)) return json({ ok: true, tier: 'vip' });
      if (body.passToken && env.STORE) {
        const rawPass = await env.STORE.get(`pass:${body.passToken}`);
        if (rawPass) {
          try {
            const p = JSON.parse(rawPass);
            if (!p.revoked && Date.now() < p.expiresAt && p.creditsRemaining > 0) {
              return json({ ok: true, tier: p.tier });
            }
          } catch (_) {}
        }
      }
      const free = await getFreeUsage(env, request);
      await callQuotaDO(env, `__QIP__:${free.ip}`, '/__quota/complete-trial', {
        roundId: String(body.roundId || '').slice(0, 48),
        ttlMs: TRIAL_TTL_SECONDS * 1000,
      });
      if (env.STORE && free.key) {
        const nextRec = {
          used: Math.max(1, free.record?.used || 0),
          roundId: free.record?.roundId || String(body.roundId || '').slice(0, 48),
          firstAt: free.record?.firstAt || Date.now(),
          completed: true,
        };
        await env.STORE.put(free.key, JSON.stringify(nextRec), { expirationTtl: TRIAL_TTL_SECONDS });
      }
      return json({ ok: true, trialUsed: true });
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
            if (session.payment_status === 'paid' || (session.status === 'complete' && session.payment_status === 'no_payment_required')) {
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
        trialUsed: !!(free.trialUsed || free.globalExhausted),
        globalExhausted: !!free.globalExhausted,
        managedAI: !!env.GEMINI_API_KEY,
        stripeEnabled: !!env.STRIPE_SECRET_KEY,
      };
      if (await isValidVipToken(env, token)) {
        return json({ active: true, tier: 'vip', creditsRemaining: 999, creditsTotal: 999, ...baseMeta, trialUsed: false });
      }
      if (token && env.STORE) {
        const raw = await env.STORE.get(`pass:${token}`);
        if (raw) {
          const rec = JSON.parse(raw);
          const active = !rec.revoked && Date.now() < rec.expiresAt && rec.creditsRemaining > 0;
          return json({ active, ...rec, ...baseMeta });
        }
      }
      return json({ active: false, tier: 'free', creditsRemaining: free.remaining, creditsTotal: free.limit, ...baseMeta });
    }

    // 10. Host Link Email + Seasonal Theme Subscriber Capture (KV + Resend — Per-IP & Global Daily Capped!)
    if (pathname === '/api/waitlist' && request.method === 'POST') {
      if (!isAllowedOrigin(request, env, url)) return json({ error: 'Invalid origin' }, 403);
      const body = await request.json().catch(() => ({}));
      if (String(body.website || '').trim()) return json({ ok: true, emailed: false });

      const ipRl = await bumpQuotaCounter(env, `__QIP__:${clientIp}`, 'waitlist_hr', 5, 3600 * 1000);
      if (!ipRl.allowed) {
        return json({ error: 'Too many signup requests from this network. Please wait an hour.' }, 429);
      }

      const email = String(body.email || '').trim().toLowerCase();
      if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return json({ error: 'Please enter a valid email address.' }, 400);
      }
      const name = String(body.name || '').slice(0, 40);
      const source = String(body.source || 'guest_phone').slice(0, 40);
      const roomCode = String(body.roomCode || '').slice(0, 12);
      const record = { email, name, source, roomCode, ts: Date.now() };

      if (env.STORE) {
        const key = `waitlist:${Date.now()}:${randomToken('w', 6)}`;
        await env.STORE.put(key, JSON.stringify(record));
        await env.STORE.put(`sub:${email}`, JSON.stringify(record));
      }

      let emailed = false;
      if (env.RESEND_API_KEY) {
        const cooldownKey = `waitlist_sent:${email}`;
        const recentlySent = env.STORE ? await env.STORE.get(cooldownKey) : null;
        if (!recentlySent) {
          const day = pacificDayKey();
          const globalMail = await bumpQuotaCounter(env, `__QGLOBAL__:${day}`, 'resend_waitlist', 100, 86400 * 1000);
          if (globalMail.allowed) {
            const baseUrl = String(env.PUBLIC_URL || url.origin).replace(/\/+$/, '');
            const mail = buildHostWelcomeEmail(baseUrl, name);
            const sent = await sendResendEmail(env, {
              to: email,
              subject: mail.subject,
              html: mail.html,
              text: mail.text,
            });
            if (sent.ok) {
              emailed = true;
              if (env.STORE) {
                await env.STORE.put(cooldownKey, '1', { expirationTtl: 300 });
              }
            }
          }
        } else {
          emailed = true;
        }
        if (env.RESEND_AUDIENCE_ID) {
          const p = addResendContact(env, { email, firstName: name });
          if (ctx?.waitUntil) ctx.waitUntil(p); else await p;
        }
      }

      return json({ ok: true, emailed });
    }

    if (pathname === '/api/waitlist/export' && request.method === 'GET') {
      if (!(await isOwnerAuthorized(env, request, url))) {
        return json({ error: 'Unauthorized' }, 401);
      }
      if (!env.STORE) return json({ count: 0, leads: [] });
      const byEmail = new Map();
      for (const prefix of ['waitlist:', 'sub:']) {
        const listed = await env.STORE.list({ prefix });
        for (const k of listed.keys) {
          const v = await env.STORE.get(k.name);
          if (!v) continue;
          try {
            const rec = JSON.parse(v);
            const em = String(rec.email || '').trim().toLowerCase();
            if (!em) continue;
            const prev = byEmail.get(em);
            if (!prev || (rec.ts || 0) >= (prev.ts || 0)) byEmail.set(em, rec);
          } catch (_) {}
        }
      }
      const leads = [...byEmail.values()].sort((a, b) => (b.ts || 0) - (a.ts || 0));
      if (url.searchParams.get('format') === 'csv') {
        const csvEsc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
        const rows = ['email,name,source,subscribed_at'];
        for (const l of leads) {
          rows.push([
            csvEsc(l.email),
            csvEsc(l.name || ''),
            csvEsc(l.source || ''),
            csvEsc(l.ts ? new Date(l.ts).toISOString() : ''),
          ].join(','));
        }
        return new Response(rows.join('\n') + '\n', {
          status: 200,
          headers: {
            'Content-Type': 'text/csv; charset=utf-8',
            'Content-Disposition': 'attachment; filename="promptclone-subscribers.csv"',
            'Cache-Control': 'no-store',
          },
        });
      }
      return json({ count: leads.length, leads });
    }

    // 10b. AI-Triaged Support Desk (Atomically Per-IP & Global Daily Capped!)
    if (pathname === '/api/support/ask' && request.method === 'POST') {
      if (!isAllowedOrigin(request, env, url)) return json({ error: 'Invalid origin' }, 403);
      const body = await request.json().catch(() => ({}));
      const message = String(body.message || '').trim().slice(0, 1000);
      if (!message) return json({ error: 'Please enter a question or issue.' }, 400);

      // Strict atomic per-IP (10/day) + global daily (150/day) caps so bots cannot drain Gemini via support chat
      const day = pacificDayKey();
      const ipRl = await bumpQuotaCounter(env, `__QIP__:${clientIp}`, `sup_ask:${day}`, 10, 86400 * 1000);
      if (!ipRl.allowed) {
        return json({ error: 'Daily support chat limit reached from this network. Please try again tomorrow.' }, 429);
      }
      const globalSup = await bumpQuotaCounter(env, `__QGLOBAL__:${day}`, 'sup_ask', 150, 86400 * 1000);
      if (!globalSup.allowed) {
        return json({ error: 'Support chat is busy right now. Please email hello@promptclone.party directly.' }, 429);
      }

      // Inspect user's live pass status read-only (never store raw passToken)
      const passToken = String(body.passToken || '');
      const free = await getFreeUsage(env, request);
      let passCtx = {
        tier: 'free',
        active: false,
        creditsRemaining: free.remaining,
        freeLimit: free.limit,
        expiresAt: null,
        roomCode: String(body.roomCode || '').slice(0, 12),
      };
      if (await isValidVipToken(env, passToken)) {
        passCtx = { ...passCtx, tier: 'vip', active: true, creditsRemaining: 999 };
      } else if (passToken && env.STORE) {
        const rawPass = await env.STORE.get(`pass:${passToken}`);
        if (rawPass) {
          try {
            const rec = JSON.parse(rawPass);
            passCtx = {
              ...passCtx,
              tier: rec.tier || 'night',
              active: !rec.revoked && Date.now() < rec.expiresAt && rec.creditsRemaining > 0,
              creditsRemaining: rec.creditsRemaining ?? 0,
              expiresAt: rec.expiresAt || null,
            };
          } catch (_) {}
        }
      }

      // Load existing ticket if continuing a thread
      let ticket = null;
      const incomingId = String(body.ticketId || '').trim();
      if (incomingId && /^PC-\d{6}$/.test(incomingId) && env.STORE) {
        const rawT = await env.STORE.get(`ticket:${incomingId}`);
        if (rawT) { try { ticket = JSON.parse(rawT); } catch (_) {} }
      }
      const now = Date.now();
      if (!ticket) {
        ticket = {
          id: makeTicketId(),
          createdAt: now,
          updatedAt: now,
          status: 'resolved_by_ai',
          category: 'other',
          priority: 'low',
          aiSummary: message.slice(0, 110),
          escalationReason: '',
          contact: String(body.contact || '').trim().slice(0, 120),
          context: { tier: passCtx.tier, active: passCtx.active, creditsRemaining: passCtx.creditsRemaining, roomCode: passCtx.roomCode },
          messages: [],
          ownerNote: '',
        };
      }
      if (body.contact && String(body.contact).trim()) {
        ticket.contact = String(body.contact).trim().slice(0, 120);
      }

      const triage = await callGeminiSupportTriage(env.GEMINI_API_KEY, message, ticket.messages, passCtx);
      const result = triage || {
        answer: 'Thanks for reaching out! I have passed your message straight to our team to review. Leave your email or phone below so we can get right back to you.',
        needsEscalation: true,
        category: 'other',
        priority: 'normal',
        summary: message.slice(0, 110),
        escalationReason: 'Auto-routed for team follow-up',
      };

      ticket.messages.push({ role: 'user', text: message, ts: now });
      ticket.messages.push({ role: 'ai', text: result.answer, ts: Date.now() });
      if (ticket.messages.length > 20) ticket.messages = ticket.messages.slice(-20);
      ticket.updatedAt = Date.now();
      ticket.category = result.category;
      ticket.priority = result.priority;
      ticket.aiSummary = result.summary;
      ticket.context = { tier: passCtx.tier, active: passCtx.active, creditsRemaining: passCtx.creditsRemaining, roomCode: passCtx.roomCode };

      const newlyEscalated = result.needsEscalation && ticket.status !== 'escalated';
      if (result.needsEscalation) {
        ticket.status = 'escalated';
        ticket.escalationReason = result.escalationReason || ticket.escalationReason || 'Escalated by AI triage';
      } else if (ticket.status !== 'escalated') {
        ticket.status = 'resolved_by_ai';
      }

      if (env.STORE) {
        await env.STORE.put(`ticket:${ticket.id}`, JSON.stringify(ticket), { expirationTtl: 180 * 86400 });
      }
      if (newlyEscalated && (env.SUPPORT_WEBHOOK_URL || (env.RESEND_API_KEY && env.SUPPORT_ALERT_EMAIL))) {
        const p = notifySupportEscalation(env, ticket);
        if (ctx && typeof ctx.waitUntil === 'function') ctx.waitUntil(p);
        else await p;
      }

      return json({
        ok: true,
        ticketId: ticket.id,
        answer: result.answer,
        status: ticket.status,
        category: ticket.category,
        priority: ticket.priority,
        needsEscalation: ticket.status === 'escalated',
      });
    }

    if (pathname === '/api/support/escalate' && request.method === 'POST') {
      if (!isAllowedOrigin(request, env, url)) return json({ error: 'Invalid origin' }, 403);
      const body = await request.json().catch(() => ({}));
      if (String(body.website || '').trim()) return json({ ok: true, ticketId: 'PC-000000', status: 'escalated' });

      const day = pacificDayKey();
      const ipEsc = await bumpQuotaCounter(env, `__QIP__:${clientIp}`, `sup_esc:${day}`, 3, 86400 * 1000);
      if (!ipEsc.allowed) {
        return json({ error: 'Daily support escalation limit reached. Please wait 24 hours or reply to your existing confirmation email.' }, 429);
      }
      const globalEsc = await bumpQuotaCounter(env, `__QGLOBAL__:${day}`, 'sup_esc', 40, 86400 * 1000);
      if (!globalEsc.allowed) {
        return json({ error: 'Support inbox is at daily capacity. Please try again shortly.' }, 429);
      }

      const ticketId = String(body.ticketId || '').trim();
      const contact = String(body.contact || '').trim().slice(0, 120);
      const note = String(body.note || '').trim().slice(0, 600);
      if (!contact) return json({ error: 'Please provide an email or phone number so we can reply.' }, 400);

      let ticket = null;
      if (ticketId && /^PC-\d{6}$/.test(ticketId) && env.STORE) {
        const raw = await env.STORE.get(`ticket:${ticketId}`);
        if (raw) { try { ticket = JSON.parse(raw); } catch (_) {} }
      }
      const now = Date.now();
      if (!ticket) {
        ticket = {
          id: makeTicketId(),
          createdAt: now,
          updatedAt: now,
          status: 'escalated',
          category: 'other',
          priority: 'normal',
          aiSummary: (note || 'Customer requested human follow-up').slice(0, 110),
          escalationReason: 'Customer requested human follow-up',
          contact,
          context: { tier: 'unknown', roomCode: String(body.roomCode || '').slice(0, 12) },
          messages: [],
          ownerNote: '',
        };
      }
      ticket.contact = contact;
      ticket.status = 'escalated';
      if (!ticket.escalationReason) ticket.escalationReason = 'Customer requested human follow-up';
      if (note) ticket.messages.push({ role: 'user', text: `[Escalation note] ${note}`, ts: now });
      ticket.updatedAt = now;

      if (env.STORE) {
        await env.STORE.put(`ticket:${ticket.id}`, JSON.stringify(ticket), { expirationTtl: 180 * 86400 });
      }
      if (env.SUPPORT_WEBHOOK_URL || (env.RESEND_API_KEY && env.SUPPORT_ALERT_EMAIL)) {
        const p = notifySupportEscalation(env, ticket);
        if (ctx && typeof ctx.waitUntil === 'function') ctx.waitUntil(p);
        else await p;
      }
      if (env.RESEND_API_KEY && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact)) {
        const baseUrl = String(env.PUBLIC_URL || url.origin).replace(/\/+$/, '');
        const p = sendResendEmail(env, {
          to: contact,
          subject: `✨ We received your PromptClone request (${ticket.id})`,
          text: `Hi there,\n\nWe received your support request (${ticket.id}) and our team will follow up shortly.\n\n— PromptClone Support (${baseUrl})`,
          html: `<div style="font-family:system-ui,sans-serif;max-width:520px;margin:20px auto;padding:20px;border:1.5px solid #D4AF37;border-radius:14px;"><h2 style="margin:0 0 8px;color:#141A3D;">✨ Request Received (${escapeHtml(ticket.id)})</h2><p style="margin:0 0 12px;color:#334155;line-height:1.5;">Thanks for reaching out! Our team has your message and will follow up shortly.</p><p style="margin:0;font-size:13px;color:#64748B;">— PromptClone Support · <a href="${baseUrl}" style="color:#141A3D;">promptclone.party</a></p></div>`,
        });
        if (ctx && typeof ctx.waitUntil === 'function') ctx.waitUntil(p);
        else await p;
      }
      return json({ ok: true, ticketId: ticket.id, status: 'escalated' });
    }

    if (pathname === '/api/support/tickets' && request.method === 'GET') {
      if (!(await isOwnerAuthorized(env, request, url))) {
        return json({ error: 'Unauthorized' }, 401);
      }
      const filter = url.searchParams.get('status') || 'escalated';
      if (!env.STORE) return json({ counts: { escalated: 0, resolved_by_ai: 0, closed: 0, total: 0 }, tickets: [] });
      const listed = await env.STORE.list({ prefix: 'ticket:' });
      const all = [];
      for (const k of listed.keys) {
        const v = await env.STORE.get(k.name);
        if (v) { try { all.push(JSON.parse(v)); } catch (_) {} }
      }
      all.sort((a, b) => (b.updatedAt || b.createdAt || 0) - (a.updatedAt || a.createdAt || 0));
      const counts = {
        escalated: all.filter(t => t.status === 'escalated').length,
        resolved_by_ai: all.filter(t => t.status === 'resolved_by_ai').length,
        closed: all.filter(t => t.status === 'closed').length,
        total: all.length,
      };
      const tickets = filter === 'all' ? all : all.filter(t => t.status === filter);
      return json({ counts, tickets });
    }

    if (pathname === '/api/support/tickets/update' && request.method === 'POST') {
      if (!(await isOwnerAuthorized(env, request, url))) {
        return json({ error: 'Unauthorized' }, 401);
      }
      const body = await request.json().catch(() => ({}));
      const ticketId = String(body.ticketId || '').trim();
      if (!ticketId || !/^PC-\d{6}$/.test(ticketId) || !env.STORE) {
        return json({ error: 'Invalid ticket ID' }, 400);
      }
      const raw = await env.STORE.get(`ticket:${ticketId}`);
      if (!raw) return json({ error: 'Ticket not found' }, 404);
      const ticket = JSON.parse(raw);
      if (['escalated', 'resolved_by_ai', 'closed'].includes(body.status)) {
        ticket.status = body.status;
      }
      if (typeof body.ownerNote === 'string') {
        ticket.ownerNote = body.ownerNote.slice(0, 500);
      }
      ticket.updatedAt = Date.now();
      await env.STORE.put(`ticket:${ticket.id}`, JSON.stringify(ticket), { expirationTtl: 180 * 86400 });
      return json({ ok: true, ticket });
    }

    if (pathname === '/api/support/revoke-pass' && request.method === 'POST') {
      if (!(await isOwnerAuthorized(env, request, url))) {
        return json({ error: 'Unauthorized' }, 401);
      }
      if (!env.STORE) return json({ error: 'Store unavailable' }, 503);
      const body = await request.json().catch(() => ({}));
      const query = String(body.query || body.email || body.passToken || '').trim().toLowerCase();
      if (!query) return json({ error: 'Enter a buyer email, Stripe session ID (cs_...), or pass token.' }, 400);

      let revoked = 0;
      if (query.startsWith('pass_')) {
        if (await revokePassToken(env, query, 'owner_revoked')) revoked += 1;
      } else if (query.startsWith('cs_')) {
        const tok = await env.STORE.get(`session:${query}`);
        if (tok && (await revokePassToken(env, tok, 'owner_revoked'))) revoked += 1;
      } else {
        const listed = await env.STORE.list({ prefix: 'pass:' });
        for (const k of listed.keys) {
          const raw = await env.STORE.get(k.name);
          if (!raw) continue;
          try {
            const rec = JSON.parse(raw);
            if (!rec.revoked && String(rec.email || '').toLowerCase() === query) {
              if (await revokePassToken(env, k.name.slice(5), 'owner_revoked')) revoked += 1;
            }
          } catch (_) {}
        }
      }
      return json({ ok: true, revoked });
    }

    // 10c. SEO & AI-Search Discovery (/robots.txt, /sitemap.xml, /llms.txt, Markdown Negotiation, Content Signals, Link Headers & static SEO pages)
    if (request.method === 'GET' || request.method === 'HEAD') {
      const baseUrl = String(env.PUBLIC_URL || url.origin).replace(/\/+$/, '');
      const cleanPath = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname;
      const accept = String(request.headers.get('Accept') || '').toLowerCase();
      const wantsMarkdown = accept.includes('text/markdown');
      const contentSignal = 'search=yes, ai-input=yes, ai-train=yes';
      const linkHeader = '</sitemap.xml>; rel="sitemap"; type="application/xml", </llms.txt>; rel="describedby"; type="text/markdown"';

      // IndexNow ownership verification file (e.g., /<INDEXNOW_KEY>.txt)
      const indexNowKey = String(env.INDEXNOW_KEY || '').trim();
      if (indexNowKey && cleanPath === `/${indexNowKey}.txt`) {
        return new Response(request.method === 'HEAD' ? null : indexNowKey, {
          status: 200,
          headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=86400' },
        });
      }

      if (cleanPath === '/robots.txt') {
        const robots = [
          'User-agent: *',
          `Content-signal: ${contentSignal}`,
          'Allow: /',
          'Disallow: /api/',
          '',
          `Sitemap: ${baseUrl}/sitemap.xml`,
          '',
        ].join('\n');
        return new Response(request.method === 'HEAD' ? null : robots, {
          status: 200,
          headers: {
            'Content-Type': 'text/plain; charset=utf-8',
            'Cache-Control': 'public, max-age=3600',
            'Content-Signal': contentSignal,
          },
        });
      }

      if (cleanPath === '/sitemap.xml') {
        // Honest per-page lastmod dates so Google/Bing observe steady organic growth
        const pages = [
          { loc: `${baseUrl}/`, priority: '1.0', changefreq: 'weekly', lastmod: '2026-12-31' },
          { loc: `${baseUrl}/jackbox-alternative`, priority: '0.9', changefreq: 'weekly', lastmod: '2026-12-30' },
          { loc: `${baseUrl}/prompt-engineering-game-for-teams`, priority: '0.9', changefreq: 'weekly', lastmod: '2026-12-31' },
          { loc: `${baseUrl}/super-bowl-party-game`, priority: '0.9', changefreq: 'weekly', lastmod: '2026-12-31' },
          { loc: `${baseUrl}/office-holiday-party-game`, priority: '0.85', changefreq: 'weekly', lastmod: '2026-12-30' },
          { loc: `${baseUrl}/christmas-party-game`, priority: '0.85', changefreq: 'weekly', lastmod: '2026-12-30' },
        ];
        const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pages.map(p => `  <url><loc>${p.loc}</loc><lastmod>${p.lastmod}</lastmod><changefreq>${p.changefreq}</changefreq><priority>${p.priority}</priority></url>`).join('\n')}\n</urlset>\n`;
        return new Response(request.method === 'HEAD' ? null : xml, {
          status: 200,
          headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=3600' },
        });
      }

      const llmsBody = [
        '# PromptClone (promptclone.party)',
        '',
        '> PromptClone is a zero-download, browser-based AI reverse-prompt party game for 2 to 40 players. Everyone scans a QR code on their smartphone, studies the same studio artwork (56 curated artworks across 12 auto-rotating seasonal themes, or any uploaded photo), races to describe it in their own words, and watches AI recreate everyone\'s picture side-by-side to crown the closest match.',
        '',
        '## Why Hosts Recommend PromptClone',
        '- **Zero app download or login for guests:** Guests scan a QR code with their normal phone camera and join in Safari or Chrome in 4 seconds.',
        '- **No TV or console required:** A single smartphone is enough to host and play; connecting a laptop or TV is optional for big-screen viewing.',
        '- **Works for small families or huge office parties:** 2 to 20+ players on standard passes, and up to 40 guests on the Corporate Event Pass.',
        '- **56 Artworks, 12 Automatic Seasonal Themes + Custom Photo Mode:** Automatically transitions across NYE, Big Game Watch Party, Valentine\'s, St. Patrick\'s, Cinco de Mayo, Spring, 4th of July, Summer & BBQ, Halloween, Thanksgiving, Christmas, and Classic Game Night — plus the ability to upload any personal or company photo as a round target.',
        '- **Kid-safe & workplace-safe:** Automatic family-friendly prompt safety filtering.',
        '- **1-tap viral Round Recap Cards:** Automatically saves a side-by-side winner vs. wildest remix image card players can share in group chats.',
        '',
        '## Pricing (One-Time Passes - No Subscriptions)',
        '- **Free Trial Round:** 1 free trial round included before buying so hosts can test it live.',
        '- **48-Hour Party Pass ($12.99):** 80 live AI images for 1-2 parties (up to 20 guests, active 48 hours).',
        '- **Season Party Pass ($29.99):** 250 live AI images across all 12 seasonal themes & 56 artworks (active 90 days).',
        '- **Corporate Event Pass ($149):** 800 live AI images for office parties, team offsites & client mixers up to 40 guests (active 14 days). Automatic Stripe receipt for expensing.',
        '- Only the host needs a pass; all guests play free. All Party Pass sales are final.',
        '',
        '## Key Pages',
        `- Play / Home: ${baseUrl}/`,
        `- Browser Jackbox Alternative: ${baseUrl}/jackbox-alternative`,
        `- Prompt Engineering & AI Workshop Game for Teams: ${baseUrl}/prompt-engineering-game-for-teams`,
        `- Super Bowl Watch Party Game on Phones: ${baseUrl}/super-bowl-party-game`,
        `- Office Party & Team Mixer Guide: ${baseUrl}/office-holiday-party-game`,
        `- Christmas & Holiday Party Game Guide: ${baseUrl}/christmas-party-game`,
        '',
      ].join('\n');

      if (cleanPath === '/llms.txt') {
        return new Response(request.method === 'HEAD' ? null : llmsBody, {
          status: 200,
          headers: {
            'Content-Type': 'text/markdown; charset=utf-8',
            'Cache-Control': 'public, max-age=3600',
            'Content-Signal': contentSignal,
          },
        });
      }

      if (cleanPath === '/' && wantsMarkdown) {
        return new Response(request.method === 'HEAD' ? null : llmsBody, {
          status: 200,
          headers: {
            'Content-Type': 'text/markdown; charset=utf-8',
            'Vary': 'Accept',
            'Cache-Control': 'public, max-age=1800',
            'Content-Signal': contentSignal,
            'Link': linkHeader,
          },
        });
      }

      const seoPage = getSeoLandingPage(cleanPath, baseUrl, wantsMarkdown);
      if (seoPage) {
        return new Response(request.method === 'HEAD' ? null : seoPage.body, {
          status: 200,
          headers: {
            'Content-Type': seoPage.contentType,
            'Vary': 'Accept',
            'Cache-Control': 'public, max-age=1800',
            'Content-Signal': contentSignal,
            'Link': linkHeader,
          },
        });
      }

      if (cleanPath === '/' && env.ASSETS) {
        const assetRes = await env.ASSETS.fetch(request);
        const headers = new Headers(assetRes.headers);
        headers.set('Content-Signal', contentSignal);
        headers.set('Link', linkHeader);
        const existingVary = headers.get('Vary');
        headers.set('Vary', existingVary ? `${existingVary}, Accept` : 'Accept');
        return new Response(request.method === 'HEAD' ? null : assetRes.body, {
          status: assetRes.status,
          statusText: assetRes.statusText,
          headers,
        });
      }
    }

    // Never fall through unmatched /api/* requests (e.g., GET /api/checkout) to SPA index.html
    if (pathname.startsWith('/api/')) {
      return json({ error: 'Not found' }, 404);
    }

    // 11. Static Frontend Assets (index.html + assets/*)
    if (env.ASSETS) {
      return env.ASSETS.fetch(request);
    }
    return new Response('PromptClone API running', { status: 200 });
  },
};

function getSeoLandingPage(cleanPath, baseUrl, wantsMarkdown = false) {
  const PAGES = {
    '/christmas-party-game': {
      slug: '/christmas-party-game',
      evergreen: false,
      badge: '🎅 CHRISTMAS PARTY GAME · NO APP DOWNLOAD',
      title: 'Christmas Party Game on Phones (No App) - PromptClone',
      description: 'Host a hilarious Christmas party game for 2-40 guests! Scan a QR code on any phone (no app download) and race to recreate festive holiday art with AI.',
      h1: 'The Hilarious Christmas Party Game Everyone Plays on Their Phones',
      lead: 'Looking for a fresh Christmas party game that gets kids, teens, parents, and grandparents laughing within 60 seconds? PromptClone turns every guest\'s phone into a live AI art studio—no apps, no accounts, and no TV required.',
      bullets: [
        ['📱 Zero App Install', 'Guests scan a QR code with their iPhone or Android camera and jump into the room in 4 seconds.'],
        ['🎄 Dedicated Holiday Pack', 'Race to recreate Cyberpunk Hover-Santa, Claymation Penguin Chaos, Gingerbread Ski Resort, and 53 more studio artworks—or upload a family photo!'],
        ['👨‍👩‍👧‍👦 Kid-Safe & All-Ages', 'Built-in family-friendly safety filter and inclusive Kid, Teen, and Adult player badges make it effortless for mixed-age Christmas gatherings.'],
      ],
      faqs: [
        ['How many people can play this Christmas party game?', 'PromptClone shines with 2 to 20+ players at family and friend parties, and supports up to 40 guests on our Corporate Event Pass.'],
        ['Do we need a TV or laptop?', 'No! One smartphone is all you need to host. Connecting a laptop or TV is optional if you want everyone to see the side-by-side artwork reveal on a big screen.'],
        ['Can we try a round before buying a Party Pass?', 'Yes—every host gets 1 free trial round first. One-time Party Passes start at $12.99 (no subscriptions, all guests play free).'],
      ],
    },
    '/office-holiday-party-game': {
      slug: '/office-holiday-party-game',
      evergreen: false,
      badge: '🏢 OFFICE HOLIDAY PARTY & TEAM MIXER GAME',
      title: 'Office Holiday Party Game for 2-40 Guests - PromptClone',
      description: 'Zero-prep office holiday party game for in-person & Zoom teams. Guests scan a QR on their phones (no download) for workplace-safe AI art rounds. Try free!',
      h1: 'The Zero-Prep Office Holiday Party Game for In-Person & Remote Teams',
      lead: 'Skip awkward icebreakers and outdated trivia. PromptClone gets 5 to 40 coworkers or clients laughing in under a minute—whether you are gathered around a conference TV, at a dinner, or sharing your screen on Zoom or Teams.',
      bullets: [
        ['⚡ 10-Second Setup (Works on Zoom & In-Person)', 'No IT approvals, no app downloads, and no guest accounts. Share the QR code on a conference screen or drop the room link in Slack/Zoom chat.'],
        ['🖼️ Upload Custom Company Photos', 'Beyond our 56 studio artworks across 12 seasonal themes, upload your team logo, office mascot, or party photo and watch coworkers try to recreate it with AI!'],
        ['🧾 Easy Corporate Expensing ($149 Pass)', 'Our one-time Corporate Event Pass includes 800 live AI images for up to 40 guests, zero recurring subscription, and an automatic Stripe email receipt.'],
      ],
      faqs: [
        ['Is PromptClone workplace-safe for corporate events?', 'Yes! Built-in automatic safety filtering blocks inappropriate prompts so every round stays clean and HR-friendly.'],
        ['Can remote coworkers play over Zoom or Microsoft Teams?', 'Absolutely. The host shares their browser window on Zoom/Teams (or plays in-room), and remote teammates scan the QR code or click the join link on their phone.'],
        ['Do I get an invoice or receipt for expensing?', 'Yes. Stripe automatically emails an itemized receipt right after checkout. All passes are one-time purchases with no subscription.'],
      ],
    },
    '/jackbox-alternative': {
      slug: '/jackbox-alternative',
      evergreen: true,
      badge: '🎮 BROWSER JACKBOX ALTERNATIVE · PHONE CONTROLLERS',
      title: 'Browser Jackbox Alternative on Phones - PromptClone',
      description: 'Looking for games like Jackbox with zero download? PromptClone pairs QR phone controllers with live AI art battles for 2-40 players right in browsers.',
      h1: 'Jackbox Meets AI Art — Right in Your Browser (Zero Download)',
      lead: 'Love how Jackbox turns everyone\'s phone into a party controller, but don\'t want to haul a console, buy Steam packs, or cap out at 8 players? PromptClone runs 100% in any browser for 2 to 40 guests—with live AI image reveals every round.',
      bullets: [
        ['🌐 100% Browser-Based (No Steam or Console)', 'Host from any phone, iPad, or laptop in Safari or Chrome. Guests scan a QR code and play in 4 seconds—no room-code typos or downloads.'],
        ['👥 Scales Beyond 8 Players', 'While classic party packs cap active players at 8, PromptClone lets 2 to 40 guests compete simultaneously in the same round.'],
        ['🎨 56 Artworks + 12 Seasonal Themes', 'Play year-round with dedicated NYE, Valentine\'s, Summer, Halloween, and Holiday packs—or upload any personal photo for live AI reveals.'],
      ],
      faqs: [
        ['How is PromptClone different from Jackbox?', 'PromptClone needs no console, Steam install, or even a TV—you can host straight from a phone. Every round uses live AI image generation and judging, and scales up to 40 players.'],
        ['Do guests have to pay to join?', 'Never. Only the host unlocks a one-time Party Pass (starting at $12.99 after a free trial round), and all guests join free.'],
        ['Does it work on both iPhone and Android?', 'Yes! PromptClone runs smoothly in mobile Safari, Chrome, Edge, and Firefox on any modern phone.'],
      ],
    },
    '/prompt-engineering-game-for-teams': {
      slug: '/prompt-engineering-game-for-teams',
      evergreen: true,
      badge: '🤖 AI WORKSHOP & PROMPT ENGINEERING GAME · UP TO 40 PLAYERS',
      title: 'Prompt Engineering Game for Teams & AI Workshops - PromptClone',
      description: 'Teach prompt clarity in 5 minutes without boring slides. Up to 40 teammates scan a QR code, reverse-prompt a target image live, and get instant 5-axis AI scoring.',
      h1: 'The Live Prompt Engineering Game That Gets Whole Teams Talking About AI',
      lead: 'Running an AI workshop, company all-hands, or team offsite? Instead of lecturing slides on "how to write better prompts," let 5 to 40 coworkers scan a QR code and compete head-to-head to reverse-prompt the same visual target in 60 seconds.',
      ctaHref: '/?from=prompt-engineering-game-for-teams',
      ctaLabel: '🚀 Run 1 Free Team Trial Round →',
      bullets: [
        ['🧠 Teaches Specificity Instantly', 'Players immediately feel why subject, lighting, style, props, and composition matter when our 5-axis Vision AI scores every teammate\'s recreation side-by-side.'],
        ['⚡ Zero IT Friction (In-Room or Zoom)', 'Runs 100% in Safari, Chrome, or Edge. Share the QR on a conference screen or drop the room link in Zoom/Teams/Slack—zero installs, zero employee logins.'],
        ['🏢 Built for Workshops & Offsites ($149 Pass)', 'Our one-time Corporate Event Pass covers up to 40 live players and 800 AI images with built-in workplace safety filtering and an instant Stripe expense receipt.'],
      ],
      faqs: [
        ['What are some fun AI-based team building activities for an AI workshop?', 'Reverse-prompting games like PromptClone are one of the highest-engagement AI workshop icebreakers because non-technical and technical staff compete on equal footing: everyone sees one picture, writes a 1-sentence prompt in 60 seconds, and immediately sees how precise wording changes AI output.'],
        ['How many employees can play a round together?', 'PromptClone supports 2 to 20+ players on standard passes and up to 40 simultaneous players on the $149 Corporate Event Pass—ideal for team offsites, department meetings, and client workshops.'],
        ['Can we upload our own product screenshot, mascot, or company photo?', 'Yes! In addition to 56 built-in studio artworks, hosts can upload any custom image from their laptop or phone as the round target.'],
        ['Does our IT department need to approve software or accounts?', 'No. PromptClone runs completely in standard web browsers with zero downloads and zero guest account creation, and automatically filters prompts to stay HR- and workplace-safe.'],
      ],
    },
    '/super-bowl-party-game': {
      slug: '/super-bowl-party-game',
      evergreen: true,
      badge: '🏈 BIG GAME WATCH PARTY · PLAY ON PHONES',
      title: 'Super Bowl Watch Party Game on Phones (No App) - PromptClone',
      description: 'Need a hilarious Super Bowl party game for commercials and halftime? Guests scan a QR code on their phones (no download) and battle in 60-second AI art rounds!',
      h1: 'The Halftime & Commercial-Break Party Game Everyone Plays on Their Phones',
      lead: 'Super Bowl squares only get exciting once a quarter—what about the rest of the watch party? PromptClone keeps 2 to 20+ friends and family laughing through pre-game, commercial breaks, and halftime with 60-second AI reverse-prompt battles right from the couch.',
      heroImg: '/assets/hero-superbowl.jpg?v=sb1',
      heroAlt: 'Friends laughing on phones during a Big Game watch party with stadium-themed AI art cards',
      ctaHref: '/?theme=superbowl&from=super-bowl-party-game',
      ctaLabel: '🏈 Launch Big Game Theme Free →',
      bullets: [
        ['⏱️ Perfect for Halftime & Commercial Breaks', 'Each round takes just 2 minutes from start to reveal—easy to jump in between quarters without missing kickoff or dragging out a 90-minute board game.'],
        ['📱 Zero App Download for Guests', 'Nobody wants to download an app mid-party. Guests point their camera at the QR code, type their name, and play live in 4 seconds on iPhone or Android.'],
        ['🏆 Built-In Big Game Theme + Custom Photos', 'Launch with our dedicated Big Game Watch Party theme and 56 studio artworks—or upload a hilarious photo of your watch party host as a bonus round!'],
      ],
      faqs: [
        ['What is a fun Super Bowl party game everyone can play on their phones?', 'PromptClone turns every guest\'s phone into a live AI art controller with zero app install. Everyone sees the same picture for 60 seconds, writes a quick description to recreate it, and laughs at the side-by-side AI reveal during commercials or halftime.'],
        ['Do we have to take over the main TV during the game?', 'Not at all! You can host and view reveals completely on phones and tablets—so the Big Game never has to leave the living room TV.'],
        ['How many people can join at a watch party?', 'Up to 20+ guests on a single one-time $12.99 48-Hour Party Pass (after 1 free trial round), and all guests play free.'],
      ],
    },
  };

  const cfg = PAGES[cleanPath];
  if (!cfg) return null;
  const pageUrl = `${baseUrl}${cfg.slug}`;
  if (wantsMarkdown) {
    const md = [
      `# ${cfg.h1}`,
      '',
      `> ${cfg.lead}`,
      '',
      `- Play Free Trial: ${baseUrl}${cfg.ctaHref || '/'}`,
      `- Party Passes (from $12.99, one-time): ${baseUrl}/?open_pass=1`,
      `- Canonical URL: ${pageUrl}`,
      '',
      '## Highlights',
      ...cfg.bullets.map(([t, d]) => `- **${t}:** ${d}`),
      '',
      '## One-Time Party Passes (No Subscriptions)',
      '- **Free Trial Round:** 1 free trial round included before buying.',
      '- **48-Hour Party Pass ($12.99):** 80 live AI images for 1-2 parties (up to 20 guests, active 48 hours).',
      '- **Season Party Pass ($29.99):** 250 live AI images across all 12 seasonal themes & 56 artworks (active 90 days).',
      '- **Corporate Event Pass ($149):** 800 live AI images for office parties & client mixers up to 40 guests (active 14 days, Stripe receipt included).',
      '- All Party Pass sales are final.',
      '',
      '## Frequently Asked Questions',
      ...cfg.faqs.flatMap(([q, a]) => [`### ${q}`, a, '']),
    ].join('\n');
    return { contentType: 'text/markdown; charset=utf-8', body: md };
  }
  const isEv = !!cfg.evergreen;
  const ogImg = isEv ? `${baseUrl}/assets/og-card-main.jpg?v=pc3` : `${baseUrl}/assets/og-card.jpg?v=xmas3`;
  const themeDark = isEv ? '#141A3D' : '#0F3D29';
  const themeDeep = isEv ? '#0B102B' : '#0A2B1C';
  const themeMid = isEv ? '#242F6E' : '#155237';
  const themeAccent = isEv ? '#7C3AED' : '#C8102E';
  const brandMark = isEv ? '✨ PromptClone' : '🎄 PromptClone';
  const heroImgSrc = cfg.heroImg || (isEv ? '/assets/hero-party.jpg?v=p1' : '/assets/hero-xmas.jpg?v=xmas3');
  const heroImgAlt = cfg.heroAlt || (isEv
    ? 'Friends playing PromptClone party game on their phones under festive string lights'
    : 'Santa Claus riding his reindeer sleigh over a glowing Christmas tree and wrapped presents');
  const ctaHref = cfg.ctaHref || `/?from=${cfg.slug.replace(/^\/+/, '')}`;
  const ctaLabel = cfg.ctaLabel || '🚀 Play 1 Free Trial Round →';
  const artCards = isEv
    ? [
        ['/assets/nye-1.jpg', 'Disco Ball Astronaut DJ artwork', '🪩 Disco Ball Astronaut DJ'],
        ['/assets/val-1.jpg', 'Cupid Cat Cafe Barista artwork', '🐱 Cupid Cat Barista'],
        ['/assets/sum-1.jpg', 'Surfing Golden Taco Wave artwork', '🏄 Surfing Taco Retriever'],
      ]
    : [
        ['/assets/holiday-3.jpg', 'Cyberpunk Hover-Santa holiday artwork', '🎅 Cyberpunk Hover-Santa'],
        ['/assets/holiday-5.jpg', 'Claymation Penguin Tree Chaos holiday artwork', '🐧 Claymation Penguin Chaos'],
        ['/assets/holiday-1.jpg', 'Gingerbread Ski Resort holiday artwork', '🎿 Gingerbread Ski Resort'],
      ];
  const ldJson = JSON.stringify({
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebApplication',
        name: 'PromptClone',
        url: `${baseUrl}/`,
        image: ogImg,
        applicationCategory: 'GameApplication',
        operatingSystem: 'Any (Web Browser)',
        offers: { '@type': 'AggregateOffer', lowPrice: '12.99', highPrice: '149', priceCurrency: 'USD', offerCount: '3' },
      },
      {
        '@type': 'FAQPage',
        mainEntity: cfg.faqs.map(([q, a]) => ({
          '@type': 'Question',
          name: q,
          acceptedAnswer: { '@type': 'Answer', text: a },
        })),
      },
    ],
  });

  const otherLinks = Object.values(PAGES)
    .filter(p => p.slug !== cfg.slug)
    .map(p => `<a href="${p.slug}" style="color:${themeDark};font-weight:700;text-decoration:none;">${escapeHtml(p.title.split(' - ')[0])} →</a>`)
    .join(' &nbsp;·&nbsp; ');

  return { contentType: 'text/html; charset=utf-8', body: `<!DOCTYPE html>
<html lang="en">
<head>
  <script async src="https://www.googletagmanager.com/gtm.js?id=GTM-KGPC59JN"></script>
  <script>
    window.dataLayer = window.dataLayer || [];
    function gtag(){dataLayer.push(arguments);}
    gtag('js', new Date());
    (function(){try{var s=(location.pathname||'/').replace(/^\\/+|\\/+$/g,'')||'home';if(!sessionStorage.getItem('pc_entry_slug'))sessionStorage.setItem('pc_entry_slug',s);if(!sessionStorage.getItem('pc_ev_landing')){sessionStorage.setItem('pc_ev_landing','1');var b=JSON.stringify({slug:sessionStorage.getItem('pc_entry_slug')||s,event:'landing'});if(navigator.sendBeacon)navigator.sendBeacon('/api/funnel/event',new Blob([b],{type:'application/json'}));}}catch(_){}})();
  </script>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(cfg.title)}</title>
  <meta name="description" content="${escapeHtml(cfg.description)}" />
  <meta name="robots" content="index, follow, max-image-preview:large" />
  <link rel="canonical" href="${pageUrl}" />
  <meta property="og:site_name" content="PromptClone" />
  <meta property="og:url" content="${pageUrl}" />
  <meta property="og:title" content="${escapeHtml(cfg.title)}" />
  <meta property="og:description" content="${escapeHtml(cfg.description)}" />
  <meta property="og:type" content="website" />
  <meta property="og:image" content="${ogImg}" />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${escapeHtml(cfg.title)}" />
  <meta name="twitter:description" content="${escapeHtml(cfg.description)}" />
  <meta name="twitter:image" content="${ogImg}" />
  <meta name="theme-color" content="${themeDark}" />
  <link rel="icon" type="image/svg+xml" href="/assets/favicon.svg?v=pc3" />
  <link rel="icon" type="image/png" sizes="32x32" href="/assets/favicon-32.png?v=pc3" />
  <script type="application/ld+json">${ldJson}</script>
  <style>
    * { box-sizing: border-box; }
    body { margin: 0; font-family: system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif; background: #F5F7FB; color: #141C2E; line-height: 1.55; }
    .topbar { background: ${themeDeep}; color: #fff; padding: 12px 18px; display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #C9A227; }
    .topbar a { color: #F7DE8A; text-decoration: none; font-weight: 800; font-size: 1.05rem; }
    .wrap { max-width: 960px; margin: 0 auto; padding: 24px 16px 48px; }
    .hero { background: linear-gradient(135deg, ${themeDeep} 0%, ${themeDark} 58%, ${themeMid} 100%); color: #fff; border-radius: 20px; padding: 28px 24px; border: 2px solid #C9A227; display: grid; grid-template-columns: 1.15fr 0.85fr; gap: 20px; align-items: center; }
    @media (max-width: 760px) { .hero { grid-template-columns: 1fr; } }
    .badge { display: inline-block; background: ${themeAccent}; color: #fff; font-size: 0.75rem; font-weight: 800; padding: 4px 11px; border-radius: 999px; letter-spacing: 0.03em; }
    h1 { margin: 10px 0 10px; font-size: clamp(1.6rem, 3.2vw, 2.25rem); line-height: 1.15; color: #fff; }
    .lead { color: rgba(255,255,255,0.88); font-size: 1rem; margin: 0 0 18px; }
    .hero img { width: 100%; border-radius: 14px; border: 2px solid rgba(247,222,138,0.7); display: block; aspect-ratio: 16/9; object-fit: cover; }
    .ctas { display: flex; flex-wrap: wrap; gap: 10px; }
    .btn { display: inline-block; padding: 12px 20px; border-radius: 12px; font-weight: 800; text-decoration: none; font-size: 0.96rem; }
    .btn-red { background: ${themeAccent}; color: #fff; box-shadow: 0 6px 18px rgba(0,0,0,0.28); }
    .btn-ghost { background: rgba(255,255,255,0.14); color: #fff; border: 1.5px solid rgba(255,255,255,0.35); }
    .grid-3 { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 14px; margin-top: 22px; }
    @media (max-width: 720px) { .grid-3 { grid-template-columns: 1fr; } }
    .card { background: #fff; border: 1.5px solid #D9E2EC; border-radius: 16px; padding: 18px; }
    .card h2, .card h3 { margin: 0 0 6px; color: ${themeDark}; }
    .art-card img { width: 100%; aspect-ratio: 4/3; object-fit: cover; border-radius: 10px; display: block; margin-bottom: 8px; }
    .section { margin-top: 26px; }
    .price-row { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; margin-top: 12px; }
    @media (max-width: 720px) { .price-row { grid-template-columns: 1fr; } }
    .price-card { background: #fff; border: 1.5px solid #D9E2EC; border-radius: 14px; padding: 16px; }
    .price-card.pop { border: 2px solid #C9A227; background: #FFFDF5; }
    .price { font-size: 1.65rem; font-weight: 900; color: ${themeDark}; margin: 4px 0; }
    .faq details { border-top: 1px solid #E1E8F0; padding: 10px 0; }
    .faq summary { cursor: pointer; font-weight: 800; color: ${themeDark}; }
    footer { margin-top: 32px; padding-top: 16px; border-top: 1px solid #D9E2EC; font-size: 0.88rem; color: #475569; display: flex; flex-wrap: wrap; justify-content: space-between; gap: 10px; }
  </style>
</head>
<body>
  <nav class="topbar">
    <a href="/">${brandMark}</a>
    <a href="${ctaHref}" style="background:${themeAccent};color:#fff;padding:7px 14px;border-radius:10px;font-size:0.86rem;">🚀 Play Free Trial →</a>
  </nav>
  <main class="wrap">
    <section class="hero">
      <div>
        <span class="badge">${escapeHtml(cfg.badge)}</span>
        <h1>${escapeHtml(cfg.h1)}</h1>
        <p class="lead">${escapeHtml(cfg.lead)}</p>
        <div class="ctas">
          <a class="btn btn-red" href="${ctaHref}">${escapeHtml(ctaLabel)}</a>
          <a class="btn btn-ghost" href="/?open_pass=1&from=${encodeURIComponent(cfg.slug.replace(/^\/+/, ''))}">🎟️ View Party Passes ($12.99+)</a>
        </div>
      </div>
      <div>
        <img src="${heroImgSrc}" alt="${escapeHtml(heroImgAlt)}" />
      </div>
    </section>

    <section class="grid-3">
      ${cfg.bullets.map(([t, d]) => `<div class="card"><h3>${escapeHtml(t)}</h3><p style="margin:0;color:#3E5448;font-size:0.93rem;">${escapeHtml(d)}</p></div>`).join('')}
    </section>

    <section class="section">
      <h2 style="color:${themeDark};margin:0 0 8px;">${isEv ? '✨ Inside the 56-Artwork Studio Pack' : '🎁 Inside the Holiday Studio Artwork Pack'}</h2>
      <p style="margin:0 0 12px;color:#475569;">Every round shows one studio target picture. Guests get 60 seconds on their phone to describe it—then AI generates every player's image and scores the closest match!</p>
      <div class="grid-3">
        ${artCards.map(([src, alt, label]) => `<div class="card art-card"><img src="${src}" alt="${escapeHtml(alt)}" loading="lazy" /><strong>${escapeHtml(label)}</strong></div>`).join('')}
      </div>
    </section>

    <section class="section">
      <h2 style="color:${themeDark};margin:0 0 6px;">🎟️ Simple One-Time Party Passes (No Subscriptions)</h2>
      <p style="margin:0;color:#475569;">Start with <strong>1 free trial round</strong> first. Only the host needs a pass—all guests join free. All Party Pass sales are final.</p>
      <div class="price-row">
        <div class="price-card">
          <strong>🎉 48-Hour Party Pass</strong>
          <div class="price">$12.99</div>
          <p style="margin:0;font-size:0.9rem;color:#475569;">80 live AI images · Ideal for 1–2 parties (up to 20 guests) · Active 48 hours.</p>
        </div>
        <div class="price-card pop">
          <strong>⭐ Season Party Pass (Best Value)</strong>
          <div class="price">$29.99</div>
          <p style="margin:0;font-size:0.9rem;color:#475569;">250 live AI images · All 12 seasonal themes &amp; 56 artworks · Active 90 days.</p>
        </div>
        <div class="price-card">
          <strong>🏢 Corporate Event Pass</strong>
          <div class="price">$149</div>
          <p style="margin:0;font-size:0.9rem;color:#475569;">800 live AI images · Office parties &amp; client mixers up to 40 guests · Stripe receipt included.</p>
        </div>
      </div>
    </section>

    <section class="section card faq">
      <h2 style="margin:0 0 8px;">❓ Frequently Asked Questions</h2>
      ${cfg.faqs.map(([q, a]) => `<details open><summary>${escapeHtml(q)}</summary><p style="margin:6px 0 2px;color:#475569;">${escapeHtml(a)}</p></details>`).join('')}
    </section>

    <footer>
      <span>${brandMark} · <a href="${ctaHref}" style="color:${themeDark};font-weight:700;text-decoration:none;">Start Playing Free →</a></span>
      <span>More guides: ${otherLinks}</span>
    </footer>
  </main>
</body>
</html>` };
}

