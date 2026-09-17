# RentChain Go API — Production Dockerfile

# Stage 1: Build static binary
FROM golang:1.22-alpine AS builder

WORKDIR /build

# Install git and ca-certificates (needed for go mod download)
RUN apk add --no-cache git ca-certificates

# Copy go module files first for dependency caching
COPY go.mod go.sum ./
RUN go mod download && go mod verify

# Copy source code
COPY . .

# Build a fully static binary
RUN CGO_ENABLED=0 GOOS=linux GOARCH=amd64 go build \
    -ldflags="-w -s" \
    -o /build/rentchain-api \
    ./cmd/api

# ── Stage 2: Minimal production runtime ───────────────────
FROM alpine:3.20 AS runtime

# Install ca-certificates for HTTPS/TLS calls (M-Pesa, SMS APIs)
RUN apk add --no-cache ca-certificates tzdata

# Create non-root user
RUN addgroup -S rentchain && adduser -S rentchain -G rentchain

WORKDIR /app

# Copy the compiled binary from builder
COPY --from=builder /build/rentchain-api .

# Set ownership
RUN chown -R rentchain:rentchain /app

# Switch to non-root user
USER rentchain

# Expose Go API port
EXPOSE 8000

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=10s --retries=3 \
    CMD wget --no-verbose --tries=1 --spider http://localhost:8000/api/health || exit 1

# Start the server
ENTRYPOINT ["./rentchain-api"]
