# HidroAlerta Ecuador GIS

Alerta temprana de inundaciones y deslizamientos para 28 cantones de Ecuador. Combina datos reales de Open-Meteo, un modelo de Machine Learning (RandomForest) y reportes ciudadanos geolocalizados en MongoDB.

## Demo en línea

| Parte | URL |
|---|---|
| Frontend (geovisor) | https://hidroalerta-ecuador.onrender.com/ |
| API (backend) | https://hidroalerta-ecuador-api.onrender.com |
| Documentación de la API | https://hidroalerta-ecuador-api.onrender.com/docs |
| Estado de la API | https://hidroalerta-ecuador-api.onrender.com/health |

> Están en el plan gratuito de Render: tras 15 minutos sin uso la API se duerme y la primera carga puede tardar de 30 a 60 segundos.

## Estructura

- `backend/`: API en Python (FastAPI, Scikit-learn, MongoDB).
- `frontend/`: geovisor en Ionic + Angular, Leaflet y Chart.js.
- `.kiro/`: specs, steering, hooks y skills del proyecto.

## Ejecutar en local (backend)

Requisitos: Python 3.11 o superior. MongoDB y las claves de IA son opcionales.

```bash
cd backend
python -m venv .venv
# Windows:  .venv\Scripts\activate      Linux/Mac:  source .venv/bin/activate
pip install -r requirements.txt

# (Opcional) variables de entorno
cp .env.example .env        # completa MONGODB_URI, GEMINI_API_KEY o GROQ_API_KEY

python entrenar_modelo.py   # genera dataset_ecuador.csv y modelo_riesgo.pkl (también se entrena solo si falta)
uvicorn main:app --reload --port 8000
```

Documentación interactiva: http://localhost:8000/docs

### Pruebas

```bash
cd backend
python -m pytest -q
```

### Variables de entorno

| Variable | Obligatoria | Efecto si falta |
|---|---|---|
| `MONGODB_URI` | No | Los reportes se guardan en memoria (5 reportes precargados). |
| `GEMINI_API_KEY` / `GROQ_API_KEY` | No | El boletín se genera por reglas. |

### Endpoints

Definidos en [`.kiro/steering/api-contract.md`](.kiro/steering/api-contract.md): `GET /api/ecuador/clima`, `GET /api/ecuador/simular-tormenta`, `GET /api/ecuador/reportes`, `GET /api/ecuador/reportes/cercanos`, `POST /api/ecuador/reportes`, `POST /api/ecuador/alerta-ia`.

## Ejecutar en local (frontend)

Requisitos: Node.js 22 o superior y el backend corriendo en el puerto 8000.

```bash
cd frontend
npm install
npm start            # abre http://localhost:4200
```

En local el frontend usa `http://localhost:8000` (`src/environments/environment.ts`). En producción usa la API de Render (`environment.prod.ts`).

## Despliegue en Render

**Backend (Web Service):** Root Directory `backend`, Build Command `pip install -r requirements.txt`, Start Command `uvicorn main:app --host 0.0.0.0 --port $PORT`, Health Check Path `/health`. Variables de entorno: `MONGODB_URI`, `MONGODB_DB`, `GEMINI_API_KEY`, `GEMINI_MODEL`, `GROQ_API_KEY` y `PYTHON_VERSION=3.12.8`.

**Frontend (Static Site):** Root Directory `frontend`, Build Command `npm install && npm run build`, Publish Directory `dist/frontend/browser`, variable `NODE_VERSION=24` y una regla Rewrite de `/*` a `/index.html`.

## Controles interactivos del geovisor (frontend)

El geovisor (`frontend/`) incluye un panel de controles flotante de 360 px sobre el mapa. En pantallas móviles se muestra como hoja inferior.

- **KPIs en vivo:** cantón más lluvioso ahora, alertas rojas activas y precipitación máxima, calculados con los datos cargados.
- **Buscador con autocompletado:** busca cantones y provincias mientras se escribe.
- **Filtros:** Región (Costa, Sierra, Amazonía y Galápagos; en la API Galápagos es `Insular`) y Riesgo (`BAJO`, `MEDIO`, `ALTO`).
- **Capas:** interruptores para Radar RainViewer, Marcadores ML y Reportes Ciudadanos.
- **Línea de tiempo +48h:** elige el horizonte de proyección de lluvia, de "Ahora" a +48 h, usando `pronostico_48h`.
- **Simular Fenómeno El Niño / Tormenta Extrema:** carga `/api/ecuador/simular-tormenta` (modo `SIMULACION`).
- **Datos Reales en Vivo:** vuelve a `/api/ecuador/clima` (modo `REAL`).

### Pruebas del frontend

