'use strict';

/**
 * Config — the bot token comes ONLY from the environment.
 * Nothing secret is hardcoded anywhere in this service.
 */

const DEFAULT_WEBAPP_URL = 'https://ipcs-com-lwmf.vercel.app';
const DEFAULT_BOT_USERNAME = 'IPCSPharmaCareBot';

function resolveConfig(env) {
  const token = (env.BOT_TOKEN || '').trim();

  if (!token) {
    throw new Error(
      'BOT_TOKEN is not set. The bot cannot start without it.\n' +
      'Set it as an environment variable:\n' +
      '  BOT_TOKEN=<token from BotFather> npm start\n' +
      'On Render: set BOT_TOKEN in the service Environment tab ' +
      '(never commit it to git).'
    );
  }

  if (!token.includes(':')) {
    throw new Error(
      'BOT_TOKEN looks invalid (Telegram bot tokens contain a colon, ' +
      'like 123456789:AAE...). Check the value copied from BotFather.'
    );
  }

  const webAppUrl = (env.WEBAPP_URL || DEFAULT_WEBAPP_URL).trim().replace(/\/$/, '');
  const botUsername = (env.BOT_USERNAME || DEFAULT_BOT_USERNAME).trim().replace(/^@/, '');
  const port = Number.parseInt(env.PORT || '10000', 10) || 10000;

  return { token, webAppUrl, botUsername, port };
}

module.exports = { resolveConfig, DEFAULT_WEBAPP_URL, DEFAULT_BOT_USERNAME };
