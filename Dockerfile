# Debian rather than Alpine: the embedding runtime needs glibc.
FROM node:24-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
# The native packages bring ready-made Linux binaries, so no install script has to run.
RUN npm ci --ignore-scripts
COPY . .
RUN npm run build && npm prune --omit=dev --ignore-scripts

FROM node:24-slim
WORKDIR /app
ENV NODE_ENV=production
COPY --from=build /app/package.json /app/next.config.ts ./
COPY --from=build /app/node_modules ./node_modules
COPY --from=build --chown=node:node /app/.next ./.next
USER node
EXPOSE 3000
# Also loads the model right after start, so the first visitor does not wait for it.
HEALTHCHECK --interval=30s --timeout=10s --start-period=60s --start-interval=3s \
  CMD ["node", "-e", "fetch('http://127.0.0.1:3000/api/health').then((r) => process.exit(r.ok ? 0 : 1), () => process.exit(1))"]
CMD ["node", "node_modules/next/dist/bin/next", "start"]
