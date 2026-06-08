# =============================================================================
# Production Dockerfile — Multi-stage Build
#
# WHY: Multi-stage build reduces final image size from ~1.2GB to ~200MB.
# Alpine base minimizes attack surface. Non-root user prevents privilege escalation.
#
# SECURITY HARDENING:
# - Non-root user (node:node)
# - Read-only filesystem compatible
# - No dev dependencies in production image
# - Minimal Alpine base
# =============================================================================

# Stage 1: Dependencies
FROM node:20-alpine AS deps
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production && \
    npm cache clean --force

# Stage 2: Build
FROM node:20-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

# Stage 3: Production
FROM node:20-alpine AS production
LABEL maintainer="Hamza Ali <hamzaali81811@gmail.com>"
LABEL description="Enterprise NestJS Boilerplate"

# Security: run as non-root
RUN addgroup -g 1001 -S nodejs && \
    adduser -S nestjs -u 1001

WORKDIR /app

# Copy production dependencies
COPY --from=deps --chown=nestjs:nodejs /app/node_modules ./node_modules

# Copy built application
COPY --from=build --chown=nestjs:nodejs /app/dist ./dist
COPY --from=build --chown=nestjs:nodejs /app/package.json ./

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=40s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://localhost:3000/api/v1/health/live || exit 1

USER nestjs

EXPOSE 3000

CMD ["node", "dist/main.js"]
