# syntax=docker/dockerfile:1.7
# Mtaani API image. Build from the repository root:
#   docker build -f infrastructure/docker/api.Dockerfile --build-arg APP_VERSION=1.2.0 --build-arg GIT_SHA=$(git rev-parse HEAD) -t mtaani-api .
# Only this app and the workspace packages it imports are copied in (turbo prune). The build bundles those packages
# into dist/, so the image holds dist/ plus production dependencies. No secrets are baked in: every
# environment-specific value is an environment variable at runtime.
ARG NODE_IMAGE=mirror.gcr.io/library/node:22-bookworm-slim

FROM ${NODE_IMAGE} AS base
ENV CI=1 npm_config_update_notifier=false npm_config_fund=false npm_config_audit=false
WORKDIR /repo

FROM base AS prune
COPY . .
RUN --mount=type=secret,id=extra_ca,required=false \
    NODE_EXTRA_CA_CERTS=$([ -f /run/secrets/extra_ca ] && echo /run/secrets/extra_ca) \
    npx -y turbo@2.11.14 prune @mtaani/api --docker

FROM base AS build
COPY --from=prune /repo/out/json/ .
RUN --mount=type=secret,id=extra_ca,required=false \
    NODE_EXTRA_CA_CERTS=$([ -f /run/secrets/extra_ca ] && echo /run/secrets/extra_ca) \
    npm ci
COPY --from=prune /repo/out/full/ .
RUN npm run build -w @mtaani/api

FROM base AS prod-deps
COPY --from=prune /repo/out/json/ .
RUN --mount=type=secret,id=extra_ca,required=false \
    NODE_EXTRA_CA_CERTS=$([ -f /run/secrets/extra_ca ] && echo /run/secrets/extra_ca) \
    npm ci --omit=dev

FROM ${NODE_IMAGE} AS run
ARG APP_VERSION=0.0.0
ARG GIT_SHA=unknown
ENV NODE_ENV=production APP_VERSION=${APP_VERSION} GIT_SHA=${GIT_SHA} PORT=4000
LABEL org.opencontainers.image.title="mtaani-api" org.opencontainers.image.version="${APP_VERSION}" org.opencontainers.image.revision="${GIT_SHA}"
WORKDIR /app
COPY --from=prod-deps --chown=node:node /repo/node_modules ./node_modules
COPY --from=build --chown=node:node /repo/apps/api/package.json ./apps/api/package.json
COPY --from=build --chown=node:node /repo/apps/api/dist ./apps/api/dist
WORKDIR /app/apps/api
USER node
EXPOSE 4000
HEALTHCHECK --interval=15s --timeout=3s --start-period=20s CMD node -e "fetch('http://127.0.0.1:'+process.env.PORT+'/health/live').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "dist/server.js"]
