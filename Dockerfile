# VaatSathi: production image for Google Cloud Run.
# Based on the official Next.js "with-docker" example (standalone output):
# https://github.com/vercel/next.js/tree/canary/examples/with-docker
# Changes vs. the example: Node 26 (current Active LTS), no BuildKit cache
# mounts (Cloud Build's default builder may not support them), and PORT=8080 (Cloud Run's default).

ARG NODE_VERSION=26-slim

# ---- 1. Install dependencies from the lockfile -------------------------------
FROM node:${NODE_VERSION} AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund

# ---- 2. Build the standalone Next.js server ----------------------------------
FROM node:${NODE_VERSION} AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
RUN npm run build

# ---- 3. Minimal runtime image -------------------------------------------------
FROM node:${NODE_VERSION} AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
# Cloud Run injects PORT (default 8080); server.js reads PORT and HOSTNAME.
ENV PORT=8080
ENV HOSTNAME=0.0.0.0

COPY --from=builder --chown=node:node /app/public ./public
RUN mkdir .next && chown node:node .next
COPY --from=builder --chown=node:node /app/.next/standalone ./
COPY --from=builder --chown=node:node /app/.next/static ./.next/static

USER node
EXPOSE 8080
CMD ["node", "server.js"]
