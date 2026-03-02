# Frontend Dockerfile
# Build React app with Vite, then serve with vite preview

FROM node:20-alpine AS build

WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .

# Build production bundle
RUN npm run build

# ── Serve Stage ──────────────────────────────────────────────
FROM node:20-alpine

WORKDIR /app
COPY package*.json ./
RUN npm install --omit=dev

# Copy built assets and config
COPY --from=build /app/dist ./dist
COPY --from=build /app/vite.config.js ./vite.config.js

EXPOSE 5173

# Preview the production build (serves from dist/)
CMD ["npm", "run", "preview"]
