# FWEWS252650-50

## Über TaskFlow

**TaskFlow** ist eine moderne, webbasierte Projektmanagement-Lösung, die speziell für agile Teams entwickelt wurde. Die Plattform kombiniert bewährte Projektmanagement-Methoden mit modernen Kollaborations-Tools und bietet eine intuitive Benutzeroberfläche, die Teams dabei unterstützt, ihre Arbeit effizient zu organisieren und zu verfolgen.

###  Vision

Wir glauben, dass Projektmanagement nicht kompliziert sein muss. TaskFlow macht es Teams einfach, den Überblick zu behalten, effektiv zu kommunizieren und gemeinsam Ziele zu erreichen – ohne sich in komplexen Tools zu verlieren.
#  TaskFlow – Lokales Setup

Willkommen im TaskFlow-Projekt!  
Diese Anleitung zeigt dir Schritt für Schritt, wie du das Projekt lokal starten kannst – komplett mit Frontend, Backend und PostgreSQL über Docker Compose.

##  Voraussetzungen

- **Docker** & **Docker Compose** installiert
- **Node.js** (v20+) und **npm** (optional, für lokale Entwicklung ohne Docker)
- **Git**

---

##  Schnellstart mit Docker Compose

### Repository klonen

```bash
git clone <REPO_URL>
cd taskflow
```

### Umgebungsvariablen konfigurieren

Erstelle eine `.env`-Datei im `server`-Ordner:

```bash
cd server
```

Inhalt der `.env`-Datei:

```bash
# Server Port
PORT=5000

# Datenbank-Verbindung (für Docker-Container)
DATABASE_URL=postgresql://taskflow_user:taskflow_pass@db:5432/taskflow_dev

# JWT Secret (mindestens 32 Zeichen für Produktion!)
JWT_SECRET=geheimer_schluessel_fuer_jwt_mindestens_32_zeichen

# E-Mail Konfiguration (optional - für Benachrichtigungen)
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=deine_email@gmail.com
EMAIL_PASS=dein_app_passwort
```

> **⚠️ Wichtig:**
> - Für Docker-Entwicklung: `@db:5432` verwenden (Container-Netzwerk)
> - Für lokale Entwicklung ohne Docker: `@localhost:5433` verwenden

### Docker Container starten

Aus dem **Projekt-Wurzelverzeichnis**:

```bash
docker compose up --build
```

Docker erstellt und startet automatisch:

| Service | Container-Name | Port (Host → Container) | URL |
|---------|----------------|-------------------------|-----|
| PostgreSQL | `taskflow-db` | `5433:5432` | - |
| Backend (API) | `taskflow-server` | `5000:5000` | http://localhost:5000 |
| Frontend | `taskflow-client` | `5173:5173` | http://localhost:5173 |

**Warte, bis alle Services hochgefahren sind.** Du solltest folgende Meldungen sehen:
- ✅ `taskflow-db` - database system is ready to accept connections
- ✅ `taskflow-server` - Server is running on port 5000
- ✅ `taskflow-client` - Local: http://localhost:5173

###  Datenbank-Migrationen

Die Migrationen werden automatisch beim Server-Start ausgeführt. Falls du sie manuell ausführen möchtest:

```bash
# In einem neuen Terminal
docker exec -it taskflow-server npm run db:migrate
```

### Testen der Backend-Verbindung

Teste die Datenbankverbindung:

```bash
curl http://localhost:5000/test-db
```

Erwartete Antwort:
```json
{
  "dbTime": "2025-02-15T12:34:56.789Z"
}
```

---

## 🔧 Lokale Entwicklung (ohne Docker)

###  Datenbank starten

Nur die PostgreSQL-Datenbank im Container:

```bash
docker compose up db
```

### Umgebungsvariablen für lokale Entwicklung

**server/.env:**
```bash
PORT=5000
DATABASE_URL=postgresql://taskflow_user:taskflow_pass@localhost:5433/taskflow_dev
JWT_SECRET=geheimer_schluessel_fuer_jwt_mindestens_32_zeichen
```

> **📌 Beachte:** Port `5433` (vom Host erreichbar), nicht `5432`

###  Dependencies installieren

```bash
# Backend
cd server
npm install

# Frontend
cd ../client
npm install
```

###  Datenbank-Migrationen ausführen

```bash
cd server
npm run db:migrate
```

###  Server starten

**Terminal 1 - Backend:**
```bash
cd server
npm run dev
```

**Terminal 2 - Frontend:**
```bash
cd client
npm run dev
```

Die Anwendung ist nun erreichbar unter:
- Frontend: http://localhost:5173
- Backend: http://localhost:5000

---

## 🧪 Testing

### Unit & Integration Tests

```bash
# Backend Tests
cd server
npm run test:unit              # Unit Tests
npm run test:integration       # Integration Tests
npm run test:all              # Alle Tests

# Frontend Tests
cd client
npm test
```

