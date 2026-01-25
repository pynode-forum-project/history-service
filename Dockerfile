FROM node:18-alpine

WORKDIR /usr/src/app

# Install only production dependencies for smaller image
COPY package*.json ./
RUN npm ci --only=production

# Copy source
COPY . .

ENV NODE_ENV=production
EXPOSE 5003

CMD ["node", "server.js"]
