FROM node:22-alpine
WORKDIR /app
COPY shared ./shared
COPY bot/package*.json ./bot/
RUN cd bot && npm ci --omit=dev
COPY bot/src ./bot/src
COPY database/migrations ./database/migrations
USER node
CMD ["node", "bot/src/deployment/render.js"]
