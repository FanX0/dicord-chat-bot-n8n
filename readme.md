# Discord Slash Command /ask → n8n → Gemini AI

## How it works

```
User types /ask [question]
  → Discord sends interaction to middleware
    → Middleware verifies signature & defers response ("Bot is thinking...")
      → Middleware POSTs to n8n webhook
        → Gemini AI answers
          → n8n sends followup to Discord via REST API
```

---

## Step 1 — Gather credentials from Discord Developer Portal

Go to https://discord.com/developers/applications → select your app:

| What you need        | Where to find it                     |
| -------------------- | ------------------------------------ |
| `DISCORD_APP_ID`     | General Information → Application ID |
| `DISCORD_PUBLIC_KEY` | General Information → Public Key     |
| `DISCORD_TOKEN`      | Bot → Token (Reset if needed)        |

---

## Step 2 — Deploy middleware to Railway

1. Push the `discord-slash/` folder to a GitHub repo
2. Go to https://railway.app → New Project → Deploy from GitHub
3. Add these **Environment Variables** in Railway:

| Variable             | Value                                    |
| -------------------- | ---------------------------------------- |
| `DISCORD_APP_ID`     | From Step 1                              |
| `DISCORD_PUBLIC_KEY` | From Step 1                              |
| `DISCORD_TOKEN`      | From Step 1                              |
| `N8N_WEBHOOK_URL`    | Your n8n Production Webhook URL (Step 3) |
| `PORT`               | `3000`                                   |

4. After deploy, copy your Railway app URL — looks like:
   `https://your-app.up.railway.app`

---

## Step 3 — Set up n8n workflow

1. Import `n8n_workflow_slash.json` into n8n
2. Open the **Webhook** node → copy the **Production URL**
   - Example: `https://your-n8n.com/webhook/discord-slash`
3. Paste this as `N8N_WEBHOOK_URL` in Railway
4. **Activate** the workflow (toggle in top-right)

---

## Step 4 — Set Interactions Endpoint URL in Discord

1. Go to Discord Developer Portal → your app → **General Information**
2. Set **Interactions Endpoint URL** to:
   ```
   https://your-app.up.railway.app/interactions
   ```
3. Click **Save** — Discord will send a PING to verify. Your middleware handles this automatically.

---

## Step 5 — Register the /ask command (run once)

In your local terminal with the discord-slash folder:

```bash
npm install
DISCORD_TOKEN=your_token DISCORD_APP_ID=your_app_id node register-command.js
```

You should see: `✅ Slash command /ask registered successfully!`

> ⚠️ Slash commands can take up to 1 hour to appear globally. For instant testing, register as a guild command by changing the URL in `register-command.js` to:
> `https://discord.com/api/v10/applications/${DISCORD_APP_ID}/guilds/776973888968982558/commands`

---

## Step 6 — Test it!

Go to your Discord server and type:

```
/ask what is artificial intelligence?
```

You should see:

1. ⏳ "Bot is thinking..." (deferred response)
2. ✅ Gemini's answer appears within a few seconds

---

## File Structure

```
discord-slash/
├── index.js              ← Express middleware (signature verification + defer)
├── register-command.js   ← Run once to register /ask with Discord
├── package.json
├── n8n_workflow_slash.json ← Import this into n8n
└── README.md
```