La lógica de los controles (filtros, búsqueda, KPIs, línea de tiempo) tiene pruebas con Vitest.

```bash
cd frontend
npm install
npm run test:unit
```

## Cómo usamos Kiro

### Por qué elegimos Kiro

Somos un equipo de tres personas (backend, frontend y despliegue) con pocas horas para entregar. Los riesgos más probables eran dos: que backend y frontend no coincidieran en nombres de campos y endpoints, y que un asistente de IA inventara decisiones que nadie había acordado. Kiro nos dio una forma de escribir primero **qué** debe hacer el sistema, dejarlo en archivos versionados dentro del repositorio y pedirle a la IA que implemente solo eso. Cada función de Kiro que usamos resuelve un problema concreto:

| Función de Kiro | Qué hicimos | Qué problema resolvió |
|---|---|---|
| **Specs (SDD)** | Una spec por módulo en `.kiro/specs/`, con `requirements.md`, `design.md` y `tasks.md`. | Acordar el comportamiento antes de programar y poder comprobarlo después. |
| **Steering** | Cuatro archivos en `.kiro/steering/` con `inclusion: always`. | La IA conoce las reglas del proyecto en cada sesión sin repetirlas. |
| **Hooks** | Dos hooks de tipo `command`: compilar el frontend y correr las pruebas del backend al guardar. | Detectar errores de compilación al instante, sin gastar créditos de IA. |
| **Skills** | Dos skills: `auditoria-kirothon` y `auditar-gis-movil`. | Revisar el cumplimiento de la Kirothon y la calidad del geovisor en móvil antes de entregar. |

### Specs (desarrollo guiado por especificaciones)

- **`backend-ml-geoespacial`:** 6 requisitos con 27 criterios de aceptación escritos en notación EARS (`CUANDO [evento] EL SISTEMA DEBE [comportamiento]`), un `design.md` con las decisiones técnicas y un `tasks.md` con 22 tareas atómicas, todas marcadas como hechas. Cada tarea cita los requisitos que cumple.
- **Por qué EARS:** cada criterio se puede convertir en una prueba. Por ejemplo, el criterio *"CUANDO Open-Meteo no responde, EL SISTEMA DEBE devolver datos de respaldo"* terminó siendo el respaldo calibrado de `backend/clima.py`, y las pruebas de `backend/tests/test_api.py` (14 en total) lo verifican sin usar la red.
- **Qué decidimos en `design.md`:** el diseño dejó por escrito decisiones que de otro modo habrían quedado en la cabeza de alguien. Por ejemplo, una sola llamada en lote a Open-Meteo para los 28 cantones, la amenaza derivada de la región y no del modelo, y un repositorio de reportes con dos implementaciones (MongoDB y memoria) para que la demo nunca falle.
- **`geovisor-frontend`:** la spec del geovisor (requisitos en EARS, diseño y tareas) que guía el trabajo del frontend.
- **`controles-interactivos-geovisor`:** panel flotante con KPIs, buscador con autocompletado, filtros y capas, línea de tiempo de 48 h y botón de demo de tormenta extrema. Tiene 9 requisitos en EARS, 7 propiedades de corrección y 38 tareas.

### Steering

- **`product.md`:** el vocabulario del producto. Riesgo solo como `BAJO`, `MEDIO` o `ALTO`, coordenadas GeoJSON siempre `[lng, lat]` y la regla de que la demo no puede caerse si un servicio externo falla.
- **`tech.md`:** el stack y la razón de cada regla. Los secretos van solo en variables de entorno, CORS abierto para el frontend en otro dominio y commits con prefijo `feat:` o `fix:` en español.
- **`api-contract.md`:** el contrato único de endpoints y campos JSON. Backend y frontend lo comparten, así que nadie tuvo que adivinar el formato de la API del otro.
- **`design-system.md`:** la guía de diseño del geovisor. Fija los colores, la distribución sin scroll de página, los controles táctiles y las reglas de contrato del frontend. Una sola guía evita que el aspecto cambie entre componentes y mantiene el contraste legible en pantallas pequeñas.
- Los cuatro usan `inclusion: always`, por lo que Kiro los carga en cada sesión.

### Hooks

Hay dos hooks en `.kiro/hooks/`, ambos de tipo `command` (tareas deterministas que no gastan créditos de IA) y con un `matcher` preciso:

- `build-frontend-al-guardar.json`: compila el frontend cuando se guarda un `.ts` (`src/.*\.ts$`).
- `pruebas-backend-al-guardar.json`: ejecuta las 14 pruebas de pytest cuando se guarda un `.py` de `backend/` (`backend/.*\.py$`).

### Skills

Tenemos dos listas de revisión reutilizables en `.kiro/skills/`. Cada una se activa pidiéndole a Kiro que la ejecute antes de entregar.

