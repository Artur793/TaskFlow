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


###  📥 1. Repository klonen

```bash
git clone <REPO_URL>

```
### 2. .env‑Dateien anlegen in Ordner server 
```bash

Inhalt
PORT=5000
DATABASE_URL=postgresql://taskflow_user:taskflow_pass@db:5432/taskflow_dev

Diese Angaben werden vom Backend verwendet, um mit der PostgreSQL‑Datenbank im Docker‑Netzwerk zu kommunizieren.
```

### 3. Pakete herunterladen
```bash

Starten Sie den Terminal im Ordner ../server und ../client und führen Sie folgenden Befehl aus: 

npm install

Gehen Sie in den Ordner ../server und führen Sie folgenden Befehl aus:

npm run build
```

### 4. Docker starten (Backend + Frontend + Datenbank)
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

Feld	  |       Wert
---------------------------
Host	  |       db
Port	  |       5432
Username  |   taskflow_user
Password  |   taskflow_pass

Auf Save klicken – fertig! Jetzt ist die Datenbank verbunden.

```
### 5. Test-Endpunkt /test-db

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
  - status (z. B. todo, in_progress, done)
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











