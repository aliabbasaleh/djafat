# Multi-stage build for @djafat/api. Portable (decision A6) — no cloud coupling.
FROM node:22-bookworm-slim AS base
ENV PNPM_HOME=/pnpm
ENV PATH="$PNPM_HOME:$PATH"
RUN corepack enable
# Prisma's query/schema engines need OpenSSL, absent from the slim image.
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates \
 && rm -rf /var/lib/apt/lists/*
WORKDIR /repo

FROM base AS deps
COPY pnpm-lock.yaml pnpm-workspace.yaml package.json .npmrc ./
COPY packages ./packages
COPY apps/api/package.json ./apps/api/package.json
COPY apps/worker/package.json ./apps/worker/package.json
RUN pnpm install --frozen-lockfile --filter "@djafat/api..." --filter "@djafat/worker..."

FROM deps AS build
COPY . .
RUN pnpm --filter "@djafat/api^..." run build \
 && pnpm --filter "@djafat/api" run db:generate \
 && pnpm --filter "@djafat/api" run build

FROM base AS runtime
ENV NODE_ENV=production
WORKDIR /repo
COPY --from=build /repo/node_modules ./node_modules
COPY --from=build /repo/packages ./packages
COPY --from=build /repo/apps/api/dist ./apps/api/dist
COPY --from=build /repo/apps/api/package.json ./apps/api/package.json
COPY --from=build /repo/apps/api/prisma ./apps/api/prisma
# pnpm: the app's own dependencies are symlinks in apps/api/node_modules into
# the root store (which also holds the generated Prisma client).
COPY --from=build /repo/apps/api/node_modules ./apps/api/node_modules
EXPOSE 3001
# FEAT-022 (SPEC-022-04): photos live in /data/uploads — a volume in production. Created here,
# owned by `node`, so a fresh named volume inherits a folder the API can write to.
RUN mkdir -p /data/uploads && chown node:node /data/uploads
# Build provenance, surfaced by GET /v1/health. Declared last on purpose: these
# layers change at every commit, so they must not invalidate the COPY layers
# above. The container runs `node` directly, never a package script, so
# npm_package_version is undefined here — DJAFAT_VERSION carries it instead.
# Defaults keep a plain `docker build` working; infra/deploy/install.sh passes
# the real values.
ARG GIT_SHA=unknown
ARG APP_VERSION=0.0.0
ENV DJAFAT_GIT_SHA=${GIT_SHA}
ENV DJAFAT_VERSION=${APP_VERSION}
USER node
CMD ["node", "apps/api/dist/main.js"]
