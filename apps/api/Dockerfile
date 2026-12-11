FROM node:24-bookworm-slim AS workspace
WORKDIR /app
# Installs below use --ignore-scripts: the root "prepare" script sets up Git hooks and needs .husky/, which is not
# in this image, and none of the API's production packages (including sharp) need an install script.
COPY package.json package-lock.json ./
COPY apps/api/package.json ./apps/api/

FROM workspace AS build
RUN npm ci --workspace @killobyte/api --ignore-scripts --no-audit --no-fund
COPY apps/api/tsconfig.json ./apps/api/
COPY apps/api/src ./apps/api/src
RUN npm run build:api

FROM workspace AS runtime
ENV NODE_ENV=production
RUN npm ci --workspace @killobyte/api --omit=dev --ignore-scripts --no-audit --no-fund && npm cache clean --force
COPY --from=build /app/apps/api/dist ./apps/api/dist
# The email templates are read at runtime from apps/api/email-template.
COPY apps/api/email-template ./apps/api/email-template
WORKDIR /app/apps/api
USER node
EXPOSE 5001
CMD ["node", "dist/server.js"]
