'use strict';

/**
 * Entry point.
 *
 * - Reads config from env (BOT_TOKEN required — exits with a clear
 *   message when it is missing, instead of crashing obscurely).
 * - Serves a tiny /health endpoint on $PORT (Render web services must
 *   bind a port) and runs the Telegram long-polling loop in the same
 *   process.
 */

const http = require('http');
const { resolveConfig } = require('./config');
const { startPolling } = require('./bot');

let config;
try {
  config = resolveConfig(process.env);
} catch (err) {
  console.error(`\n[ipcs-telegram-bot] ${err.message}\n`);
  process.exit(1);
}

const server = http.createServer((req, res) => {
  if (req.url === '/health' || req.url === '/') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ status: 'ok', bot: `@${config.botUsername}`, webApp: config.webAppUrl }));
    return;
  }
  res.writeHead(404, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ status: 'not_found' }));
});

server.listen(config.port, () => {
  console.log(
    new Date().toISOString(),
    `[ipcs-telegram-bot] health endpoint on port ${config.port} — starting long polling for @${config.botUsername}`
  );
  startPolling(config).catch((err) => {
    console.error(new Date().toISOString(), '[ipcs-telegram-bot] fatal:', err.message);
    process.exit(1);
  });
});

function shutdown(signal) {
  console.log(new Date().toISOString(), `[ipcs-telegram-bot] ${signal} — shutting down`);
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(0), 5000).unref();
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
