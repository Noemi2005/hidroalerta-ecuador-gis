---
inclusion: always
---

# Contrato de API y Arquitectura — HidroAlerta Ecuador GIS

## Stack Oficial

- Backend: Python 3.11+, FastAPI, Scikit-learn, Pandas, HTTPX, Motor (MongoDB async).
- Frontend: Ionic Framework + Angular (Standalone) + Tailwind CSS + Leaflet.js + Chart.js.
- Despliegue: Render (Web Service para `backend/` y Static Site para `frontend/`).

## Endpoints del Backend (`http://localhost:8000` en local)

1. `GET /api/ecuador/clima`
   - Devuelve datos reales de Open-Meteo (lluvia actual, pronóstico 48h, caudal de ríos) + predicción ML para 28 cantones de Ecuador.
   - Formato:

     `{ "modo": "REAL", "resumen": { "ciudad_mas_lluviosa": "Machala", "max_mm": 24.5, "alertas_altas": 2 }, "puntos": [ { "id": "machala", "nombre": "Machala", "provincia": "El Oro", "region": "Costa", "lat": -3.2586, "lng": -79.9554, "lluvia_mm": 18.5, "prob_lluvia": 85, "temp": 26.2, "caudal_rio_m3s": 145.0, "riesgo_ml": "ALTO", "amenaza": "Inundación Urbana", "pronostico_48h": [18.5, 22.0, ...] } ] }`

2. `GET /api/ecuador/simular-tormenta`
   - Mismo formato que `/clima`, pero con `"modo": "SIMULACION"` inyectando lluvias >55 mm/h y crecida de ríos en Machala, Río Jubones, Guayaquil, Quito y Tena.

3. `GET /api/ecuador/reportes` y `GET /api/ecuador/reportes/cercanos?lat=-3.25&lng=-79.95&radio_km=15`
   - Consulta MongoDB `2dsphere` (con `$nearSphere`) o respaldo en memoria.
   - Formato GeoJSON: `{ "id": "1", "tipo": "Calle Inundada", "descripcion": "...", "ciudad": "Machala", "urgencia": "ALTO", "ubicacion": { "type": "Point", "coordinates": [-79.9554, -3.2586] }, "fecha": "..." }`

4. `POST /api/ecuador/reportes`
   - Recibe `{ "tipo": "...", "descripcion": "...", "ciudad": "...", "urgencia": "ALTO|MEDIO|BAJO", "lat": -3.25, "lng": -79.95 }` y lo guarda en MongoDB GeoJSON (`[lng, lat]`).

5. `POST /api/ecuador/alerta-ia`
   - Recibe `{ "ciudad": "Machala", "lluvia_mm": 45, "caudal_rio_m3s": 210, "riesgo_ml": "ALTO", "amenaza": "Inundación Urbana" }` y devuelve `{ "boletin": "..." }`.
