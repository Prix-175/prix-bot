# private API ka source aur dependencies image me copy hote hain.
FROM node:22-alpine
WORKDIR /app
COPY shared ./shared
COPY backend/package*.json ./backend/
RUN cd backend && npm ci --omit=dev
COPY backend/src ./backend/src
USER node
EXPOSE 3100
CMD ["node", "backend/src/index.js"]
