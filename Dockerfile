FROM node:22-bookworm-slim AS build

WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY client/package*.json ./client/
RUN npm --prefix client ci
COPY src ./src
COPY client ./client
RUN npm run build:frontend

FROM node:22-bookworm-slim

ENV NODE_ENV=production \
    HOST=0.0.0.0 \
    PORT=5000 \
    DB_PATH=/app/data/dmsimlabs.db

WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev \
    && mkdir -p /app/data \
    && chown -R node:node /app
COPY --from=build --chown=node:node /app/src ./src
COPY --from=build --chown=node:node /app/client/dist ./client/dist

USER node
EXPOSE 5000
CMD ["node", "src/server.js"]
