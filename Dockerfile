# One container runs the app and the reminder worker, sharing one SQLite file on a lasting disk at /data.
# Run exactly one copy: SQLite on one disk cannot be shared between replicas.
FROM node:26.14.0-bookworm-slim@sha256:c54438ba7af5c051f986abcbd084d07111a0c442343f3c27941806a4dddcb57c AS build
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
RUN npm run build && npm prune --omit=dev --no-audit --no-fund

FROM node:26.14.0-bookworm-slim@sha256:c54438ba7af5c051f986abcbd084d07111a0c442343f3c27941806a4dddcb57c
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 HOST=0.0.0.0 PORT=3000 \
    DUEPILOT_DB=/data/duepilot.sqlite PAYMENTS=simulator DELIVERY=inbox LIVE_MODE=false
COPY --from=build /app /app
# The database is created at start on the mounted disk, never in the image.
# Starts as root only to give the mounted disk to the node user, then runs as node (scripts/container-start.sh).
RUN mkdir -p /data && chown node:node /data && chmod 755 scripts/container-start.sh
EXPOSE 3000
HEALTHCHECK --interval=15s --timeout=5s --start-period=60s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||3000)+'/api/v1/ready').then(r=>process.exit(r.ok?0:1),()=>process.exit(1))"
CMD ["sh","scripts/container-start.sh"]
