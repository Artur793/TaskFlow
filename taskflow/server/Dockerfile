FROM node:18

# Arbeitsverzeichnis im Container
WORKDIR /app

# Abhängigkeiten kopieren und installieren
COPY package*.json ./
RUN npm install

# Restliche Dateien (inkl. src/)
COPY . .

# TypeScript kompilieren
RUN npm run build

# Port für Express öffnen
EXPOSE 5000

# Startbefehl
CMD ["node", "dist/index.js"]
