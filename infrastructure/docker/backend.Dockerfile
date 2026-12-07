# syntax=docker/dockerfile:1.7
# Mtaani backend image: ONE image for both backend processes. Build from the repository root:
#   docker build -f infrastructure/docker/backend.Dockerfile --build-arg APP_VERSION=1.2.0 --build-arg GIT_SHA=$(git rev-parse HEAD) -t mtaani-backend .
# Default command runs the HTTP API (dist/server.js). The worker runs from the same image with the command
#   node dist/worker.js
# (Render: the worker service's dockerCommand), so the API and worker of a release are always the same build.
# Only the backend and the shared packages it imports are copied in (turbo prune). The build bundles those packages
# into dist/, so the image holds dist/ plus production dependencies. No secrets are baked in: every
# environment-specific value is an environment variable at runtime.
ARG NODE_IMAGE=mirror.gcr.io/library/node:22-bookworm-slim

FROM ${NODE_IMAGE} AS base
ENV CI=1 npm_config_update_notifier=false npm_config_fund=false npm_config_audit=false
WORKDIR /repo
RUN --mount=type=secret,id=extra_ca,required=false \
    NODE_EXTRA_CA_CERTS=$([ -f /run/secrets/extra_ca ] && echo /run/secrets/extra_ca) \
    npm install -g pnpm@10.28.0

FROM base AS prune
COPY . .
RUN --mount=type=secret,id=extra_ca,required=false \
    NODE_EXTRA_CA_CERTS=$([ -f /run/secrets/extra_ca ] && echo /run/secrets/extra_ca) \
    pnpm dlx turbo@2.11.14 prune @mtaani/backend --docker

FROM base AS build
COPY --from=prune /repo/out/json/ .
RUN --mount=type=secret,id=extra_ca,required=false \
    NODE_EXTRA_CA_CERTS=$([ -f /run/secrets/extra_ca ] && echo /run/secrets/extra_ca) \
    pnpm install --frozen-lockfile
COPY --from=prune /repo/out/full/ .
RUN pnpm --filter @mtaani/backend build

# Only the backend's own production dependencies: shared/* is bundled into dist/, so the tooling some shared
# packages depend on (ESLint, TypeScript…) never reaches the image.
FROM build AS prod-deps
RUN --mount=type=secret,id=extra_ca,required=false \
    NODE_EXTRA_CA_CERTS=$([ -f /run/secrets/extra_ca ] && echo /run/secrets/extra_ca) \
    pnpm --filter @mtaani/backend deploy --prod --legacy /prod/backend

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
ENV NODE_ENV=production APP_VERSION=${APP_VERSION} GIT_SHA=${GIT_SHA} PORT=4000
LABEL org.opencontainers.image.title="mtaani-backend" org.opencontainers.image.version="${APP_VERSION}" org.opencontainers.image.revision="${GIT_SHA}"
WORKDIR /app/backend
COPY --from=prod-deps --chown=node:node /prod/backend/node_modules ./node_modules
COPY --from=build --chown=node:node /repo/backend/package.json ./package.json
COPY --from=build --chown=node:node /repo/backend/dist ./dist
USER node
EXPOSE 4000
# The API answers /health/live; the worker has no HTTP port, its liveness is the Redis heartbeat (infrastructure/monitoring).
HEALTHCHECK --interval=15s --timeout=3s --start-period=20s CMD node -e "if(require('fs').readFileSync('/proc/1/cmdline','utf8').includes('worker.js'))process.exit(0);fetch('http://127.0.0.1:'+process.env.PORT+'/health/live').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "dist/server.js"]
