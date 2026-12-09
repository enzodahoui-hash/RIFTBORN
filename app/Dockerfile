# RIFTBORN game server (Alpha) — ADR 0012. Runs the authoritative Node server with SQLite on a persistent volume.
# The client (PWA) is published separately on Vercel, which forwards /api/* here.
FROM node:22-slim
WORKDIR /app
ENV NODE_ENV=production \
    RIFTBORN_HOST=0.0.0.0 \
    PORT=8787 \
    RIFTBORN_DB=/data/riftborn.db \
    RIFTBORN_BACKUP_DIR=/data/backups \
    RIFTBORN_BACKUP_HOURS=6
# The server imports TypeScript directly (Node type stripping) and the pure rules from src/; no npm deps at runtime.
COPY package.json ./
COPY server ./server
COPY src ./src
RUN mkdir -p /data && chown node:node /data
USER node
VOLUME ["/data"]
EXPOSE 8787
HEALTHCHECK --interval=30s --timeout=5s CMD node -e "fetch('http://127.0.0.1:'+process.env.PORT+'/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "server/main.ts"]
