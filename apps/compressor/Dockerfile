# Build from the repository root: docker build -f apps/compressor/Dockerfile -t killobyte-compressor .
FROM node:24-bookworm-slim AS workspace
WORKDIR /app
# --ignore-scripts skips the root "prepare" script (Git hooks need .husky/, which is not in this image).
# sharp ships prebuilt binaries as optional packages, so it needs no install script either.
COPY package.json package-lock.json ./
COPY apps/compressor/package.json ./apps/compressor/

FROM workspace AS build
RUN npm ci --workspace @killobyte/compressor --ignore-scripts --no-audit --no-fund
COPY apps/compressor/tsconfig.json ./apps/compressor/
COPY apps/compressor/src ./apps/compressor/src
RUN npm run build --workspace @killobyte/compressor

FROM workspace AS runtime
ENV NODE_ENV=production
# Listens on every interface inside the container; the host publishes the port on the tunnel IP only.
ENV HOST=0.0.0.0
ENV PORT=6001
RUN npm ci --workspace @killobyte/compressor --omit=dev --ignore-scripts --no-audit --no-fund && npm cache clean --force
COPY --from=build /app/apps/compressor/dist ./apps/compressor/dist
WORKDIR /app/apps/compressor
USER node
EXPOSE 6001
HEALTHCHECK --interval=30s --timeout=3s --start-period=10s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:'+process.env.PORT+'/health').then(r=>process.exit(r.ok?0:1),()=>process.exit(1))"
CMD ["node", "dist/server.js"]
