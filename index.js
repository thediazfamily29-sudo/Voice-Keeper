const {
  Client,
  GatewayIntentBits,
  Events,
  ChannelType
} = require("discord.js");

const {
  joinVoiceChannel,
  VoiceConnectionStatus,
  entersState
} = require("@discordjs/voice");

const client = new Client({
  intents: [GatewayIntentBits.Guilds]
});

const TOKEN = process.env.BOT_TOKEN;
const GUILD_ID = process.env.GUILD_ID;
const CHANNEL_ID = process.env.VOICE_CHANNEL_ID;

let reconnecting = false;

async function joinVC() {
  if (reconnecting) return;
  reconnecting = true;

  try {
    const guild = await client.guilds.fetch(GUILD_ID);
    const channel = await guild.channels.fetch(CHANNEL_ID);

    if (!channel || channel.type !== ChannelType.GuildVoice) {
      throw new Error("Voice channel not found. Check VOICE_CHANNEL_ID.");
    }

    const connection = joinVoiceChannel({
      channelId: channel.id,
      guildId: guild.id,
      adapterCreator: guild.voiceAdapterCreator,
      selfDeaf: true,
      selfMute: true
    });

    connection.on(VoiceConnectionStatus.Disconnected, async () => {
      try {
        await Promise.race([
          entersState(connection, VoiceConnectionStatus.Signalling, 10000),
          entersState(connection, VoiceConnectionStatus.Connecting, 10000),
          entersState(connection, VoiceConnectionStatus.Ready, 10000)
        ]);
      } catch {
        connection.destroy();
        setTimeout(() => {
          reconnecting = false;
          joinVC();
        }, 5000);
      }
    });

    connection.on("error", error => {
      console.error("Voice error:", error);
    });

    connection.on(VoiceConnectionStatus.Ready, () => {
      console.log("Connected to voice channel!");
    });

    connection.on(VoiceConnectionStatus.Destroyed, () => {
      reconnecting = false;
    });

    console.log(`Joining ${channel.name}`);

  } catch (error) {
    console.error("Join error:", error.message);
    reconnecting = false;
    setTimeout(joinVC, 15000);
  }
}

client.once(Events.ClientReady, async () => {
  console.log(`Logged in as ${client.user.tag}`);
  await joinVC();
});

client.login(TOKEN);
