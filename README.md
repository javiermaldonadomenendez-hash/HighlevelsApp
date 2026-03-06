# Highlevels — Vercel Deploy Guide

## Projektstruktur

```
highlevels/
├── public/
│   └── index.html        ← highlevels-app.html hierhin kopieren & umbenennen
├── api/
│   └── data.js           ← Serverless API für KV-Sync ✅
├── vercel.json           ✅
├── package.json          ✅
└── README.md
```

---

## Deploy-Schritte

### 1. Dateien vorbereiten

- `highlevels-app.html` → `public/index.html` umbenennen/kopieren
- Die übrigen Dateien (`api/data.js`, `vercel.json`, `package.json`) liegen bereits an der richtigen Stelle

### 2. GitHub Repo erstellen

```bash
git init
git add .
git commit -m "Initial commit"
git remote add origin https://github.com/DEIN-USER/highlevels.git
git push -u origin main
```

### 3. Vercel Projekt anlegen

1. → [vercel.com](https://vercel.com) → **Add New Project**
2. GitHub Repo importieren
3. Framework Preset: **Other**
4. Deploy klicken

### 4. Vercel KV einrichten

1. Im Vercel Dashboard → **Storage → Create Database → KV**
2. Name: `highlevels-kv`
3. **Connect to Project** → dein Highlevels-Projekt auswählen
4. Vercel setzt automatisch diese Umgebungsvariablen:
   - `KV_URL`
   - `KV_REST_API_URL`
   - `KV_REST_API_TOKEN`
   - `KV_REST_API_READ_ONLY_TOKEN`

### 5. Redeploy

Nach dem Verbinden der KV-Datenbank einmal neu deployen:
→ Vercel Dashboard → **Deployments → Redeploy**

---

## Wie der Sync funktioniert

| Aktion | Was passiert |
|---|---|
| User loggt sich ein | `cloudSyncOnLogin()` lädt Daten aus KV und merged in localStorage |
| KPI geändert | `saveKPI` POST → KV speichert aktuellen Wocheneintrag |
| Quest abgehakt | `saveQuests` POST → KV speichert Tageseintrag |
| XP gewonnen | `saveXP` POST → KV speichert XP + Streak |
| BWS gespeichert | `saveBWS` POST → KV speichert Monatseintrag |
| Maßnahme gespeichert | `saveMassnahmen` POST → KV speichert Tageseintrag |

localStorage bleibt immer **Source of Truth** — KV ist der Cloud-Backup/Sync-Layer.

---

## Optional: Vercel CLI

```bash
npm i -g vercel
vercel login
vercel --prod
```
