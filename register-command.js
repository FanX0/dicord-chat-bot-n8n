// Run this ONCE to register the /ask slash command with Discord
// Usage: node register-command.js

const fetch = require("node-fetch");

const DISCORD_TOKEN = process.env.DISCORD_TOKEN;
const DISCORD_APP_ID = process.env.DISCORD_APP_ID;

if (!DISCORD_TOKEN || !DISCORD_APP_ID) {
  console.error(
    "Set DISCORD_TOKEN and DISCORD_APP_ID environment variables first.",
  );
  process.exit(1);
}

const command = {
  name: "ask",
  description: "Ask the AI assistant a question",
  options: [
    {
      name: "question",
      description: "Your question for the AI",
      type: 3, // STRING
      required: true,
    },
  ],
};

async function registerCommand() {
  const url = `https://discord.com/api/v10/applications/${DISCORD_APP_ID}/commands`;

  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bot ${DISCORD_TOKEN}`,
    },
    body: JSON.stringify(command),
  });

  const data = await response.json();

  if (response.ok) {
    console.log("✅ Slash command /ask registered successfully!");
    console.log("Command ID:", data.id);
  } else {
    console.error(
      "❌ Failed to register command:",
      JSON.stringify(data, null, 2),
    );
  }
}

registerCommand();
