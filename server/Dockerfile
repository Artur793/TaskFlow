# 1. Base image
FROM node:20-alpine

# 2. Arbeitsverzeichnis (working directory)
WORKDIR /app

# 3. Install dependencies
COPY package*.json ./
RUN npm ci

# 4. Quellcode kopieren (copy source code)
COPY . .

# 5. Port freigeben (Backend läuft z. B. auf Port 5000)
EXPOSE 5000

# 6. Startbefehl (start command)
CMD ["npm", "run","dev"]
