# Documento de Diseño: backend-ml-geoespacial

## Arquitectura

```
backend/
  main.py               # App FastAPI, CORS, rutas
  cantones.py           # 28 cantones (id, nombre, provincia, region, lat, lng)
  entrenar_modelo.py    # Genera dataset_ecuador.csv y modelo_riesgo.pkl
  modelo.py             # Carga del modelo y predicción de riesgo/amenaza
  clima.py              # Cliente Open-Meteo (HTTPX) + respaldo + simulación
  reportes.py           # Repositorio de reportes: MongoDB 2dsphere / memoria
  alerta.py             # Boletín: Gemini -> Groq -> reglas
  requirements.txt
  tests/                # pytest
```

## Flujo de datos
1. `clima.py` consulta Open-Meteo Forecast (`precipitation`, `temperature_2m`, `precipitation_probability`, horario 48 h) y Flood API (`river_discharge`) en lote, con las listas de latitudes y longitudes de los 28 cantones.
2. `modelo.py` recibe `lluvia_mm`, `prob_lluvia`, `caudal_rio_m3s`, `lluvia_48h` (suma) y `region`, y devuelve `BAJO|MEDIO|ALTO`.
3. `main.py` arma `{modo, resumen, puntos}` según `api-contract.md`.

## Decisiones técnicas
| Decisión | Razón |
|---|---|
| Una sola llamada en lote a Open-Meteo (coordenadas separadas por coma) | Evita 28 peticiones y límites de tasa. |
| Respaldo calibrado si Open-Meteo falla | Requisito 1.3: la demo no puede caer. |
| Modelo entrenado sobre dataset sintético calibrado con reglas hidrometeorológicas | No hay histórico etiquetado disponible. Es un supuesto declarado. |
| Región como variable numérica (0 Costa, 1 Sierra, 2 Amazonía, 3 Insular) | RandomForest exige entradas numéricas. |
| Amenaza derivada de la región, no del modelo | Requisitos 2.3 y 2.4 la definen por región. |
| Repositorio de reportes con dos implementaciones (Mongo y memoria) | Respaldo transparente (Requisito 4.6). |
| Haversine en memoria; `$nearSphere` con `$maxDistance` en metros en Mongo | Mismo resultado en ambos caminos. |
| Los proveedores de IA se llaman con HTTPX y timeout corto | Sin SDK extra, y el respaldo por reglas responde rápido. |

## Modelo de datos

### Punto (respuesta)
`id, nombre, provincia, region, lat, lng, lluvia_mm, prob_lluvia, temp, caudal_rio_m3s, riesgo_ml, amenaza, pronostico_48h[48]`

### Reporte (colección `reportes_ciudadanos`)
```
{ _id, tipo, descripcion, ciudad, urgencia: "ALTO|MEDIO|BAJO",
  ubicacion: { type: "Point", coordinates: [lng, lat] }, fecha: ISO-8601 }
```
Índice: `ubicacion` con `2dsphere`.

### Dataset (`dataset_ecuador.csv`, 1500 filas)
`region, lluvia_mm, prob_lluvia, caudal_rio_m3s, lluvia_48h, riesgo`

## Manejo de errores
- Open-Meteo: excepción o timeout, uso de respaldo.
- Mongo: sin URI o fallo de conexión, uso de memoria (se decide al iniciar y se reevalúa si una operación falla).
- IA: cualquier excepción, boletín por reglas.
- Entradas inválidas: HTTP 422 por validación Pydantic.

## Estrategia de pruebas
pytest con `TestClient`: forma de las respuestas, 28 puntos, simulación con riesgo ALTO en las ciudades inyectadas, filtro por radio, validación 422, boletín por reglas sin claves, y reglas del modelo (amenaza por región).
