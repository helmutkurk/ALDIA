FROM node:24-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY index.html vite.config.js security-headers.js ./
COPY public ./public
COPY src ./src
# City edition: co (Bogotá, default) or gt (Ciudad de Guatemala).
ARG VITE_REGION=co
ENV VITE_REGION=$VITE_REGION
RUN npm run build

FROM nginxinc/nginx-unprivileged:1.28-alpine AS runtime
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
USER 101:101
EXPOSE 8080
