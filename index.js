
const {
  Client,
  GatewayIntentBits,
  SlashCommandBuilder,
  AttachmentBuilder,
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  Events
} = require('discord.js');

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers
  ]
});

const GUILD_ID = '1576798565626286152';
const REVIEW_CHANNEL_ID = '1576835830230556825';

const STAFF_ROLE = '꒰ა 🎅 ・𝐒𝐭𝐚𝐟𝐟・໒꒱'
const APPROVED_ROLE = '꒰ა 🎄 ・𝐀𝐩𝐩𝐫𝐨𝐯𝐞𝐝 𝐇𝐅・໒꒱';

const commands = [
  new SlashCommandBuilder()
    .setName('verify-floors')
    .setDescription('Submit your highest floor for verification.')
    .addIntegerOption(option =>
      option.setName('hf')
        .setDescription('Your highest floor')
        .setRequired(true)
        .setMinValue(1)
    )
    .addAttachmentOption(option =>
      option.setName('proof')
        .setDescription('Screenshot proof of your HF')
        .setRequired(true)
    )
    .toJSON()
];

client.once(Events.ClientReady, async readyClient => {
  console.log(`${readyClient.user.tag} is online!`);

  await readyClient.application.commands.set(
    commands,
    GUILD_ID
  );

  console.log('Slash commands registered!');
});

client.on(Events.InteractionCreate, async interaction => {
  if (interaction.isChatInputCommand()) {
    if (interaction.commandName !== 'verify-floors') return;

    await interaction.deferReply({ ephemeral: true });

    try {
      const hf = interaction.options.getInteger('hf');
      const proof = interaction.options.getAttachment('proof');

      if (!proof.contentType?.startsWith('image/')) {
        return interaction.editReply('Please upload an image as proof!');
      }

      const channel = await client.channels.fetch(REVIEW_CHANNEL_ID);

      const embed = new EmbedBuilder()
        .setTitle('🍓 New HF Verification')
        .setColor(0xF4A7C5)
        .setDescription(
          `**Member:** ${interaction.user}\n` +
          `**Highest Floor:** ${hf}`
        )
        .setImage(proof.url)
        .setFooter({ text: `User ID: ${interaction.user.id}` });

      const buttons = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setCustomId(`approve:${interaction.user.id}`)
          .setLabel('Approve')
          .setStyle(ButtonStyle.Success),

        new ButtonBuilder()
          .setCustomId(`deny:${interaction.user.id}`)
          .setLabel('Deny')
          .setStyle(ButtonStyle.Danger)
      );

      await channel.send({
        embeds: [embed],
        components: [buttons]
      });

      await interaction.editReply(
        '🍓 Your HF submission has been sent to staff for review!'
      );
    } catch (error) {
      console.error(error);
      await interaction.editReply('Something went wrong. Please contact staff.');
    }
  }

  if (interaction.isButton()) {
    const [action, userId] = interaction.customId.split(':');

    if (!['approve', 'deny'].includes(action)) return;

    try {
      const guild = interaction.guild;
      const staffMember = await guild.members.fetch(interaction.user.id);

      const staffRole = guild.roles.cache.find(
        role => role.name === STAFF_ROLE
      );

      if (!staffRole || !staffMember.roles.cache.has(staffRole.id)) {
        return interaction.reply({
          content: 'Only staff can review submissions!',
          ephemeral: true
        });
      }

      if (action === 'approve') {
        const approvedRole = guild.roles.cache.find(
          role => role.name === APPROVED_ROLE
        );

        if (!approvedRole) {
          return interaction.reply({
            content: 'Approved HF role was not found!',
            ephemeral: true
          });
        }

        const member = await guild.members.fetch(userId);
        await member.roles.add(approvedRole);

        await interaction.update({
          content: `🍓 Approved by ${interaction.user}!`,
          components: []
        });
      } else {
        await interaction.update({
          content: `Submission denied by ${interaction.user}.`,
          components: []
        });
      }
    } catch (error) {
      console.error(error);
      if (!interaction.replied && !interaction.deferred) {
        await interaction.reply({
          content: 'Something went wrong while reviewing this submission.',
          ephemeral: true
        });
      }
    }
  }
});

client.login(process.env.DISCORD_TOKEN);
