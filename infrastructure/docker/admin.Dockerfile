# syntax=docker/dockerfile:1.7
# Mtaani Ops (admin) image: Next.js standalone server. Build from the repository root:
#   docker build -f infrastructure/docker/admin.Dockerfile --build-arg APP_VERSION=1.0.0 --build-arg GIT_SHA=$(git rev-parse HEAD) -t mtaani-admin .
# Built once and promoted: API_URL, SUPABASE_URL, SUPABASE_ANON_KEY, APP_ENV and SENTRY_DSN are read at runtime.
ARG NODE_IMAGE=mirror.gcr.io/library/node:22-bookworm-slim

FROM ${NODE_IMAGE} AS base
ENV CI=1 NEXT_TELEMETRY_DISABLED=1 npm_config_update_notifier=false npm_config_fund=false npm_config_audit=false
WORKDIR /repo
RUN --mount=type=secret,id=extra_ca,required=false \
    NODE_EXTRA_CA_CERTS=$([ -f /run/secrets/extra_ca ] && echo /run/secrets/extra_ca) \
    npm install -g pnpm@10.28.0

FROM base AS prune
COPY . .
RUN --mount=type=secret,id=extra_ca,required=false \
    NODE_EXTRA_CA_CERTS=$([ -f /run/secrets/extra_ca ] && echo /run/secrets/extra_ca) \
    pnpm dlx turbo@2.11.14 prune @mtaani/admin --docker

FROM base AS build
COPY --from=prune /repo/out/json/ .
RUN --mount=type=secret,id=extra_ca,required=false \
    NODE_EXTRA_CA_CERTS=$([ -f /run/secrets/extra_ca ] && echo /run/secrets/extra_ca) \
    pnpm install --frozen-lockfile
COPY --from=prune /repo/out/full/ .
RUN pnpm --filter @mtaani/admin build

FROM ${NODE_IMAGE} AS run
# Hardening: OS security fixes published since the base image was built (the build fails if the package index
# can't be fetched), and no package managers at runtime (npm, corepack and yarn ship with the base image, are never
# used by the app and carry their own vulnerable dependencies). The CI container scan fails on fixable HIGH/CRITICAL.
# OS_UPGRADE=0 exists only for sandboxes without access to the Debian mirrors; CI never sets it.
ARG OS_UPGRADE=1
RUN if [ "$OS_UPGRADE" = 1 ]; then \
      apt-get update --error-on=any && apt-get upgrade -y --no-install-recommends && rm -rf /var/lib/apt/lists/*; \
    fi \
 && rm -rf /usr/local/lib/node_modules/npm /usr/local/lib/node_modules/corepack /opt/yarn-* \
           /usr/local/bin/npm /usr/local/bin/npx /usr/local/bin/corepack /usr/local/bin/yarn /usr/local/bin/yarnpkg
ARG APP_VERSION=0.0.0
ARG GIT_SHA=unknown
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 APP_VERSION=${APP_VERSION} GIT_SHA=${GIT_SHA} PORT=3000 HOSTNAME=0.0.0.0
LABEL org.opencontainers.image.title="mtaani-admin" org.opencontainers.image.version="${APP_VERSION}" org.opencontainers.image.revision="${GIT_SHA}"
WORKDIR /app
COPY --from=build --chown=node:node /repo/admin/.next/standalone ./
COPY --from=build --chown=node:node /repo/admin/.next/static ./admin/.next/static
USER node
EXPOSE 3000
HEALTHCHECK --interval=15s --timeout=3s --start-period=20s CMD node -e "fetch('http://127.0.0.1:'+process.env.PORT+'/login').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "admin/server.js"]
