# ==========================================
# Etapa 1: Build de la aplicación con Node.js
# ==========================================
FROM node:20-alpine AS build

WORKDIR /app

# Copiar manifiesto de paquetes y aprovechar la caché de Docker
COPY package*.json ./
RUN npm ci

# Copiar el código fuente completo
COPY . .

# Argumento opcional para definir la URL del backend .NET en tiempo de compilación
ARG VITE_API_BASE_URL
ENV VITE_API_BASE_URL=${VITE_API_BASE_URL}

# Compilar los bundles de producción (dist/)
RUN npm run build

# ==========================================
# Etapa 2: Servidor Web Nginx de Producción
# ==========================================
FROM nginx:alpine AS production

# Copiar la configuración personalizada de Nginx
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Copiar los archivos compilados de la etapa anterior
COPY --from=build /app/dist /usr/share/nginx/html

# Exponer el puerto HTTP estándar
EXPOSE 80

# Iniciar Nginx en primer plano
CMD ["nginx", "-g", "daemon off;"]
