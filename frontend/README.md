# Frontend — National Land Registry

React + Vite + Tailwind CSS frontend for the National Land Registry demo.

## Run

```bash
cd frontend
npm install
npm run dev
```

Opens on http://localhost:3000 — proxies API calls to backend on :4000.

## Pages

| Page | Route | Role |
|------|-------|------|
| Login / Register | `/login` | Public |
| Admin Dashboard | `/admin` | Super Admin |
| Registrar Dashboard | `/registrar` | Registrar |
| Create Property | `/registrar/create-property` | Registrar |
| Citizen Dashboard | `/citizen` | Citizen |
| Transfer Request | `/citizen/transfer` | Citizen |
| Public Search | `/search` | Public |

## Features
- Government-style design (navy + white + gray palette)
- Multilingual (English / Hindi) via i18next
- WCAG AA accessible: ARIA labels, keyboard nav, high contrast
- Role-based route protection
- Demo role-switch dropdown (dev mode only)
