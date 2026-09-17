# RentChain Node.js API — Production Dockerfile

# Stage 1: Install dependencies
FROM node:20-alpine AS deps

WORKDIR /app

# Copy only package files first for better layer caching
COPY package.json package-lock.json* ./

# Install production-only dependencies
RUN npm ci --omit=dev --ignore-scripts && \
    npm cache clean --force

# ── Stage 2: Production runtime ───────────────────────────
FROM node:20-alpine AS runtime

WORKDIR /app

# Install dumb-init for proper PID 1 signal handling
RUN apk add --no-cache dumb-init

# Create uploads directory
RUN mkdir -p /app/uploads && chown -R node:node /app/uploads

# Copy dependencies from builder stage
COPY --from=deps /app/node_modules ./node_modules

# Copy application code
COPY --chown=node:node . .

# Ensure uploads directory has correct permissions
RUN chown -R node:node /app/uploads

# Switch to non-root user
USER node

# Expose API port
EXPOSE 8080

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=15s --retries=3 \
    CMD node -e "const http = require('http'); http.get('http://localhost:8080/api/health', (r) => { process.exit(r.statusCode === 200 ? 0 : 1); }).on('error', () => process.exit(1));"

# Start with dumb-init for proper signal forwarding
ENV NODE_ENV=production
ENTRYPOINT ["dumb-init", "--"]
CMD ["node", "server.js"]
