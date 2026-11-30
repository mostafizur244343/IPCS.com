'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const { buildInlineResults, buildStartMessage } = require('../src/inline');
const { handleUpdate } = require('../src/bot');

const CONFIG = {
  token: '123456:TESTTOKEN',
  webAppUrl: 'https://ipcs-com-lwmf.vercel.app',
  botUsername: 'IPCSPharmaCareBot',
};

test('inline results: two cards, first opens the web app', () => {
  const results = buildInlineResults('', CONFIG);

  assert.equal(results.length, 2);

  const [openCard, linkCard] = results;

  assert.equal(openCard.type, 'article');
  assert.equal(openCard.id, 'open-ipcs');
  assert.match(openCard.title, /IPCS PharmaCare/);
  assert.equal(typeof openCard.input_message_content.message_text, 'string');

  const button = openCard.reply_markup.inline_keyboard[0][0];
  assert.equal(button.text, 'Open IPCS PharmaCare');
  // Plain url button to the Mini App link — web_app buttons are NOT
  // allowed in inline results (Telegram rejects them: BUTTON_TYPE_INVALID).
  assert.equal(button.url, 'https://t.me/IPCSPharmaCareBot/pharmacare');
  assert.equal(button.web_app, undefined);
});

test('inline results: second card shares the Mini App link', () => {
  const results = buildInlineResults('anything typed', CONFIG);
  const linkCard = results[1];

  assert.equal(linkCard.id, 'share-link');
  assert.match(
    linkCard.input_message_content.message_text,
    /https:\/\/t\.me\/IPCSPharmaCareBot\/pharmacare/
  );
  assert.equal(
    linkCard.reply_markup.inline_keyboard[0][0].url,
    'https://t.me/IPCSPharmaCareBot/pharmacare'
  );
});

test('inline results are the same for any query text', () => {
  assert.deepEqual(buildInlineResults('', CONFIG), buildInlineResults('hello', CONFIG));
});

test('/start message has a web_app button and a share button', () => {
  const msg = buildStartMessage(CONFIG);
  assert.match(msg.text, /IPCS PharmaCare/);

  const rows = msg.reply_markup.inline_keyboard;
  assert.equal(rows[0][0].web_app.url, 'https://ipcs-com-lwmf.vercel.app');
  assert.equal(rows[1][0].switch_inline_query, '');
});

/**
 * Stub fetch that records every Telegram API call and pretends it
 * succeeded — no token, no network.
 */
function stubFetch() {
  const calls = [];
  const fetchImpl = async (url, opts) => {
    calls.push({ url, body: JSON.parse(opts.body) });
    return { json: async () => ({ ok: true, result: true }) };
  };
  return { fetchImpl, calls };
}

test('handleUpdate answers an inline query via answerInlineQuery', async () => {
  const { fetchImpl, calls } = stubFetch();

  await handleUpdate(
    {
      update_id: 1,
      inline_query: { id: 'q1', from: { id: 99 }, query: '' },
    },
    CONFIG,
    fetchImpl
  );

  assert.equal(calls.length, 1);
  assert.match(calls[0].url, /answerInlineQuery$/);
  assert.equal(calls[0].body.inline_query_id, 'q1');
  assert.equal(calls[0].body.results.length, 2);
  assert.equal(calls[0].body.results[0].reply_markup.inline_keyboard[0][0].url,
    'https://t.me/IPCSPharmaCareBot/pharmacare');
  assert.equal(calls[0].body.results[0].reply_markup.inline_keyboard[0][0].web_app,
    undefined);
});

test('handleUpdate answers /start with a web_app message', async () => {
  const { fetchImpl, calls } = stubFetch();

  await handleUpdate(
    {
      update_id: 2,
      message: { chat: { id: 42 }, text: '/start' },
    },
    CONFIG,
    fetchImpl
  );

  assert.equal(calls.length, 1);
  assert.match(calls[0].url, /sendMessage$/);
  assert.equal(calls[0].body.chat_id, 42);
  assert.equal(
    calls[0].body.reply_markup.inline_keyboard[0][0].web_app.url,
    'https://ipcs-com-lwmf.vercel.app'
  );
});

test('handleUpdate ignores non-command messages', async () => {
  const { fetchImpl, calls } = stubFetch();
  await handleUpdate(
    { update_id: 3, message: { chat: { id: 42 }, text: 'hello' } },
    CONFIG,
    fetchImpl
  );
  assert.equal(calls.length, 0);
});
