---
inclusion: always
---

# Stack técnico

## Backend (`backend/`)
- Python 3.11+, FastAPI, Uvicorn.
- Scikit-learn (`RandomForestClassifier`) y Pandas para el modelo de riesgo.
- HTTPX asíncrono para llamar a Open-Meteo (Weather y Flood API, sin API key).
- Motor (MongoDB async) con índice `2dsphere` en `reportes_ciudadanos.ubicacion`.
- Despliegue en Render: `uvicorn main:app --host 0.0.0.0 --port $PORT`.

## Reglas y su razón
- Secretos solo por variables de entorno (`MONGODB_URI`, `GEMINI_API_KEY`, `GROQ_API_KEY`). Nunca en el código ni en el repo.
- Todo servicio externo tiene respaldo automático. Esto garantiza disponibilidad en la demo.
- CORS abierto para que el frontend en Render (otro dominio) pueda consumir la API.
- El contrato de endpoints está en `api-contract.md`. No cambiar nombres de campos sin actualizarlo.
- Commits con prefijo `feat:` o `fix:` y mensaje en español.
- Las tareas de `tasks.md` se marcan como hechas solo cuando el código y sus pruebas lo cumplen.
