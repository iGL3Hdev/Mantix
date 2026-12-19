# Etapa 1: compilar la aplicación con Node.
FROM node:22-slim AS build
WORKDIR /app

# Primero solo las dependencias: mientras no cambien, Docker reutiliza la capa instalada.
COPY package.json package-lock.json ./
RUN npm ci

COPY . .

# Nitro fija a qué dirección reenvía /api al compilar, así que hay que decirlo aquí.
# Dentro de la red de Docker, el backend es el servicio "backend".
ARG API_URL=http://backend:8080
ENV API_URL=$API_URL
RUN npm run build

# Etapa 2: imagen final, con solo el resultado de la compilación (no hace falta node_modules).
FROM node:22-slim
WORKDIR /app

COPY --from=build /app/.output ./.output

ENV NODE_ENV=production \
    HOST=0.0.0.0 \
    PORT=3000

# No se ejecuta como root (el usuario "node" ya viene en la imagen).
USER node

EXPOSE 3000
CMD ["node", ".output/server/index.mjs"]
