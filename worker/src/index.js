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
  const paymentIntent = typeof session.payment_intent === 'string'
    ? session.payment_intent
    : (session.payment_intent?.id || '');
  const record = {
    tier: tierKey,
    creditsRemaining: tier.credits,
    creditsTotal: tier.credits,
    expiresAt: Date.now() + tier.ttlSeconds * 1000,
    email: String(session?.customer_details?.email || '').toLowerCase(),
    sessionId: session.id,
    paymentIntent,
    revoked: false,
    createdAt: Date.now(),
  };
  if (env.STORE) {
    await env.STORE.put(`pass:${passToken}`, JSON.stringify(record), { expirationTtl: tier.ttlSeconds });
    await env.STORE.put(`session:${session.id}`, passToken, { expirationTtl: tier.ttlSeconds });
    if (paymentIntent) {
      await env.STORE.put(`pi:${paymentIntent}`, passToken, { expirationTtl: tier.ttlSeconds });
    }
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
  const globalLimit = Number(env.FREE_GLOBAL_DAILY_LIMIT || 500);
  if (!env.STORE) {
    return { used: 0, limit, remaining: limit, trialUsed: false, globalExhausted: false, key: null, globalKey: null, record: null };
  }
  const ip = request.headers.get('CF-Connecting-IP') || 'anon';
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
  return { used: rec.used, limit, remaining, trialUsed, globalUsed, globalLimit, globalExhausted, key, globalKey, record: rec };
}

async function checkAndConsumeCredit(env, request, passToken, roundId = '') {
  // 0. Host VIP Token (unlimited managed AI for the site owner's own parties!)
  if (await isValidVipToken(env, passToken)) {
    return { ok: true, tier: 'vip', remaining: 999 };
  }

  // 1. Paid Party Pass in KV (NEVER throttled by free-trial caps!)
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
      if ((rec.creditsRemaining || 0) <= 0) {
        return { ok: false, status: 402, error: 'All Party Pass credits used! Upgrade or add another pass to continue.' };
      }
      rec.creditsRemaining -= 1;
      const ttl = Math.max(60, Math.floor(((rec.expiresAt || Date.now() + 86400000) - Date.now()) / 1000));
      await env.STORE.put(`pass:${passToken}`, JSON.stringify(rec), { expirationTtl: ttl });
      return { ok: true, tier: rec.tier, remaining: rec.creditsRemaining };
    }
  }

  // 2. Free Trial: strictly 1 trial round (up to 4 AI images) per IP per 30 days + global daily ceiling
  const free = await getFreeUsage(env, request);
  if (!env.STORE) return { ok: true, tier: 'dev', remaining: 99 };
  if (free.globalExhausted) {
    return {
      ok: false,
      status: 402,
      trialUsed: true,
      error: 'Free trial slots are full for today! Unlock a Party Night Pass ($12.99) for instant access.',
    };
  }
  const cleanRound = String(roundId || '').trim().slice(0, 48);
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
  const vipParam = url.searchParams.get('vip') || '';
  if (vipParam && safeEqual(vipParam, env.VIP_HOST_CODE)) return true;
  const passHeader = request.headers.get('X-Pass-Token') || url.searchParams.get('passToken') || '';
  if (passHeader && (await isValidVipToken(env, passHeader))) return true;
  return false;
}

async function notifySupportEscalation(env, ticket) {
  const hook = env.SUPPORT_WEBHOOK_URL;
  if (!hook) return;
  try {
    const title = `🚨 PromptClone Support Escalation [${ticket.id}] (${ticket.priority}/${ticket.category})`;
    const bodyText = [
      title,
      `Summary: ${ticket.aiSummary || '(none)'}`,
      ticket.escalationReason ? `Reason: ${ticket.escalationReason}` : '',
      ticket.contact ? `Contact: ${ticket.contact}` : 'Contact: (not provided yet)',
      `Pass: ${ticket.context?.tier || 'free'} (${ticket.context?.creditsRemaining ?? '?'} cr) · Room: ${ticket.context?.roomCode || '-'}`,
      `Customer said: "${((ticket.messages || []).filter(m => m.role === 'user').slice(-1)[0]?.text || '').slice(0, 260)}"`,
    ].filter(Boolean).join('\n');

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
        freeLimit: Number(env.FREE_DAILY_LIMIT || 4),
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

      const gate = await checkAndConsumeCredit(env, request, body.passToken, body.roundId);
      if (!gate.ok) return json({ error: gate.error, trialUsed: !!gate.trialUsed }, gate.status);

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

    // 8b. Mark the 1 free trial round complete for this IP (so Round 2 immediately prompts for a Pass)
    if (pathname === '/api/trial/complete' && request.method === 'POST') {
      const body = await request.json().catch(() => ({}));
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

    // 10b. AI-Triaged Support Desk (KV-backed DB — AI resolves routine questions, only escalates exceptions to owner)
    if (pathname === '/api/support/ask' && request.method === 'POST') {
      const body = await request.json().catch(() => ({}));
      const message = String(body.message || '').trim().slice(0, 1000);
      if (!message) return json({ error: 'Please enter a question or issue.' }, 400);

      // Soft per-IP rate limit (25 support messages/day) so bots cannot abuse Gemini
      if (env.STORE) {
        const ip = request.headers.get('CF-Connecting-IP') || 'anon';
        const day = pacificDayKey();
        const rlKey = `sup_rl:${day}:${ip}`;
        const used = Number((await env.STORE.get(rlKey)) || 0);
        if (used >= 25) {
          return json({ error: 'Daily support chat limit reached from this network. Please try again tomorrow.' }, 429);
        }
        await env.STORE.put(rlKey, String(used + 1), { expirationTtl: 86400 });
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
              active: Date.now() < rec.expiresAt && rec.creditsRemaining > 0,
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
      if (newlyEscalated && env.SUPPORT_WEBHOOK_URL) {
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
      const body = await request.json().catch(() => ({}));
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
      if (env.SUPPORT_WEBHOOK_URL) {
        const p = notifySupportEscalation(env, ticket);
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

    // 11. Static Frontend Assets (index.html + assets/*)
    if (env.ASSETS) {
      return env.ASSETS.fetch(request);
    }
    return new Response('PromptClone API running', { status: 200 });
  },
};
