# FWEWS252650-50



# 📌 TaskFlow – Lokales Setup 

Willkommen im TaskFlow-Projekt!  
Diese Anleitung zeigt dir Schritt für Schritt, wie du das Projekt lokal starten kannst – komplett mit Frontend, Backend, PostgreSQL und pgAdmin über Docker Compose.

Am Ende laufen bei dir:

- **Frontend** → http://localhost:5173
- **Backend/API** → http://localhost:3000
- **PostgreSQL** → Port 5432
- **pgAdmin** → http://localhost:5050

---


# 📥 1. Repository klonen

```bash
git clone <REPO_URL>
cd taskflow
```
# 2 – .env‑Dateien anlegen
```bash

Inhalt
PORT=5000
DATABASE_URL=postgresql://taskflow_user:taskflow_pass@db:5432/taskflow_dev

Diese Angaben werden vom Backend verwendet, um mit der PostgreSQL‑Datenbank im Docker‑Netzwerk zu kommunizieren.
```
# 4 – Docker starten (Backend + Frontend + Datenbank)
```bash
Starten Sie das gesamte Projekt aus dem Wurzelverzeichnis mit:

docker compose up --build


Docker erstellt dann automatisch folgende Container:

PostgreSQL – Container‑Name taskflow-db, läuft auf Port 5432.

pgAdmin – Datenbank‑GUI. Im Browser aufrufen unter http://localhost:5050
.
Login mit:

E‑Mail: admin@taskflow.de

Passwort: admin123

pgAdmin → PostgreSQL verbinden

In pgAdmin auf Add New Server klicken.

Füllen Sie die Felder wie folgt aus:

General → Name:

taskflow-db


Connection:

Feld	Wert
Host	db
Port	5432
Username	taskflow_user
Password	taskflow_pass

Auf Save klicken – fertig! Jetzt ist die Datenbank verbunden.

```
# 5 Test-Endpunkt /test-db

Das Backend hat einen Endpunkt wie:
``` bash
app.get('/test-db', async (_req, res) => {
// macht eine "SELECT NOW()" Abfrage auf die DB
});
```

Test:

Wenn Backend lokal läuft → http://localhost:3000/test-db

Wenn Backend im Container läuft → auch http://localhost:3000/test-db (Port ist vom Host gemappt)

Wenn alles funktioniert, bekommst du ein JSON mit einem Zeitstempel:

```bash
{
"dbTime": "2025-01-01T12:34:56.789Z"
}
```