### Test-Datenbank Setup

Für Integration Tests wird eine separate Test-Datenbank verwendet:

**1. Test-DB Container starten:**
```bash
docker compose -f docker-compose.test.yml up -d
```

**2. Test .env erstellen (`server/.test.env`):**
```bash
PORT=5000
TEST_DATABASE_URL=postgresql://taskflow_test_user:taskflow_test_pass@localhost:5434/taskflow_test
JWT_SECRET=test_secret_key
```

**3. Tests ausführen:**
```bash
cd server
npm run test:integration
```

### E2E Tests mit Cypress

```bash
cd client

# Interaktiver Modus
npm run cypress:open

# Headless
npm run e2e:headless
```

---

## 🛠️ Nützliche Befehle

### Docker

```bash
# Alle Container stoppen
docker compose down

# Container neu bauen (nach Dependency-Änderungen)
docker compose up --build

# Logs anzeigen
docker compose logs -f              # Alle Services
docker compose logs -f server       # Nur Backend
docker compose logs -f client       # Nur Frontend

# Container-Shell öffnen
docker exec -it taskflow-server sh
docker exec -it taskflow-db psql -U taskflow_user -d taskflow_dev
```

### Datenbank

```bash
# Neue Migration generieren (nach Schema-Änderungen)
cd server
npm run db:generate

# Migration ausführen
npm run db:migrate

# PostgreSQL direkt verbinden
docker exec -it taskflow-db psql -U taskflow_user -d taskflow_dev
```

### Code-Qualität

```bash
# Linting
cd server && npm run lint
cd client && npm run lint

# Code formatieren (Prettier)
cd server && npm run format
cd client && npm run format
```

---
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

TaskFlow arbeitet mit einem umfassenden Datenmodell, das folgende Hauptbereiche abdeckt:

## 📊 Zentrale Entitäten

### Projektverwaltung
- **User** – Benutzer des Systems
- **Project** – Container für Aufgaben (z. B. „Kampagne Winter", „Release 1.0")
- **Task** – Einzelne Aufgaben innerhalb eines Projekts
- **ProjectMembers** – Zuordnungstabelle für Projekt-Mitgliedschaften (M:N)
- **TaskAssignment** – Zuordnungstabelle für Task-Zuweisungen an User (M:N)

### Kommunikation
- **Comment** – Kommentare zu Aufgaben (mit verschachtelten Antworten)
- **Conversation** – Chat-Konversationen zwischen Benutzern
- **ConversationParticipants** – Teilnehmer einer Konversation (M:N)
- **Message** – Nachrichten innerhalb von Konversationen

### Dateiverwaltung & Benachrichtigungen
- **Files** – Hochgeladene Dateien zu Projekten
- **Notification** – System-Benachrichtigungen für Benutzer
- **UserNotificationPreferences** – Individuelle Benachrichtigungs-Einstellungen

---

## 🔗 Wichtigste Beziehungen

### Projektverwaltung
- Ein **Project** hat **viele Tasks** (1:N)
- Ein **Task** gehört zu **genau einem Project** (N:1)
- Ein **Task** kann **mehreren Usern** zugewiesen sein (M:N über TaskAssignment)
- Ein **User** kann **in mehreren Projekten Mitglied** sein (M:N über ProjectMembers)
- Ein **Project** hat **einen Owner** (createdByUserId → User)

### Aufgaben & Kommentare
- Ein **Task** kann **viele Comments** haben (1:N)
- Jeder **Comment** hat genau **einen Author** (User)
- **Comments** können **verschachtelt** sein (parent-child Beziehung)
- Ein **Comment** kann **viele Antworten** (replies) haben (selbstreferenzierend)

### Kommunikation
- Ein **User** kann an **mehreren Conversations** teilnehmen (M:N über ConversationParticipants)
- Eine **Conversation** hat **viele Messages** (1:N)
- Jede **Message** hat genau **einen Author** (User)

### Dateien & Benachrichtigungen
- Ein **Project** kann **viele Files** haben (1:N)
- Jede **File** wurde von genau **einem User hochgeladen**
- Ein **User** kann **viele Notifications** haben (1:N)
- Jeder **User** hat **genau eine UserNotificationPreferences** (1:1)

---

## 🎨 ER-Diagramm

Das aktualisierte ER-Diagramm zeigt alle Entitäten und ihre Beziehungen:

