# Backend (API) image. Built from the repo root:  docker build -t hustlehub-api .
# Stage "certs" is only used by docker-compose to make the self-signed certificate.

# Stage 1: tiny image with openssl, used once by the "certs" service in docker-compose.yml
FROM node:24-alpine AS certs
RUN apk add --no-cache openssl

# Stage 2: install production dependencies only (no nodemon / newman)
FROM node:24-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev

# Stage 3: the API image itself
FROM node:24-alpine AS api
ENV NODE_ENV=production
WORKDIR /app
COPY --from=deps --chown=node:node /app/node_modules ./node_modules
COPY --chown=node:node package.json server.js ./
COPY --chown=node:node config ./config
COPY --chown=node:node controllers ./controllers
COPY --chown=node:node middleware ./middleware
COPY --chown=node:node models ./models
COPY --chown=node:node routes ./routes
COPY --chown=node:node utils ./utils
COPY --chown=node:node scripts ./scripts
# do not run as root
USER node
EXPOSE 5000
CMD ["node", "server.js"]