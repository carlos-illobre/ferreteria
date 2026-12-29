# The Ferrebress image (ADR-0032, ADR-0041 §6, ADR-0045): built in GitHub on a native ARM64 runner, run by
# rootless Podman. Node 22 LTS (ADR-0019) on Alpine, the smallest base that serves: better-sqlite3 ships
# a prebuilt linuxmusl-arm64 binary (ADR-0021), so nothing compiles. Build from the repository root:
#   docker build -f deploy/Dockerfile --build-arg VERSION=<commit> [--build-arg BUILD_NUMBER=<merges to main>] \
#     [--build-arg PUBLIC_DEMO_URL=<address>] .
# Base pinned by the digest of its multi-arch index; update the tag and digest together.
ARG NODE_IMAGE=node:22-alpine@sha256:83d923b3c7447fd998cbada9d918d67f64efc7375a104f4ce681f0e8cd496400

FROM ${NODE_IMAGE} AS build
WORKDIR /app
RUN corepack enable
COPY package.json pnpm-lock.yaml .npmrc ./
RUN pnpm install --frozen-lockfile
COPY . .
# RF-US-14: the public demo's address, for «Probar la demo» on Ingreso (deploy.yml derives it from the repository).
# Empty: no link. Read only by the frontend's build, so the same arguments give the same image.
ARG PUBLIC_DEMO_URL=""
# RF-GE-12: the number of the version the pages show («v0.<number>»), the count of merges to main (imagen.yml). Only
# this step and the ones after it change with it: the dependencies' layers keep their cache.
ARG BUILD_NUMBER=""
RUN VITE_PUBLIC_DEMO_URL="$PUBLIC_DEMO_URL" VITE_BUILD_NUMBER="$BUILD_NUMBER" pnpm build

# Only what runs: production dependencies, without what nothing loads at run time: better-sqlite3's
# sources and its non-musl binaries, TypeScript (an optional peer of Valibot, only for types) and pdf.js, already
# inside the browser's build.
FROM ${NODE_IMAGE} AS deps
WORKDIR /app
RUN corepack enable
COPY package.json pnpm-lock.yaml .npmrc ./
RUN pnpm install --prod --frozen-lockfile \
  && cd node_modules/.pnpm \
  && rm -rf better-sqlite3@*/node_modules/better-sqlite3/deps better-sqlite3@*/node_modules/better-sqlite3/src \
    typescript@* pdfjs-dist@* \
  && find . -path "*/better-sqlite3/prebuilds/*" ! -name "linuxmusl-*" -delete

FROM ${NODE_IMAGE}
# tini as PID 1 forwards SIGTERM, so `podman stop` ends Node at once instead of waiting for SIGKILL; pinned to the
# version of the base's Alpine (update it with the base). Then everything that only installs software goes (npm,
# npx, corepack, yarn, apk): after an intrusion there is less to work with (ADR-0043 §1).
RUN apk add --no-cache tini=0.19.0-r3 \
  && rm -rf /usr/local/lib/node_modules /usr/local/bin/npm /usr/local/bin/npx /usr/local/bin/corepack \
    /opt/yarn-v* /usr/local/bin/yarn /usr/local/bin/yarnpkg \
    /sbin/apk /etc/apk /lib/apk /usr/share/apk /var/cache/apk /usr/lib/libapk.so* \
  && mkdir /data && chown node:node /data
WORKDIR /app
# Root-owned and read-only for the process; only /data (the mounted volume: base, photos) is writable.
COPY --from=deps /app/node_modules ./node_modules
COPY --from=build /app/package.json ./
COPY --from=build /app/dist ./dist
# The commit, twice: /api/health reports the env; the label is how deploy.yml and switch.sh read which commit an
# image (the moving tag :main) carries without running it.
ARG VERSION=dev
LABEL org.opencontainers.image.revision=${VERSION}
ENV NODE_ENV=production \
  HOST=0.0.0.0 \
  PORT=3000 \
  DB_FILE=/data/ferrebress.db \
  STATIC_DIR=/app/dist/frontend \
  VERSION=${VERSION}
USER node
# PORT for running the image by hand; deployed, the Quadlet sets LISTEN_SOCKET and the app listens only there
# (deploy/README.md, «Cómo se conecta Caddy con cada aplicación: socket»).
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=3s --start-period=20s --retries=3 \
  CMD ["node", "-e", "const s = process.env.LISTEN_SOCKET; require('node:http').get({ ...(s ? { socketPath: s } : { port: process.env.PORT }), path: '/api/health' }, (r) => process.exit(r.statusCode === 200 ? 0 : 1)).on('error', () => process.exit(1))"]
ENTRYPOINT ["/sbin/tini", "--"]
CMD ["node", "dist/backend/main.js"]
