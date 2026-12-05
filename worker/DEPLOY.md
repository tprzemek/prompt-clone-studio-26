# PromptClone (`promptclone.party`) — Deployment & Commercial Launch Guide

PromptClone supports **two seamless hosting modes** from the exact same codebase:
1. **Tomorrow's Client Party (Zero-Risk Instant Mode — Live Right Now):** GitHub Pages + WSS MQTT + your own Gemini Nano Banana key in Host Settings.
2. **Public Commercial Launch (10-Minute Upgrade):** Cloudflare Workers + Durable Objects + R2 + Stripe Checkout (`worker/`), where hosts pay $7.99–$49 and need **zero API keys**.

---

## Step 1: Buy `promptclone.party` (2 minutes)

**Recommended Registrar:** **Cloudflare Registrar** (wholesale at-cost pricing, $0 renewal markup, instant DNS for both GitHub Pages and Cloudflare Workers).  
*Alternative:* **Porkbun** (also low wholesale pricing + clean DNS).

1. Go to **dash.cloudflare.com → Domain Registration → Register Domains**.
2. Search **`promptclone.party`** (verified available) and purchase it.

---

## Step 2A: Connect `promptclone.party` to Tomorrow's Live Party (2 minutes, Zero Risk)

Want guests tomorrow night to see `https://promptclone.party` in the QR code right away without changing any backend?

1. In Cloudflare DNS for `promptclone.party`, add:
   - `CNAME` record: `@` → `tprzemek.github.io` (DNS only / grey cloud first while GitHub issues SSL)
   - `CNAME` record: `www` → `tprzemek.github.io`
2. On GitHub (`tprzemek/prompt-clone-studio-26` → **Settings → Pages → Custom domain**):
   - Enter `promptclone.party`, click **Save**, and check **Enforce HTTPS** (takes ~2 minutes).
3. Done! Open `https://promptclone.party`, click `⚙️` to paste your Gemini Nano Banana key, and you're ready for tomorrow's party.

---

## Step 2B: Deploy the Production Cloudflare Workers + Stripe Backend (10 minutes, After Tomorrow's Party)

When you're ready to open **PromptClone** to the public with **$7.99 Party Passes** and **zero API-key setup for hosts**:

```bash
cd worker
npm install
npx wrangler login

# 1. Create KV namespace for Party Passes & guest waitlist leads
npx wrangler kv namespace create STORE
# -> Copy the returned `id` into worker/wrangler.toml

# 2. Create R2 bucket for custom photos & fast CDN art delivery
npx wrangler r2 bucket create promptclone-media

# 3. Add your secrets (encrypted in Cloudflare, never exposed to browsers!)
npx wrangler secret put GEMINI_API_KEY
npx wrangler secret put STRIPE_SECRET_KEY
npx wrangler secret put STRIPE_WEBHOOK_SECRET

# 4. Uncomment `routes` in worker/wrangler.toml for promptclone.party, then deploy!
npx wrangler deploy
```

### Stripe Webhook Setup
1. In **Stripe Dashboard → Developers → Webhooks → Add endpoint**:
   - Endpoint URL: `https://promptclone.party/api/stripe-webhook`
   - Events to listen to: `checkout.session.completed`
2. Copy the signing secret (`whsec_...`) and save it with `npx wrangler secret put STRIPE_WEBHOOK_SECRET`.

### How Auto-Detection Works
`src/sync.js` automatically probes `GET /api/info` on boot:
- On **Cloudflare Workers**, `/api/info` returns `{ mode: "worker", managedAI: true, stripeEnabled: true }` → switches to Durable Object WebSockets (`/api/room/:code/ws`) + server-side Nano Banana & Vision judging (`/api/ai/generate`, `/api/ai/grade`) automatically.
- On **GitHub Pages**, `/api/info` returns 404 → stays on battle-tested WSS MQTT + Host Key mode with zero code changes!
