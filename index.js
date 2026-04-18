const { Client, GatewayIntentBits } = require("discord.js");
const fetch = require("node-fetch");

const DISCORD_TOKEN = process.env.DISCORD_TOKEN;
const N8N_WEBHOOK_URL = process.env.N8N_WEBHOOK_URL;
const ALLOWED_CHANNEL_ID =
  process.env.ALLOWED_CHANNEL_ID || "1494033017734304015";

if (!DISCORD_TOKEN || !N8N_WEBHOOK_URL) {
  console.error(
    "Missing DISCORD_TOKEN or N8N_WEBHOOK_URL in environment variables.",
  );
  process.exit(1);
}

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
  ],
});

client.once("ready", () => {
  console.log(`✅ Bot ready as ${client.user.tag}`);
});

client.on("messageCreate", async (message) => {
  // Ignore bots
  if (message.author.bot) return;

  // Only respond in the allowed channel
  if (message.channelId !== ALLOWED_CHANNEL_ID) return;

  // Ignore empty or mention-only messages
  const content = message.content?.trim();
  if (!content || /^<@!?\d+>$/.test(content)) return;

  try {
    const response = await fetch(N8N_WEBHOOK_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        messageId: message.id,
        content: content,
        authorId: message.author.id,
        authorUsername: message.author.username,
        channelId: message.channelId,
        guildId: message.guildId,
      }),
    });

    if (!response.ok) {
      console.error(
        `n8n webhook error: ${response.status} ${response.statusText}`,
      );
    } else {
      console.log(`✅ Forwarded message ${message.id} to n8n`);
    }
  } catch (err) {
    console.error("Failed to forward message to n8n:", err.message);
  }
});

client.login(DISCORD_TOKEN);
