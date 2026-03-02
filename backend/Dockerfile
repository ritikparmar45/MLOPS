# Backend Dockerfile
# Multi-stage: production-ready Node.js image

FROM node:20-alpine

WORKDIR /app

# Copy package files and install dependencies
COPY package*.json ./
RUN npm install --omit=dev

# Copy source code
COPY . .

EXPOSE 5000

# Use node directly for production (not nodemon)
CMD ["node", "server.js"]
