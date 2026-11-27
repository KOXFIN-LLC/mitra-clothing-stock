# Mitra Stock — container for Google Cloud Run (and Koxfin)
FROM node:22-slim
ENV NODE_ENV=production
WORKDIR /app
COPY package.json ./
RUN npm install --omit=dev --no-audit --no-fund && npm cache clean --force
COPY . .
USER node
EXPOSE 8080
CMD ["node", "server.js"]
