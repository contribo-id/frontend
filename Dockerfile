# Image khusus DEVELOPMENT contribo-web (Vite dev server + HMR).
# Produksi tetap file statis di Cloudflare Pages, bukan container ini.
FROM node:24-alpine

WORKDIR /app

# Salin manifest dulu agar layer `npm ci` ter-cache selama dependency tidak berubah.
COPY package.json package-lock.json ./
RUN npm ci

# Kode sumber di-mount sebagai volume oleh docker-compose; COPY ini hanya
# supaya image tetap bisa jalan sendiri.
COPY . .

EXPOSE 5173
CMD ["npm", "run", "dev"]
