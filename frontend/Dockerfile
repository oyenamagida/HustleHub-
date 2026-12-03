# Frontend image. Built from the frontend/ folder (docker-compose does this for you).

# Stage 1: build the React app with Vite
FROM node:24-alpine AS build
WORKDIR /app
# .npmrc (legacy-peer-deps) must be here BEFORE npm ci
COPY package.json package-lock.json .npmrc ./
RUN npm ci
COPY . .
# VITE_USE_MOCK is not set, so the app talks to the real API at /api
RUN npm run build

# Stage 2: serve the built files with nginx
FROM nginx:stable-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 8443