- **`auditoria-kirothon`:** audita todo el repositorio contra las reglas de la Kirothon. Comprueba que `.kiro/` no esté ignorada por Git, que cada spec tenga sus tres archivos, que los hooks sean de tipo `command`, que no haya secretos y que el README explique cómo ejecutar el proyecto.
- **`auditar-gis-movil`:** audita el geovisor de `frontend/` en móvil y escritorio. Revisa que el mapa ocupe la pantalla sin scroll de página, que los controles táctiles midan al menos 40×40 px, que el panel lateral sea un cajón en móvil, que el contraste sea legible y que no haya secretos en el código del frontend.

### MCP y Powers

No los usamos en este repositorio.

### Qué ganamos con Kiro

- **Un contrato compartido:** backend y frontend se construyeron contra el mismo `api-contract.md`.
- **Trazabilidad:** cada tarea apunta a un requisito y cada requisito importante tiene una prueba que lo comprueba.
- **Menos retrabajo:** las reglas viven en steering y no hubo que repetirlas en cada conversación.
- **Un historial del razonamiento:** `design.md` explica por qué se tomó cada decisión técnica, no solo qué se hizo.

## Funciones del geovisor

- **Riesgo por cantón:** 28 cantones de las 4 regiones, con color según el riesgo `BAJO`, `MEDIO` o `ALTO` calculado por el modelo de Machine Learning. Los marcadores en riesgo `ALTO` tienen un pulso.
- **Efecto de lluvia sobre el mapa:** cada cantón con lluvia mayor a 0 muestra gotas animadas sobre un canvas, dentro de una zona circular con un velo azulado de borde difuminado. La intensidad depende de `lluvia_mm`:

  | Lluvia (mm/h) | Intensidad | Efecto |
  |---|---|---|
  | menor a 2.5 | Llovizna | pocas gotas, cortas y lentas |
  | de 2.5 a 10 | Moderada | más gotas |
  | de 10 a 30 | Fuerte | gotas largas y rápidas |
  | mayor a 30 | Torrencial | máxima densidad, longitud y velocidad |

  La zona sigue al mapa al hacer zoom o moverlo, y su radio crece con el zoom. El total de gotas está limitado a 1500 para no ralentizar el equipo, y la animación se pausa cuando la pestaña queda oculta. El botón "Lluvia en el mapa" lo activa o lo apaga (viene activo) y se actualiza con cada refresco de `/clima`.
- **Simular tormenta:** el botón carga `/simular-tormenta`, con lluvia mayor a 55 mm/h y crecida de ríos en Machala, Río Jubones, Guayaquil, Quito y Tena. En ese modo Machala, Río Jubones, Quito y Tena se dibujan con lluvia torrencial.
- **Pronóstico de 48 horas:** al tocar un cantón se abre una ventana con la lluvia, el caudal del río, la amenaza y un gráfico del pronóstico.
- **Radar de lluvia:** capa de RainViewer con botón de Play/Pausa y barra de tiempo.
- **Reportes ciudadanos:** se pueden crear y ver en el mapa y en una lista, y la función "Alertas cerca de mí (GPS)" muestra los de un radio de 15 km.
- **Alertas con IA:** boletín por cantón generado por Gemini o Groq, con respaldo por reglas.
- **Filtros, mapa base y móvil:** filtros por región, riesgo y amenaza, mapa oscuro o satelital, y un panel lateral que en el teléfono se convierte en un cajón.

## Capturas

| Vista | Captura |
|---|---|
| Geovisor con el riesgo de los 28 cantones y su listado | ![Geovisor con mapa y listado de cantones](docs/capturas/01-geovisor-mapa.png) |
| Detalle de un cantón: lluvia, caudal del río, amenaza y pronóstico de 48 horas | ![Ventana emergente con el pronóstico de 48 horas](docs/capturas/02-popup-pronostico-48h.png) |
| Reportes ciudadanos geolocalizados | ![Pestaña de reportes ciudadanos](docs/capturas/03-reportes-ciudadanos.png) |
| Boletín de alerta generado con IA | ![Pestaña de alertas con boletín de IA](docs/capturas/04-alertas-ia.png) |
| Mapa base satelital | ![Vista satelital del geovisor](docs/capturas/05-vista-satelital.png) |

## Supuestos

- El dataset de entrenamiento es sintético, calibrado con reglas hidrometeorológicas simples, porque no hay un histórico etiquetado público. La precisión en prueba (~0.92) mide qué tan bien aprende esas reglas, no el riesgo real.
- Si Open-Meteo no responde, la API devuelve datos de respaldo y lo indica en el campo `fuente` (`open-meteo` o `respaldo`).
