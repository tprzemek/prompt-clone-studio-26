# PromptClone (`promptclone.party`) — 5-Minute Commercial Production Deploy Guide

Deploy the full commercial **Cloudflare Workers + Durable Objects + R2 + Stripe Checkout** version directly onto **`https://promptclone.party`** so every guest tonight sees the real, zero-API-key product (with a Free Demo Round, **\$12.99 / \$29.99 / \$149** Party Passes, and your private **VIP Host Code** for tonight's party!).

---

## Step 1: Clone & Install (1 minute)

On your Mac/PC terminal:
```bash
git clone https://github.com/tprzemek/prompt-clone-studio-26.git
cd prompt-clone-studio-26/worker
npm install
npx wrangler login
```

---

## Step 2: Create KV & R2 Storage (1 minute)

```bash
# 1. Create KV namespace for Party Passes, Free Demo counters & guest waitlist emails
npx wrangler kv namespace create STORE
```
Copy the printed `id` (e.g. `a1b2c3d4...`) and paste it into `worker/wrangler.toml` replacing `REPLACE_WITH_YOUR_KV_NAMESPACE_ID`.

```bash
# 2. Create R2 bucket for fast CDN delivery of custom photos & generated art
npx wrangler r2 bucket create promptclone-media
```

---

## Step 3: Set Your Encrypted Secrets (2 minutes)

```bash
# Required: Your Google Gemini Nano Banana API key (stays 100% server-side!)
npx wrangler secret put GEMINI_API_KEY

# Required for tonight's party: Pick any private password (e.g. "PartyHost2026!")
# Enter this in the 🎟️ Pass -> "Have a Host VIP Code?" box on your TV/laptop tonight for unlimited AI!
npx wrangler secret put VIP_HOST_CODE

# Optional now (or set tonight to accept live Apple Pay / Google Pay / Cards immediately!):
npx wrangler secret put STRIPE_SECRET_KEY
npx wrangler secret put STRIPE_WEBHOOK_SECRET
```
> **Note:** If you skip `STRIPE_SECRET_KEY` for tonight, everything STILL works 100% cleanly — Managed AI, Durable Object WebSockets, VIP Host Code, Free Demo Round, and Early-Access Waitlist email capture all run live, and Stripe Checkout turns on automatically the second you add `STRIPE_SECRET_KEY`!

---

## Step 4: Bind Custom Domain & Deploy Live to `promptclone.party` (1 minute)

1. In **`worker/wrangler.toml`**, uncomment the last 4 lines:
   ```toml
   routes = [
     { pattern = "promptclone.party", custom_domain = true },
     { pattern = "www.promptclone.party", custom_domain = true }
   ]
   ```
2. In **Cloudflare Dashboard → `promptclone.party` → DNS → Records**, delete the temporary GitHub Pages `@` and `www` CNAME records (Cloudflare `custom_domain = true` automatically creates the optimal Worker DNS records + SSL cert for you!).
3. Deploy:
   ```bash
   npm run deploy
   ```
   *(This automatically runs `node ../build.mjs` to bundle `worker/public/` and deploys your Worker + Durable Object + Assets live to **`https://promptclone.party`** in ~10 seconds!)*

---

## Step 5: Connect Stripe Webhook (1 minute, if using Stripe)

1. Go to **Stripe Dashboard → Developers → Webhooks → Add endpoint**:
   - **Endpoint URL:** `https://promptclone.party/api/stripe-webhook`
   - **Event:** `checkout.session.completed`
2. Copy the Signing Secret (`whsec_...`) and run:
   ```bash
   npx wrangler secret put STRIPE_WEBHOOK_SECRET
   ```

---

## Bonus: Export Guest Waitlist Emails Anytime
After tonight's party, open:
```
https://promptclone.party/api/waitlist/export?vip=YOUR_VIP_HOST_CODE
```
to see every guest email captured on `promptclone.party`!
