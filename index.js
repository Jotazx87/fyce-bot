require('dotenv').config();
const {
  Client,
  GatewayIntentBits,
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
  PermissionsBitField,
  ActivityType,
} = require('discord.js');

const PREFIX = 'f!';

// ====== PREENCHA OS IDs ======
const CONFIG = {
  CANAL_BEM_VINDO: '1585091930268766420',
  CANAL_SAIDA: '1585092134241832990',
  CANAL_REGRAS: '1585092219402981526',
  CANAL_VERIFICACAO: '1585094396431441981',
  CANAL_LOGS: '1585093518735441941', // Onde caem as WLs e os pedidos de estoque

  CARGO_MEMBRO: '1585091227827708025',
  CARGO_NAO_VERIFICADO: '1585093979064635492',
};
// ==============================

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
  ],
});

client.once('clientReady', () => {
  console.log(`✅ Bot online como ${client.user.tag}`);

  client.user.setPresence({
    status: 'online',
    activities: [
      {
        name: 'FYCE | Recrutamento ON!',
        type: ActivityType.Playing,
      },
    ],
  });
});

// 1. BEM-VINDO
client.on('guildMemberAdd', async (member) => {
  if (CONFIG.CARGO_NAO_VERIFICADO && CONFIG.CARGO_NAO_VERIFICADO !== 'ID_CARGO_NAO_VERIFICADO') {
    await member.roles.add(CONFIG.CARGO_NAO_VERIFICADO).catch(() => {});
  }

  const canal = member.guild.channels.cache.get(CONFIG.CANAL_BEM_VINDO);
  if (!canal) return;

  const embed = new EmbedBuilder()
    .setColor('#2ecc71')
    .setTitle('👋 Bem-vindo(a)!')
    .setDescription(
      `${member} entrou no servidor.\nFaça sua WL em <#${CONFIG.CANAL_VERIFICACAO}> e leia <#${CONFIG.CANAL_REGRAS}>.`
    )
    .setThumbnail(member.user.displayAvatarURL({ dynamic: true }))
    .setFooter({ text: `Membros: ${member.guild.memberCount}` })
    .setTimestamp();

  canal.send({ embeds: [embed] });
});

// 2. SAÍDA
client.on('guildMemberRemove', (member) => {
  const canal = member.guild.channels.cache.get(CONFIG.CANAL_SAIDA);
  if (!canal) return;

  const embed = new EmbedBuilder()
    .setColor('#e74c3c')
    .setTitle('🛫 Membro saiu')
    .setDescription(`**${member.user.tag}** (\`${member.id}\`) saiu do servidor.`)
    .setThumbnail(member.user.displayAvatarURL({ dynamic: true }))
    .setFooter({ text: `Membros: ${member.guild.memberCount}` })
    .setTimestamp();

  canal.send({ embeds: [embed] });
});

