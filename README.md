# FWEWS252650-50



# 📌 TaskFlow – Lokales Setup 

Willkommen im TaskFlow-Projekt!  
Diese Anleitung zeigt dir Schritt für Schritt, wie du das Projekt lokal 
starten kannst – komplett mit Frontend, Backend und PostgreSQL über Docker Compose.

Am Ende laufen bei dir:

- **Frontend** → http://localhost:5173
- **Backend/API** → http://localhost:5000
- **PostgreSQL** → Port 5433 (Host) / 5432 (Container)

---


###  📥 1. Repository klonen

```bash
git clone <REPO_URL>
```
### 2. .env‑Datei im Ordner `server`
Inhalt der Datei `.env`:
```bash
PORT=5000
DATABASE_URL=postgresql://taskflow_user:taskflow_pass@db:5432/taskflow_dev
JWT_SECRET=geheimer_schluessel_fuer_jwt
```

Diese Angaben werden vom Backend verwendet, um mit der PostgreSQL‑Datenbank 
im Docker‑Netzwerk zu kommunizieren.

### 3. Docker starten (Backend + Frontend + Datenbank)
Starten Sie das gesamte Projekt aus dem Wurzelverzeichnis mit:
```bash
docker compose up --build
```


Docker erstellt dann automatisch folgende Container:

- **PostgreSQL** – Container-Name `taskflow-db`, läuft im Container auf Port `5432`, vom Host erreichbar über Port `5433`.
- **Backend** – Container-Name `taskflow-server`, erreichbar unter `http://localhost:5000`.
- **Frontend** – Container-Name `taskflow-client`, erreichbar unter `http://localhost:5173`.


### 4. Test-Endpunkt /test-db

Das Backend hat einen Endpunkt wie:
``` bash
app.get('/test-db', async (_req, res) => {
// macht eine "SELECT NOW()" Abfrage auf die DB
});
```

Test:

Wenn Backend lokal läuft → http://localhost:5000/test-db

Wenn Backend im Container läuft → auch http://localhost:5000/test-db (Port ist vom Host gemappt)

Wenn alles funktioniert, bekommst du ein JSON mit einem Zeitstempel:

```bash
{
"dbTime": "2025-01-01T12:34:56.789Z"
}
```
# 🧩 Datenmodell & ER-Diagramm
TaskFlow arbeitet mit drei zentralen Entitäten:

- **User** – Personen, die mit Aufgaben arbeiten
- **Project** – container für Aufgaben (z. B. „Kampagne Winter“, „Release 1.0“)
- **Task** – einzelne Aufgaben innerhalb eines Projekts
- Zusätzlich:
    - **TaskAssignment** – Zuordnungstabelle für M:N-Beziehung zwischen User und Task
    - **Comment** – Kommentare zu Aufgaben

Die wichtigsten Beziehungen:

- Ein **Project** hat **viele Tasks** (1:N)
- Ein **Task** gehört genau zu **einem Project** (N:1)
- Ein **Task** kann **mehreren Usern** zugewiesen sein (M:N)
- Ein **User** kann **an mehreren Tasks** beteiligt sein (M:N)
- Ein **Task** kann **viele Comments** haben (1:N), jeder Comment hat genau einen Author (User)

### ER-Diagramm

Das ER-Diagramm :

Tabellen (Kurzbeschreibung)

+ **User** 

  - id (PK)
  - vorname, nachname
  - bild_url (optional)
  - email (eindeutig)
  - passwort_hash
  - telefonnummer (optional)
  - created_at, updated_at

- **Project**

  - id (PK)
  - title
  - startdatum, fälligkeitsdatum
  - beschreibung (optional)
  - erstellt_von_user_id (FK → User, optional)
  - created_at, updated_at


- **Task**
  - id (PK)
  - project_id (FK → Project)
  - title
  - status (z. B. todo, in_progress, done, unsuccessful)
  - startdatum, fälligkeitsdatum
  - priorität (z. B. low, medium, high oder numerisch)
  - beschreibung (optional)
  - created_at, updated_at


-  **TaskAssignment (M:N User ↔ Task)**
   - task_id (FK → Task)
   - user_id (FK → User)
   - assigned_at
   - Primärschlüssel: (task_id, user_id)


- **Comment**
  - id (PK)
  - task_id (FK → Task)
  - author_user_id (FK → User)
  - text
  - created_at

### image representation : 
![img.png](img.png)

