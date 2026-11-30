'use strict';

/**
 * Minimal Telegram Bot API client.
 * `fetchImpl` is injectable so tests can run without a token or network.
 */

const API_BASE = 'https://api.telegram.org';

async function apiCall(token, method, body, fetchImpl = fetch) {
  const res = await fetchImpl(`${API_BASE}/bot${token}/${method}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body || {}),
  });

  let data;
  try {
    data = await res.json();
  } catch {
    throw new Error(`Telegram API ${method}: non-JSON response (HTTP ${res.status})`);
  }

  if (!data.ok) {
    throw new Error(
      `Telegram API ${method} failed: ${data.description || 'unknown error'} ` +
      `(code ${data.error_code || '?'})`
    );
  }

  return data.result;
}

function getUpdates(token, offset, fetchImpl) {
  return apiCall(token, 'getUpdates', { offset, timeout: 30 }, fetchImpl);
}

function answerInlineQuery(token, inlineQueryId, results, fetchImpl) {
  return apiCall(
    token,
    'answerInlineQuery',
    { inline_query_id: inlineQueryId, results, cache_time: 0, is_personal: true },
    fetchImpl
  );
}

function sendMessage(token, chatId, message, fetchImpl) {
  return apiCall(
    token,
    'sendMessage',
    { chat_id: chatId, text: message.text, reply_markup: message.reply_markup },
    fetchImpl
  );
}

module.exports = { apiCall, getUpdates, answerInlineQuery, sendMessage };
