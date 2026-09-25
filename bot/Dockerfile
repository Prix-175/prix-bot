# Discord bot ka source aur dependencies image me copy hote hain.
FROM node:22-alpine
WORKDIR /app
COPY shared ./shared
COPY bot/package*.json ./bot/
RUN cd bot && npm ci --omit=dev
COPY bot/src ./bot/src
USER node
EXPOSE 3101
CMD ["node", "bot/src/index.js"]
