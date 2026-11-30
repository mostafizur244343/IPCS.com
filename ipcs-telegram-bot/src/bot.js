'use strict';

/**
 * Long polling loop.
 *
 * - Answers inline queries with the IPCS web_app card.
 * - Answers /start in private chats with an "Open" button.
 * - Retries with back-off on network errors; never crashes on a
 *   single bad update.
 */

const { getUpdates, answerInlineQuery, sendMessage } = require('./telegram');
const { buildInlineResults, buildStartMessage } = require('./inline');

const POLL_ERROR_DELAY_MS = 5000;

function log(...args) {
  console.log(new Date().toISOString(), '[ipcs-telegram-bot]', ...args);
}

async function handleUpdate(update, config, fetchImpl) {
  if (update.inline_query) {
    const q = update.inline_query;
    const results = buildInlineResults(q.query || '', config);
    await answerInlineQuery(config.token, q.id, results, fetchImpl);
    log(`inline query from user ${q.from.id} (query: "${q.query || ''}") -> ${results.length} results`);
    return;
  }

  const msg = update.message;
  if (msg && typeof msg.text === 'string' && msg.text.trim().startsWith('/start')) {
    await sendMessage(config.token, msg.chat.id, buildStartMessage(config), fetchImpl);
    log(`answered /start in chat ${msg.chat.id}`);
  }
}

async function pollOnce(offset, config, fetchImpl) {
  const updates = await getUpdates(config.token, offset, fetchImpl);
  let nextOffset = offset;
  for (const update of updates) {
    nextOffset = Math.max(nextOffset, update.update_id + 1);
    try {
      await handleUpdate(update, config, fetchImpl);
    } catch (err) {
      console.error(new Date().toISOString(), '[ipcs-telegram-bot] update failed:', err.message);
    }
  }
  return nextOffset;
}

async function startPolling(config, fetchImpl = fetch) {
  let offset = 0;
  let stopped = false;

  const stop = () => { stopped = true; };

  // Verify the token works before polling forever. A failure here is
  // only a warning: the poll loop below retries on errors anyway, so
  // a transient network blip at startup must not kill the service
  // (and a wrong token stays visible in the poll errors).
  try {
    const me = await require('./telegram').apiCall(config.token, 'getMe', {}, fetchImpl);
    log(`connected as @${me.username} (${me.first_name}) — inline mode ready`);
  } catch (err) {
    console.error(new Date().toISOString(), '[ipcs-telegram-bot] token check failed (will keep retrying in poll loop):', err.message);
  }

  while (!stopped) {
    try {
      offset = await pollOnce(offset, config, fetchImpl);
    } catch (err) {
      console.error(
        new Date().toISOString(),
        '[ipcs-telegram-bot] polling error, retrying in 5s:',
        err.message
      );
      await new Promise((r) => setTimeout(r, POLL_ERROR_DELAY_MS));
    }
  }

  return stop;
}

module.exports = { startPolling, handleUpdate, pollOnce };
