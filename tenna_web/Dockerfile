# RentChain Web Frontend — Production Dockerfile

# Stage 1: Build static assets
FROM node:20-alpine AS builder

WORKDIR /app

# Copy package files for dependency caching
COPY package.json package-lock.json* ./

# Install all dependencies (including devDependencies for build)
RUN npm ci --ignore-scripts && \
    npm cache clean --force

# Copy source code
COPY . .

# Build-time environment variables
ARG VITE_BACKEND_URL=http://localhost:8080
ARG VITE_SUPPORT_EMAIL=info.rentchain@gmail.com
ARG VITE_SUPPORT_PHONE="+254 791 087 502"
ARG VITE_SITE_NAME=RentChain
ARG VITE_SITE_LOCALE=Kenya

# Build the production bundle
RUN npm run build

# ── Stage 2: Serve with Nginx ─────────────────────────────
FROM nginx:1.27-alpine AS runtime

# Remove default nginx config
RUN rm /etc/nginx/conf.d/default.conf

# Copy custom nginx configuration
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Copy built static files from builder stage
COPY --from=builder /app/dist /usr/share/nginx/html

# Expose HTTP port
EXPOSE 80

# Health check
HEALTHCHECK --interval=30s --timeout=5s --start-period=5s --retries=3 \
    CMD wget --no-verbose --tries=1 --spider http://localhost:80/ || exit 1

# Start nginx in foreground
CMD ["nginx", "-g", "daemon off;"]
