# UAI Lab Examinations — React frontend

* `/` — student kiosk IDE (`src/components/Student`)
* `/faculty` — Faculty Command Center (`src/components/Faculty`)

```bash
npm ci
npm run dev     # http://localhost:5173 (proxies /api and /ws to :8000)
npm run build   # outputs dist/ served by the FastAPI backend
```
Monaco and its web workers are bundled locally (no CDN needed in the exam network).
