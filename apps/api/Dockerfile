# Build from the repository root:
#   docker build -f apps/api/Dockerfile -t prashnex-api .
FROM node:22-bookworm-slim AS base
WORKDIR /app
RUN apt-get update \
  && apt-get install -y --no-install-recommends openssl ca-certificates \
  && rm -rf /var/lib/apt/lists/*

FROM base AS deps
COPY package.json package-lock.json ./
COPY apps/api/package.json apps/api/package.json
COPY apps/web/package.json apps/web/package.json
COPY apps/admin/package.json apps/admin/package.json
COPY packages/types/package.json packages/types/package.json
COPY packages/content-engine/package.json packages/content-engine/package.json
COPY packages/ui/package.json packages/ui/package.json
RUN npm ci --no-audit --no-fund

FROM deps AS build
COPY tsconfig.base.json ./
COPY packages ./packages
COPY apps/api ./apps/api
RUN npm run build:packages \
  && npx prisma generate --schema apps/api/prisma/schema.prisma \
  && npm run build -w @prashnex/api

FROM base AS runner
ENV NODE_ENV=production
WORKDIR /app
RUN useradd --system --uid 10001 prashnex
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/packages/types/package.json ./packages/types/package.json
COPY --from=build /app/packages/types/dist ./packages/types/dist
COPY --from=build /app/packages/content-engine/package.json ./packages/content-engine/package.json
COPY --from=build /app/packages/content-engine/dist ./packages/content-engine/dist
COPY --from=build /app/apps/api/package.json ./apps/api/package.json
COPY --from=build /app/apps/api/dist ./apps/api/dist
COPY --from=build /app/apps/api/prisma ./apps/api/prisma
USER prashnex
EXPOSE 4000
CMD ["node", "apps/api/dist/server.js"]
