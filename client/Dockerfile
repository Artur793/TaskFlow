# 1. Base image
FROM node:20-alpine

# 2. Arbeitsverzeichnis (working directory)
WORKDIR /app

# 3. Install dependencies
COPY package*.json ./
RUN npm install

# 4. Ensure correct permissions for node_modules/.bin where vite and other binaries reside
RUN find /app/node_modules/.bin -type f -exec chmod +x {} \;

# 5. Quellcode kopieren (copy source code)
COPY . .

# 6. Fix permissions on the entire project (sometimes necessary for copied files)
RUN chmod -R 755 /app

# 7. Port freigeben (Vite läuft auf 5173)
EXPOSE 5173

# 8. Startbefehl (start command)
CMD ["npm", "run", "dev", "--", "--host"]
