FROM node:22-alpine
WORKDIR /app
COPY . .
RUN npm ci --include=dev
RUN node scripts/build-split.js api-only
ENV NODE_ENV=production
ENV PORT=10000
USER node
EXPOSE 10000
CMD ["node", "gateway/src/index.mjs"]
