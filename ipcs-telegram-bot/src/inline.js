'use strict';

/**
 * Inline-query results — pure functions, no network, no token needed.
 * This is what a user sees when they type @IPCSPharmaCareBot in any
 * chat: a card with an "Open IPCS PharmaCare" button that opens the
 * web app inside Telegram.
 *
 * NOTE: Telegram does NOT allow `web_app` buttons in inline-query
 * results (answerInlineQuery rejects them with 400 BUTTON_TYPE_INVALID).
 * So the card's button is a plain `url` button to the Mini App link
 * (t.me/<bot>/pharmacare), which opens the app the same way. `web_app`
 * buttons are only used in regular messages (e.g. /start).
 *
 * @param {string} query - the text typed after the bot name (ignored;
 *   the card is the same either way, so sharing is one tap)
 * @param {{ webAppUrl: string, botUsername: string }} config
 * @returns {Array} Telegram InlineQueryResult objects
 */
function buildInlineResults(query, config) {
  const { webAppUrl, botUsername } = config;
  const miniAppLink = `https://t.me/${botUsername}/pharmacare`;

  return [
    {
      type: 'article',
      id: 'open-ipcs',
      title: 'IPCS PharmaCare — Open App',
      description: 'Manage pharmacy stock, expiry and orders.',
      input_message_content: {
        message_text:
          'IPCS PharmaCare\n' +
          'Manage pharmacy stock, expiry and orders.\n\n' +
          'Tap the button below to open the app.',
      },
      reply_markup: {
        inline_keyboard: [
          [{ text: 'Open IPCS PharmaCare', url: miniAppLink }],
        ],
      },
    },
    {
      type: 'article',
      id: 'share-link',
      title: 'IPCS PharmaCare — App Link',
      description: 'Send the Mini App link to this chat.',
      input_message_content: {
        message_text:
          'IPCS PharmaCare — open the app here:\n' + miniAppLink,
      },
      reply_markup: {
        inline_keyboard: [
          [{ text: 'Open IPCS PharmaCare', url: miniAppLink }],
        ],
      },
    },
  ];
}

/**
 * Reply for /start in a private chat with the bot.
 */
function buildStartMessage(config) {
  const { webAppUrl, botUsername } = config;
  const miniAppLink = `https://t.me/${botUsername}/pharmacare`;
  return {
    text:
      'Welcome to IPCS PharmaCare.\n' +
      'Manage pharmacy stock, expiry and orders — right inside Telegram.\n\n' +
      `Mini App link: ${miniAppLink}`,
    reply_markup: {
      inline_keyboard: [
        [{ text: 'Open IPCS PharmaCare', web_app: { url: webAppUrl } }],
        [{ text: 'Share the app', switch_inline_query: '' }],
      ],
    },
  };
}

module.exports = { buildInlineResults, buildStartMessage };
