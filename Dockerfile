# Build the production bundle and serve it from a small static web server.
#
# The application is a static single page application, so the runtime image
# only needs the compiled bundle and a web server.

FROM node:22-alpine AS build

WORKDIR /workspace

COPY package.json package-lock.json ./
COPY apps ./apps
COPY packages ./packages

RUN npm ci --no-audit --no-fund
RUN npm run build

FROM nginx:1.27-alpine AS runtime

COPY --from=build /workspace/apps/explorer/dist /usr/share/nginx/html
COPY deploy/nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80

HEALTHCHECK --interval=30s --timeout=5s --retries=3 \
  CMD wget --spider -q http://127.0.0.1/ || exit 1

CMD ["nginx", "-g", "daemon off;"]