// 3. COMANDOS
client.on('messageCreate', async (message) => {
  if (message.author.bot || !message.guild) return;
  if (!message.content.startsWith(PREFIX)) return;

  const args = message.content.slice(PREFIX.length).trim().split(/\s+/);
  const cmd = args.shift()?.toLowerCase();

  // f!painelwl -> manda o botão de WL no canal de verificação
  if (cmd === 'painelwl') {
    if (!message.member.permissions.has(PermissionsBitField.Flags.Administrator)) {
      return message.reply('❌ Apenas administradores podem usar isso.');
    }

    const canalAlvo =
      message.guild.channels.cache.get(CONFIG.CANAL_VERIFICACAO) || message.channel;

    const embed = new EmbedBuilder()
      .setColor('#5865F2')
      .setTitle('✅ Verificação / WL')
      .setDescription(
        'Clique no botão abaixo para preencher sua WL.\nAo enviar, seu cargo e nick são atualizados na hora.'
      );

    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setCustomId('abrir_modal_wl')
        .setLabel('Fazer WL')
        .setEmoji('✅')
        .setStyle(ButtonStyle.Success)
    );

    await message.delete().catch(() => {});
    await canalAlvo.send({ embeds: [embed], components: [row] });
  }

  // f!painelestoque -> posta o painel de Pedidos & Registro de Estoque no canal atual
  if (cmd === 'painelestoque') {
    if (!message.member.permissions.has(PermissionsBitField.Flags.Administrator)) {
      return message.reply('❌ Apenas administradores podem usar isso.');
    }

    const embed = new EmbedBuilder()
      .setColor('#e67e22')
      .setTitle('📦 PEDIDOS & REGISTRO DE ESTOQUE — FYCE')
      .setDescription(
        'Precisou de item que está em falta ou retirou material/item para entregar encomenda? Clique no botão abaixo e preencha o formulário:\n\n' +
          '• **Tipo:** (Pedido de reposição / Retirada para entrega)\n' +
          '• **Item / Material**\n' +
          '• **Quantidade**\n' +
          '• **Destino / Para quem:** (Ex.: família X, uso da base)\n' +
          '• **Urgência:** (Baixa / Média / Alta)\n\n' +
          '**Lembrando:** após concluir uma entrega, repasse o dinheiro diretamente para um dos gerentes depositar no tablet.\n\n' +
          'QUANDO FOREM USAR ITENS PARA AÇÃO, NÃO PRECISA FICAR REGISTRANDO, SÓ FIQUEM ATENTOS PARA SOLICITAR EM CASO DE BAIXO ESTOQUE!'
      );

    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setCustomId('abrir_modal_estoque')
        .setLabel('Registrar Pedido / Estoque')
        .setEmoji('📦')
        .setStyle(ButtonStyle.Primary)
    );

    await message.delete().catch(() => {});
    await message.channel.send({ embeds: [embed], components: [row] });
  }

  // f!regras
  if (cmd === 'regras') {
    if (!message.member.permissions.has(PermissionsBitField.Flags.Administrator)) {
      return message.reply('❌ Apenas administradores podem usar isso.');
    }

    const canalRegras =
      message.guild.channels.cache.get(CONFIG.CANAL_REGRAS) || message.channel;

    const embed = new EmbedBuilder()
      .setColor('#3498db')
      .setTitle('📖 Regras da Fac')
      .setDescription(
        '1. Respeito no chat e na call.\n' +
          '2. Proibido vazar infos de locs ou ações.\n' +
          '3. Mantenha o nick atualizado (`Nome | ID`).'
      )
      .setTimestamp();

    await message.delete().catch(() => {});
    await canalRegras.send({ embeds: [embed] });
  }

  // f!enviar #canal [link_imagem_opcional] mensagem
  if (cmd === 'enviar') {
    const podeEnviar =
      message.member.permissions.has(PermissionsBitField.Flags.ManageMessages) ||
      message.member.permissions.has(PermissionsBitField.Flags.Administrator);

    if (!podeEnviar) {
      return message.reply('❌ Sem permissão para enviar comunicados.');
    }

    const canalMention = args.shift();
    const canalId = canalMention?.replace(/[<#>]/g, '');
    const canalDestino = message.guild.channels.cache.get(canalId);

    if (!canalDestino || !canalDestino.isTextBased()) {
      return message.reply('⚠️ Uso: `f!enviar #canal [link_imagem_opcional] mensagem`');
    }

    const anexoImg = message.attachments.find((a) => a.contentType?.startsWith('image/'));
    let imagemUrl = anexoImg ? anexoImg.url : null;
    const urlRegex = /^https?:\/\/\S+\.(png|jpe?g|gif|webp)(\?\S*)?$/i;

    if (!imagemUrl && args[0] && urlRegex.test(args[0])) {
      imagemUrl = args.shift();
    }

    const texto = args.join(' ').trim();
    if (!texto && !imagemUrl) {
      return message.reply('⚠️ Escreva uma mensagem ou envie uma imagem.');
    }

    const embed = new EmbedBuilder()
      .setColor('#e67e22')
      .setAuthor({
        name: `Enviado por ${message.member.displayName}`,
        iconURL: message.author.displayAvatarURL({ dynamic: true }),
      })
      .setDescription(texto || '\u200B')
      .setTimestamp();

    if (imagemUrl) embed.setImage(imagemUrl);

    await canalDestino.send({ embeds: [embed] });
    await message.delete().catch(() => {});
  }
});

