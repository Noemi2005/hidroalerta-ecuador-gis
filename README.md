# HidroAlerta Ecuador GIS

Alerta temprana de inundaciones y deslizamientos para 28 cantones de Ecuador. Combina datos reales de Open-Meteo, un modelo de Machine Learning (RandomForest) y reportes ciudadanos geolocalizados en MongoDB.

Este repositorio contiene por ahora el **backend** (`backend/`). El frontend se agregará en `frontend/`.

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

### Despliegue en Render

Web Service con raíz `backend/`, build `pip install -r requirements.txt` y comando de inicio `uvicorn main:app --host 0.0.0.0 --port $PORT`.

## Cómo usamos Kiro

- **Specs (SDD):** la funcionalidad del backend está en `.kiro/specs/backend-ml-geoespacial/` con `requirements.md` (criterios en notación EARS), `design.md` y `tasks.md`. El código se escribió siguiendo esas tareas y se marcaron como hechas al pasar las pruebas.
- **Steering:** `.kiro/steering/product.md` (reglas de producto), `tech.md` (stack y por qué) y `api-contract.md` (contrato de API compartido por backend y frontend). Los tres usan `inclusion: always`.
- **Skills:** `.kiro/skills/auditoria-kirothon/SKILL.md` audita el repositorio contra las reglas de la Kirothon antes de entregar.
- **Hooks, MCP y Powers:** todavía no los usamos en este repositorio.

## Supuestos

- El dataset de entrenamiento es sintético, calibrado con reglas hidrometeorológicas simples, porque no hay un histórico etiquetado público. La precisión en prueba (~0.92) mide qué tan bien aprende esas reglas, no el riesgo real.
- Si Open-Meteo no responde, la API devuelve datos de respaldo y lo indica en el campo `fuente` (`open-meteo` o `respaldo`).
