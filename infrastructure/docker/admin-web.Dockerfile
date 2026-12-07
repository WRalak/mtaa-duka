# syntax=docker/dockerfile:1.7
# Mtaani Ops (admin) image: Next.js standalone server. Build from the repository root:
#   docker build -f infrastructure/docker/admin-web.Dockerfile --build-arg APP_VERSION=1.0.0 --build-arg GIT_SHA=$(git rev-parse HEAD) -t mtaani-admin .
# Built once and promoted: API_URL, SUPABASE_URL, SUPABASE_ANON_KEY, APP_ENV and SENTRY_DSN are read at runtime.
ARG NODE_IMAGE=mirror.gcr.io/library/node:22-bookworm-slim

FROM ${NODE_IMAGE} AS base
ENV PNPM_HOME=/pnpm PATH=/pnpm:$PATH CI=1 NEXT_TELEMETRY_DISABLED=1
RUN corepack enable
WORKDIR /repo

FROM base AS prune
COPY . .
RUN --mount=type=secret,id=extra_ca,required=false \
    NODE_EXTRA_CA_CERTS=$([ -f /run/secrets/extra_ca ] && echo /run/secrets/extra_ca) \
    pnpm dlx turbo@2.11.13 prune @mtaani/admin-web --docker

FROM base AS build
COPY --from=prune /repo/out/json/ .
COPY .npmrc ./
RUN --mount=type=secret,id=extra_ca,required=false \
    NODE_EXTRA_CA_CERTS=$([ -f /run/secrets/extra_ca ] && echo /run/secrets/extra_ca) \
    pnpm install --frozen-lockfile
COPY --from=prune /repo/out/full/ .
RUN pnpm --filter @mtaani/admin-web build

FROM ${NODE_IMAGE} AS run
ARG APP_VERSION=0.0.0
ARG GIT_SHA=unknown
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 APP_VERSION=${APP_VERSION} GIT_SHA=${GIT_SHA} PORT=3000 HOSTNAME=0.0.0.0
LABEL org.opencontainers.image.title="mtaani-admin" org.opencontainers.image.version="${APP_VERSION}" org.opencontainers.image.revision="${GIT_SHA}"
WORKDIR /app
COPY --from=build --chown=node:node /repo/apps/admin-web/.next/standalone ./
COPY --from=build --chown=node:node /repo/apps/admin-web/.next/static ./apps/admin-web/.next/static
USER node
EXPOSE 3000
HEALTHCHECK --interval=15s --timeout=3s --start-period=20s CMD node -e "fetch('http://127.0.0.1:'+process.env.PORT+'/login').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "apps/admin-web/server.js"]
