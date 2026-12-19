# Documento de Requisitos: backend-ml-geoespacial

## Introducción
Backend de HidroAlerta Ecuador GIS: consulta datos reales de 28 cantones, clasifica el riesgo con Machine Learning, gestiona reportes ciudadanos geoespaciales y genera boletines de alerta. Debe seguir el contrato de `.kiro/steering/api-contract.md`.

## Glosario
- **Sistema**: el backend FastAPI en `backend/`.
- **Punto**: un cantón con coordenadas, clima, riesgo y amenaza.
- **Reporte**: emergencia ciudadana en formato GeoJSON Point `[lng, lat]`.

## Requisitos

### Requisito 1: Clima real por cantón
**Historia de usuario:** Como ciudadano, quiero ver el clima y el caudal actual de mi cantón, para saber si hay peligro.

#### Criterios de aceptación
1. CUANDO un cliente solicita `GET /api/ecuador/clima`, EL SISTEMA DEBE devolver `modo: "REAL"`, un `resumen` y una lista `puntos` con 28 cantones de las 4 regiones.
2. CUANDO el sistema consulta Open-Meteo, EL SISTEMA DEBE obtener precipitación actual, probabilidad de lluvia, temperatura, pronóstico horario de 48 horas y `river_discharge` en m³/s.
3. CUANDO Open-Meteo no responde o falla, EL SISTEMA DEBE devolver datos de respaldo calibrados y no un error HTTP.
4. CUANDO se arma la respuesta, EL SISTEMA DEBE incluir en cada punto los campos `id`, `nombre`, `provincia`, `region`, `lat`, `lng`, `lluvia_mm`, `prob_lluvia`, `temp`, `caudal_rio_m3s`, `riesgo_ml`, `amenaza` y `pronostico_48h`.
5. CUANDO se arma el `resumen`, EL SISTEMA DEBE incluir `ciudad_mas_lluviosa`, `max_mm` y `alertas_altas` (cantidad de puntos con riesgo ALTO).

### Requisito 2: Predicción de riesgo con ML
**Historia de usuario:** Como analista, quiero un riesgo calculado por un modelo entrenado, para tener una clasificación consistente.

#### Criterios de aceptación
1. CUANDO se ejecuta `entrenar_modelo.py`, EL SISTEMA DEBE generar `dataset_ecuador.csv` con 1500 registros y guardar un `RandomForestClassifier` en `modelo_riesgo.pkl`.
2. CUANDO el modelo clasifica un punto, EL SISTEMA DEBE devolver `BAJO`, `MEDIO` o `ALTO`.
3. CUANDO la región de un punto es Costa, EL SISTEMA DEBE asignar la amenaza `Inundación Urbana`.
4. CUANDO la región de un punto es Sierra o Amazonía, EL SISTEMA DEBE asignar la amenaza `Deslizamiento/Deslave`.
5. CUANDO `modelo_riesgo.pkl` no existe al iniciar, EL SISTEMA DEBE entrenarlo automáticamente.

### Requisito 3: Simulación de tormenta
**Historia de usuario:** Como presentador de la demo, quiero simular una tormenta, para mostrar el sistema en alerta máxima.

#### Criterios de aceptación
1. CUANDO un cliente solicita `GET /api/ecuador/simular-tormenta`, EL SISTEMA DEBE devolver el mismo formato de `/clima` con `modo: "SIMULACION"`.
2. CUANDO se simula la tormenta, EL SISTEMA DEBE inyectar lluvia mayor a 55 mm/h y crecida de río en Machala, Río Jubones, Guayaquil, Quito y Tena.
3. CUANDO se simula la tormenta, EL SISTEMA DEBE recalcular `riesgo_ml` con el modelo para los puntos modificados.

### Requisito 4: Reportes ciudadanos geoespaciales
**Historia de usuario:** Como ciudadano, quiero reportar y consultar emergencias cercanas, para ayudar y ser ayudado.

#### Criterios de aceptación
1. CUANDO el sistema inicia con `MONGODB_URI` válida, EL SISTEMA DEBE crear el índice `2dsphere` en `reportes_ciudadanos.ubicacion`.
2. CUANDO un cliente envía `POST /api/ecuador/reportes` con `tipo`, `descripcion`, `ciudad`, `urgencia`, `lat` y `lng`, EL SISTEMA DEBE guardar el reporte con `ubicacion` como GeoJSON Point `[lng, lat]` y devolverlo con `id` y `fecha`.
3. CUANDO `urgencia` no es `ALTO`, `MEDIO` o `BAJO`, o las coordenadas están fuera de rango, EL SISTEMA DEBE responder HTTP 422.
4. CUANDO un cliente solicita `GET /api/ecuador/reportes`, EL SISTEMA DEBE devolver la lista de reportes.
5. CUANDO un cliente solicita `GET /api/ecuador/reportes/cercanos` con `lat`, `lng` y `radio_km`, EL SISTEMA DEBE devolver solo los reportes dentro del radio, usando `$nearSphere` en MongoDB.
6. CUANDO `MONGODB_URI` no está definida o la conexión falla, EL SISTEMA DEBE usar una lista en memoria precargada con 5 reportes reales de Ecuador.
7. CUANDO se usa el respaldo en memoria, EL SISTEMA DEBE calcular la distancia con la fórmula de Haversine y aplicar el mismo filtro de radio.

### Requisito 5: Boletín de alerta con IA
**Historia de usuario:** Como ciudadano, quiero un boletín claro sobre mi ciudad, para saber cómo actuar.

#### Criterios de aceptación
1. CUANDO un cliente envía `POST /api/ecuador/alerta-ia` con `ciudad`, `lluvia_mm`, `caudal_rio_m3s`, `riesgo_ml` y `amenaza`, EL SISTEMA DEBE devolver `{ "boletin": "..." }`.
2. CUANDO existe `GEMINI_API_KEY`, EL SISTEMA DEBE intentar generar el boletín con Gemini.
3. CUANDO no existe Gemini pero existe `GROQ_API_KEY`, EL SISTEMA DEBE intentar generar el boletín con Groq.
4. CUANDO no hay claves o el proveedor falla, EL SISTEMA DEBE generar el boletín por reglas según el nivel de riesgo y nunca devolver error.

### Requisito 6: Despliegue
**Historia de usuario:** Como equipo, queremos desplegar en Render sin cambios, para entregar a tiempo.

#### Criterios de aceptación
1. CUANDO un navegador de otro origen llama a la API, EL SISTEMA DEBE responder con CORS habilitado.
2. CUANDO se ejecuta `uvicorn main:app --host 0.0.0.0 --port $PORT`, EL SISTEMA DEBE iniciar con las dependencias de `requirements.txt`.
3. CUANDO el repositorio es público, EL SISTEMA DEBE mantener los secretos fuera del código y leerlos solo de variables de entorno.
