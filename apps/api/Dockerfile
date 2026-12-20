# Instala somente as dependências de produção com versões reproduzíveis.
FROM oven/bun:1.4.4-slim AS dependencies
WORKDIR /app

COPY package.json bun.lock ./
RUN bun install --frozen-lockfile --production --ignore-scripts --cache-dir=/tmp/bun-cache \
    && rm -rf /tmp/bun-cache

# Runtime mínimo, sem shell, ferramentas de build ou cache de instalação.
FROM oven/bun:1.4.4-distroless AS runtime
WORKDIR /app

ENV NODE_ENV=production \
    PORT=3001 \
    BUN_RUNTIME_TRANSPILER_CACHE_PATH=0

COPY --from=dependencies /app/node_modules ./node_modules
COPY package.json tsconfig.json ./
COPY src/ ./src/

USER 65532:65532

EXPOSE 3001

HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
    CMD ["/usr/local/bin/bun", "-e", "const response = await fetch('http://127.0.0.1:' + process.env.PORT + '/health', { signal: AbortSignal.timeout(3000) }).catch(() => null); process.exit(response?.ok ? 0 : 1);"]

ENTRYPOINT ["/usr/local/bin/bun"]
CMD ["run", "--no-install", "src/index.ts"]
