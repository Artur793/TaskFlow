# 1. Base image
FROM node:20-alpine

# 2. Arbeitsverzeichnis (working directory)
WORKDIR /app

# 3. Install dependencies
COPY package*.json ./
RUN npm ci

# 4. Quellcode kopieren (copy source code)
COPY . .

# 5. Port freigeben (Vite läuft auf 5173)
EXPOSE 5173

# 6. Startbefehl (start command)
CMD ["npm", "run", "dev", "--", "--host"]
