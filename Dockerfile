# Build stage
FROM node:lts-slim AS builder

WORKDIR /usr/src/app

# Install curl for health check
RUN apt-get update && apt-get install -y curl && rm -rf /var/lib/apt/lists/*

# Set build-time environment variable with default
ARG NEXT_PUBLIC_BASE_URL=https://sar-stg-pmo-portal-api.wulooj.com/api
ENV NEXT_PUBLIC_BASE_URL=${NEXT_PUBLIC_BASE_URL}

# Copy package files first for better layer caching
COPY package.json yarn.lock ./

# Install dependencies with cache mount for faster builds
#RUN --mount=type=cache,target=/root/.yarn \
# Enable BuildKit features
RUN --mount=type=cache,target=/root/.cache/yarn \
    yarn install --frozen-lockfile --network-timeout 100000


# Copy source code
COPY . .

# Build the Next.js application with cache mount
RUN --mount=type=cache,target=/usr/src/app/.next/cache \
    yarn build

# Production stage
FROM node:lts-slim AS runner

WORKDIR /usr/src/app

# Install curl for health check
RUN apt-get update && apt-get install -y curl && rm -rf /var/lib/apt/lists/*

# Create non-root user
RUN useradd -m -s /bin/bash vscode

# Copy package files
COPY package.json yarn.lock ./

# Install only production dependencies with cache mount
#RUN --mount=type=cache,target=/root/.yarn \
    #yarn install --frozen-lockfile --production --network-timeout 100000 && \
    #yarn cache clean

# Install only production dependencies with cache mount
RUN --mount=type=cache,target=/root/.cache/yarn \
    yarn install --frozen-lockfile --production --network-timeout 100000 && \
    yarn cache clean

# Copy built application from builder stage
COPY --from=builder /usr/src/app/.next ./.next
COPY --from=builder /usr/src/app/public ./public
COPY --from=builder /usr/src/app/next.config.js ./

# Change ownership to non-root user
RUN chown -R vscode:vscode /usr/src/app

# Switch to non-root user
USER vscode

# Expose port
EXPOSE 3000

# Set environment variables
ENV NODE_ENV=production
ENV PORT=3000
ENV NEXT_PUBLIC_BASE_URL=https://sar-stg-pmo-portal-api.wulooj.com/api

# Start the application
CMD ["yarn", "start"]

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=5s --retries=3 \
  CMD curl -f http://localhost:3000 || exit 1
