FROM node:24-alpine AS website-build

WORKDIR /app

RUN apk add --no-cache python3 make g++

COPY package*.json ./
RUN npm ci --no-audit --no-fund

COPY . .
RUN npm run build

FROM node:24-alpine AS website-runtime

WORKDIR /app

RUN apk upgrade --no-cache \
    && mkdir -p /data /backups \
    && chown node:node /data /backups

COPY --from=website-build --chown=node:node /app/.output ./.output
COPY --from=website-build --chown=node:node /app/scripts ./scripts

ENV NODE_ENV=production
ENV HOST=0.0.0.0
ENV PORT=3000
ENV NUXT_PRODUCT_DATABASE_PATH=/data/company-website-products.sqlite
ENV NUXT_PRODUCT_UPLOAD_DIRECTORY=/data/company-product-images

USER node

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=30s --retries=3 \
    CMD node -e "fetch('http://127.0.0.1:3000/api/health').then((response) => process.exit(response.ok ? 0 : 1)).catch(() => process.exit(1))"

CMD ["node", ".output/server/index.mjs"]
