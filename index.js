require('dotenv').config();
const express = require("express");
const {
  verifyKeyMiddleware,
  InteractionType,
  InteractionResponseType,
} = require("discord-interactions");
const fetch = require("node-fetch");

const app = express();

const DISCORD_PUBLIC_KEY = process.env.DISCORD_PUBLIC_KEY;
const DISCORD_TOKEN = process.env.DISCORD_TOKEN;
const DISCORD_APP_ID = process.env.DISCORD_APP_ID;
const N8N_WEBHOOK_URL = process.env.N8N_WEBHOOK_URL;
const PORT = process.env.PORT || 3000;

if (
  !DISCORD_PUBLIC_KEY ||
  !DISCORD_TOKEN ||
  !DISCORD_APP_ID ||
  !N8N_WEBHOOK_URL
) {
  console.error(
    "Missing required environment variables. Check DISCORD_PUBLIC_KEY, DISCORD_TOKEN, DISCORD_APP_ID, N8N_WEBHOOK_URL",
  );
  process.exit(1);
}

// Discord requires raw body for signature verification
app.post(
  "/interactions",
  verifyKeyMiddleware(DISCORD_PUBLIC_KEY),
  async (req, res) => {
    const interaction = req.body;

    // 1. Discord PING challenge (required for Interactions Endpoint URL setup)
    if (interaction.type === InteractionType.PING) {
      return res.json({ type: InteractionResponseType.PONG });
    }

    // 2. Slash command received
    if (interaction.type === InteractionType.APPLICATION_COMMAND) {
      const commandName = interaction.data.name;

      if (commandName === "ask") {
        const userQuestion = interaction.data.options?.[0]?.value || "";

        // Immediately defer the response (shows "Bot is thinking..." in Discord)
        // Must respond within 3 seconds or Discord times out
        res.json({
          type: InteractionResponseType.DEFERRED_CHANNEL_MESSAGE_WITH_SOURCE,
        });

        // Forward to n8n in background (after responding to Discord)
        fetch(N8N_WEBHOOK_URL, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            interactionToken: interaction.token,
            applicationId: DISCORD_APP_ID,
            question: userQuestion,
            userId: interaction.member?.user?.id || interaction.user?.id,
            username:
              interaction.member?.user?.username || interaction.user?.username,
            channelId: interaction.channel_id,
            guildId: interaction.guild_id,
          }),
        })
          .then((r) => {
            if (!r.ok) console.error(`n8n webhook error: ${r.status}`);
            else
              console.log(
                `✅ Forwarded /ask to n8n for user ${interaction.member?.user?.username}`,
              );
          })
          .catch((err) => {
            console.error("Failed to forward to n8n:", err.message);

            // Send fallback directly if n8n is unreachable
            fetch(
              `https://discord.com/api/v10/webhooks/${DISCORD_APP_ID}/${interaction.token}`,
              {
                method: "POST",
                headers: {
                  "Content-Type": "application/json",
                  Authorization: `Bot ${DISCORD_TOKEN}`,
                },
                body: JSON.stringify({
                  content:
                    "Sorry, something went wrong. Please try again later.",
                }),
              },
            ).catch(console.error);
          });

        return;
      }
    }

    // Unknown command fallback
    return res.json({
      type: InteractionResponseType.CHANNEL_MESSAGE_WITH_SOURCE,
      data: { content: "Unknown command." },
    });
  },
);

app.get("/health", (_, res) => res.send("OK"));

app.listen(PORT, () => {
  console.log(`✅ Middleware running on port ${PORT}`);
});
