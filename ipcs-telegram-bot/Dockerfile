FROM node:20-alpine

# No native deps, no build step — the service is plain Node.js using
# the built-in fetch API.
WORKDIR /app

COPY package.json ./
# No dependencies to install (zero-dep service), but keep the step so
# adding one later needs no Dockerfile change.
RUN npm install --omit=dev --ignore-scripts && npm cache clean --force

COPY src ./src

# Render sets $PORT; default 10000 matches src/config.js.
ENV NODE_ENV=production PORT=10000

USER node
EXPOSE 10000

CMD ["node", "src/server.js"]
