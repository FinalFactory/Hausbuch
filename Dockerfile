FROM node:22-alpine

RUN apk add --no-cache git

WORKDIR /app

ENV NODE_ENV=production \
    PORT=3000 \
    APP_LANG=en \
    CONTENT_DIR=/app/content \
    GIT_SYNC_DIR=/app/repo-sync \
    GIT_CONTENT_SUBPATH=content \
    TZ=UTC

COPY package.json package-lock.json* ./
RUN npm ci --omit=dev || npm install --omit=dev

COPY server ./server
COPY public ./public

RUN mkdir -p /app/content /app/repo-sync

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:3000/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

CMD ["node", "server/index.js"]
