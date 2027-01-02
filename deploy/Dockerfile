# The Ferrebress image (ADR-0032, ADR-0041 §6, ADR-0045): built in GitHub on a native ARM64 runner, run by
# rootless Podman. Node 22 LTS (ADR-0019) on Alpine, the smallest base that serves: better-sqlite3 ships
# a prebuilt linuxmusl-arm64 binary (ADR-0021), so nothing compiles. Build from the repository root:
#   docker build -f deploy/Dockerfile --build-arg VERSION=<commit> [--build-arg BUILD_NUMBER=<merges to main>] \
#     [--build-arg PUBLIC_DEMO_URL=<address>] .
# Base pinned by the digest of its multi-arch index; update the tag and digest together.
ARG NODE_IMAGE=node:22-alpine@sha256:83d923b3c7447fd998cbada9d918d67f64efc7375a104f4ce681f0e8cd496400
# The same Alpine as the base's: its Python is copied as it is into the image.
ARG PYTHON_IMAGE=python:3.14-alpine3.25@sha256:9d944bbbe74e157fd2489f44c5217fdf29c5edde90a11f1a99626570ae0ce193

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

# ADR-0067 §5: the second program that opens the suppliers' sheets: Python and its libraries, by version and hash (requirements.txt). Without
# what it never uses: pip, the sockets and TLS, other programs' starters, screens, tests nor the sources of what is already compiled.
FROM ${PYTHON_IMAGE} AS python
COPY src/backend/lists/otherReader/requirements.txt /tmp/
RUN python3 -m pip install --quiet --disable-pip-version-check --root-user-action ignore --target /libraries --no-deps \
    --no-compile --only-binary :all: --require-hashes -r /tmp/requirements.txt \
  && cd /usr/local/lib/python3.14 \
  && rm -rf site-packages ensurepip idlelib tkinter turtledemo turtle.py pydoc_data _pyrepl unittest asyncio \
    multiprocessing concurrent ctypes sqlite3 curses dbm venv xmlrpc wsgiref http smtplib.py ftplib.py imaplib.py \
    poplib.py socketserver.py config-3.14-* \
  && cd lib-dynload \
  && rm -f _socket.* _ssl.* _ctypes* _codecs_[chjkt]* _sqlite3.* _curses* _tkinter.* _dbm.* _gdbm.* _posixsubprocess.* _test* xx* \
  && find /usr/local/lib/python3.14 -name __pycache__ -prune -exec rm -rf {} + \
  && python3 -m compileall -q -b /usr/local/lib/python3.14 /libraries \
  && find /usr/local/lib/python3.14 /libraries -name "*.py" -delete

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
COPY --from=python /usr/local/bin/python3.14 /usr/local/bin/python3
COPY --from=python /usr/local/lib/libpython3.14.so.1.0 /usr/local/lib/
COPY --from=python /usr/local/lib/python3.14 /usr/local/lib/python3.14
COPY --from=python /libraries ./.python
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