// 4. INTERAÇÕES (WL DIRETA + PEDIDOS DE ESTOQUE)
client.on('interactionCreate', async (interaction) => {
  // Abrir modal da WL
  if (interaction.isButton() && interaction.customId === 'abrir_modal_wl') {
    const modal = new ModalBuilder()
      .setCustomId('modal_wl_direta')
      .setTitle('WL / Verificação');

    const nomeInput = new TextInputBuilder()
      .setCustomId('wl_nome')
      .setLabel('Nome')
      .setPlaceholder('Ex: Maya Duarte')
      .setStyle(TextInputStyle.Short)
      .setRequired(true);

    const telefoneInput = new TextInputBuilder()
      .setCustomId('wl_telefone')
      .setLabel('Telefone')
      .setPlaceholder('Ex: (02) 000-999')
      .setStyle(TextInputStyle.Short)
      .setRequired(true);

    const idInput = new TextInputBuilder()
      .setCustomId('wl_id')
      .setLabel('id')
      .setPlaceholder('Ex: 01010')
      .setStyle(TextInputStyle.Short)
      .setRequired(true);

    modal.addComponents(
      new ActionRowBuilder().addComponents(nomeInput),
      new ActionRowBuilder().addComponents(telefoneInput),
      new ActionRowBuilder().addComponents(idInput)
    );

    return interaction.showModal(modal);
  }

  // Envio da WL -> troca cargo, muda nick e manda log
  if (interaction.isModalSubmit() && interaction.customId === 'modal_wl_direta') {
    const nome = interaction.fields.getTextInputValue('wl_nome').trim();
    const telefone = interaction.fields.getTextInputValue('wl_telefone').trim();
    const idJogo = interaction.fields.getTextInputValue('wl_id').trim();

    const member = interaction.member;
    let statusCargo = '⚠️ Cargo não alterado (verifique hierarquia/IDs)';

    if (member) {
      if (CONFIG.CARGO_NAO_VERIFICADO && CONFIG.CARGO_NAO_VERIFICADO !== 'ID_CARGO_NAO_VERIFICADO') {
        await member.roles.remove(CONFIG.CARGO_NAO_VERIFICADO).catch(() => {});
      }
      if (CONFIG.CARGO_MEMBRO && CONFIG.CARGO_MEMBRO !== 'ID_CARGO_MEMBRO') {
        await member.roles.add(CONFIG.CARGO_MEMBRO).catch(() => {});
      }
      const nickOk = await member
        .setNickname(`${nome} | ${idJogo}`.slice(0, 32))
        .then(() => true)
        .catch(() => false);
      statusCargo = nickOk
        ? '✅ Cargo e nick atualizados'
        : '⚠️ Cargo atualizado (nick bloqueado pelo Discord)';
    }

    const canalLogs = interaction.guild.channels.cache.get(CONFIG.CANAL_LOGS);
    if (canalLogs) {
      const embed = new EmbedBuilder()
        .setColor('#2ecc71')
        .setTitle('📋 Nova WL Registrada')
        .setThumbnail(interaction.user.displayAvatarURL({ dynamic: true }))
        .addFields(
          { name: 'Membro', value: `${interaction.user} (\`${interaction.user.id}\`)`, inline: false },
          { name: 'Nome', value: `\`${nome}\``, inline: true },
          { name: 'Telefone', value: `\`${telefone}\``, inline: true },
          { name: 'id', value: `\`${idJogo}\``, inline: true },
          { name: 'Status', value: statusCargo, inline: false }
        )
        .setTimestamp();

      await canalLogs.send({ embeds: [embed] });
    }

    return interaction.reply({
      content: '✅ WL registrada! Seu cargo e nick foram atualizados e o log foi enviado.',
      ephemeral: true,
    });
  }

  // Abrir modal de Pedidos & Registro de Estoque
  if (interaction.isButton() && interaction.customId === 'abrir_modal_estoque') {
    const modal = new ModalBuilder()
      .setCustomId('modal_estoque_envio')
      .setTitle('Pedidos & Registro de Estoque');

    const tipoInput = new TextInputBuilder()
      .setCustomId('est_tipo')
      .setLabel('Tipo')
      .setPlaceholder('Pedido de reposição / Retirada para entrega')
      .setStyle(TextInputStyle.Short)
      .setRequired(true);

    const itemInput = new TextInputBuilder()
      .setCustomId('est_item')
      .setLabel('Item / Material')
      .setPlaceholder('Ex: Munição, Coletes, etc.')
      .setStyle(TextInputStyle.Short)
      .setRequired(true);

    const qtdInput = new TextInputBuilder()
      .setCustomId('est_qtd')
      .setLabel('Quantidade')
      .setPlaceholder('Ex: 50')
      .setStyle(TextInputStyle.Short)
      .setRequired(true);

    const destinoInput = new TextInputBuilder()
      .setCustomId('est_destino')
      .setLabel('Destino / Para quem')
      .setPlaceholder('Ex.: família X, uso da base')
      .setStyle(TextInputStyle.Short)
      .setRequired(true);

    const urgenciaInput = new TextInputBuilder()
      .setCustomId('est_urgencia')
      .setLabel('Urgência')
      .setPlaceholder('Baixa / Média / Alta')
      .setStyle(TextInputStyle.Short)
      .setRequired(true);

    modal.addComponents(
      new ActionRowBuilder().addComponents(tipoInput),
      new ActionRowBuilder().addComponents(itemInput),
      new ActionRowBuilder().addComponents(qtdInput),
      new ActionRowBuilder().addComponents(destinoInput),
      new ActionRowBuilder().addComponents(urgenciaInput)
    );

    return interaction.showModal(modal);
  }

  // Envio do Pedido / Registro de Estoque -> manda pro canal de logs
  if (interaction.isModalSubmit() && interaction.customId === 'modal_estoque_envio') {
    const tipo = interaction.fields.getTextInputValue('est_tipo').trim();
    const item = interaction.fields.getTextInputValue('est_item').trim();
    const qtd = interaction.fields.getTextInputValue('est_qtd').trim();
    const destino = interaction.fields.getTextInputValue('est_destino').trim();
    const urgencia = interaction.fields.getTextInputValue('est_urgencia').trim();

    const canalLogs = interaction.guild.channels.cache.get(CONFIG.CANAL_LOGS);
    if (!canalLogs) {
      return interaction.reply({
        content: '❌ Canal de logs não configurado.',
        ephemeral: true,
      });
    }

    const embed = new EmbedBuilder()
      .setColor('#e67e22')
      .setTitle('📦 Novo Pedido / Registro de Estoque')
      .setThumbnail(interaction.user.displayAvatarURL({ dynamic: true }))
      .addFields(
        { name: 'Solicitante', value: `${interaction.user} (\`${interaction.user.id}\`)`, inline: false },
        { name: 'Tipo', value: tipo, inline: true },
        { name: 'Urgência', value: urgencia, inline: true },
        { name: 'Quantidade', value: `\`${qtd}\``, inline: true },
        { name: 'Item / Material', value: item, inline: false },
        { name: 'Destino / Para quem', value: destino, inline: false }
      )
      .setTimestamp();

    await canalLogs.send({ embeds: [embed] });

    return interaction.reply({
      content: `✅ Registro enviado para <#${CONFIG.CANAL_LOGS}>!`,
      ephemeral: true,
    });
  }
});

const http = require('http');
http.createServer((req, res) => {
  res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end('Bot online');
}).listen(process.env.PORT || 3000, () => {
  console.log('Servidor HTTP aberto na porta', process.env.PORT || 3000);
});

client.on('debug', (info) => console.log('[DEBUG]', info));
client.on('error', (err) => console.error('[CLIENT ERROR]', err));
client.on('warn', (info) => console.warn('[WARN]', info));

console.log('1. Arquivo carregou');
console.log('2. Tem TOKEN?', Boolean(process.env.TOKEN));

client.login(process.env.TOKEN)
  .then(() => console.log('3. Login enviado com sucesso'))
  .catch((err) => console.error('ERRO NO LOGIN:', err));

process.on('unhandledRejection', (err) => {
  console.error('Erro não tratado (Promise):', err);
});
process.on('uncaughtException', (err) => {
  console.error('Erro não tratado (Exception):', err);
});