```
┌─────────────────────┐
│       users         │
│ ─────────────────── │
│ • id (PK)           │
│ • first_name        │
│ • last_name         │
│ • email (unique)    │
│ • password_hash     │
│ • image_url         │
│ • phone_number      │
└─────────────────────┘
     │    │    │    │
     │    │    │    └─────────────────────┐
     │    │    │                          │
     │    │    └───────────┐              │
     │    │                │              │
     │    │                ▼              ▼
     │    │    ┌─────────────────────────────────────┐
     │    │    │  user_notification_preferences      │
     │    │    │ ─────────────────────────────────   │
     │    │    │ • id (PK)                           │
     │    │    │ • user_id (FK, unique) ──┐          │
     │    │    │ • notify_on_project_add   │         │
     │    │    │ • notify_on_task_assign   │  (1:1)  │
     │    │    │ • all_notifications_enabled│        │
     │    │    └───────────────────────────┘         │
     │    │                                           │
     │    │    ┌─────────────────────┐               │
     │    │    │   notifications     │               │
     │    │    │ ─────────────────── │               │
     │    │    │ • id (PK)           │               │
     │    └────┼─• user_id (FK)      │  (1:N)        │
     │         │ • type              │               │
     │         │ • title             │               │
     │         │ • content           │               │
     │         │ • is_read           │               │
     │         └─────────────────────┘               │
     │                                               │
     │         ┌─────────────────────┐               │
     │         │  project_members    │               │
     │         │ ─────────────────── │               │
     ├─────────┼─• project_id (PK,FK)│  (M:N)        │
     │         ├─• user_id (PK,FK)   │               │
     │         │ • joined_at         │               │
     │         └─────────────────────┘               │
     │                  │                            │
     │                  │                            │
     │         ┌─────────────────────┐               │
     │         │      projects       │               │
     │         │ ─────────────────── │               │
     │         │ • id (PK)           │               │
     │         │ • title             │               │
     └─────────┼─• created_by_user_id│  (N:1)        │
               │ • start_date        │               │
               │ • due_date          │               │
               │ • description       │               │
               └─────────────────────┘               │
                    │          │                     │
                    │          │                     │
                    │          └─────────────┐       │
                    │                        │       │
                    ▼                        ▼       │
          ┌─────────────────────┐  ┌─────────────────────┐
          │       tasks         │  │       files         │
          │ ─────────────────── │  │ ─────────────────── │
          │ • id (PK)           │  │ • id (PK)           │
          │ • project_id (FK)   │  │ • file_name         │
          │ • title             │  │ • file_path         │
          │ • status            │  │ • file_size         │
          │ • priority          │  │ • mime_type         │
          │ • start_date        │  │ • project_id (FK)   │
          │ • due_date          │  └─• uploaded_by_user_id (FK)
          │ • position          │            │
          │ • description       │            │
          └─────────────────────┘            │
               │         │                   │
               │         │                   └───────────┘
               │         │
               │         └───────────────┐
               │                         │
               ▼                         ▼
    ┌─────────────────────┐   ┌─────────────────────┐
    │     comments        │   │  task_assignments   │
    │ ─────────────────── │   │ ─────────────────── │
    │ • id (PK)           │   │ • task_id (PK,FK) ──┤
    │ • task_id (FK)      │   │ • user_id (PK,FK) ──┼──┐
    │ • author_user_id(FK)│   │ • assigned_at       │  │
    │ • parent_comment_id │   └─────────────────────┘  │
    │ • content           │            (M:N)           │
    └──────────┬──────────┘                            │
               │                                        │
               │ (selbstreferenzierend)                 │
               │                                        │
               └────────┐                               │
                        │                               │
                        ▼                               │
              ┌─────────────────────┐                   │
              │  conversations      │                   │
              │ ─────────────────── │                   │
              │ • id (PK)           │                   │
              └─────────────────────┘                   │
                   │          │                         │
                   │          │                         │
                   │          └───────────────┐         │
                   │                          │         │
                   ▼                          ▼         │
       ┌─────────────────────────┐  ┌────────────────────────┐
       │ conversation_participants│  │      messages          │
       │ ───────────────────────  │  │ ────────────────────── │
       │ • id (PK)                │  │ • id (PK)              │
       │ • conversation_id (FK)   │  │ • conversation_id (FK) │
       │ • user_id (FK) ──────────┼──┼─• user_id (FK)         │
       │ • created_at             │  │ • content              │
       └──────────────────────────┘  │ • is_read              │
                (M:N)                 └────────────────────────┘
```

---

## 🔑 Wichtige Designentscheidungen

1. **CASCADE DELETE**: Bei Löschung eines Projects/Tasks werden zugehörige Tasks/Comments automatisch gelöscht
2. **Verschachtelte Kommentare**: `parent_comment_id` ermöglicht Thread-Diskussionen
3. **Position-Feld**: `position` (DOUBLE PRECISION) erlaubt flexible Drag & Drop Sortierung
4. **Benachrichtigungs-System**: Granulare Kontrolle über Benachrichtigungstypen pro User
5. **Chat-System**: Separate Conversations-Struktur für private/Gruppen-Chats
6. **Datei-Uploads**: Projekt-bezogene Datei-Verwaltung mit Metadaten

---

