# 1. Base image
FROM node:20-alpine

# 2. Arbeitsverzeichnis (working directory)
WORKDIR /app

# 3. Install dependencies
COPY package*.json ./
RUN npm install

# 4. Ensure correct permissions for node_modules/.bin (where executables like npm are located)
RUN find /app/node_modules/.bin -type f -exec chmod +x {} \;

# 5. Quellcode kopieren (copy source code)
COPY . .

# 6. Fix permissions on the entire project (sometimes necessary for copied files)
RUN chmod -R 755 /app

# 7. Port freigeben (Backend läuft z. B. auf Port 5000)
EXPOSE 5000

# 8. Startbefehl (start command)
CMD ["npm", "run","dev"]
