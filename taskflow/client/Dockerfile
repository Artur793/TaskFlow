# 1. Erster Build-Stage: Node.js wird genutzt, um die App zu bauen
FROM node:22 AS build
# Nutzt Node.js v18 als Basis-Image, Stage heißt "build"

WORKDIR /app
# Setzt das Arbeitsverzeichnis im Container auf /app

COPY package*.json ./
# Kopiert package.json und package-lock.json ins Container-Verzeichnis
RUN npm install         # Installiert alle Abhängigkeiten (bleibt im Cache, wenn sich nur der Code ändert)

COPY . .
# Kopiert den gesamten Quellcode ins Container-Verzeichnis
RUN npm run build
# Baut die App (z. B. React/Vue/Angular) → erzeugt statische Dateien im dist-Ordner


# 2. Zweiter Stage: Nginx wird genutzt, um die fertigen Dateien auszuliefern
FROM nginx:alpine
# Schlankes Nginx-Image (Alpine = sehr klein und effizient)

# Kopiert die gebauten Dateien aus dem ersten Stage ins Standard-HTML-Verzeichnis von Nginx
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 80
# Deklariert Port 80 als offenen Port (Standard für HTTP)

# Startet Nginx im Vordergrund (wichtig, damit der Container nicht sofort beendet wird)
CMD ["nginx", "-g", "daemon off;"]
