# Plan de Implementación: backend-ml-geoespacial

- [x] 1. Preparar proyecto backend
  - [x] 1.1 Crear `backend/requirements.txt`, `.gitignore` y `.env.example` _Requisitos: 6.2, 6.3_
  - [x] 1.2 Crear `backend/cantones.py` con los 28 cantones _Requisitos: 1.1_
- [x] 2. Machine Learning
  - [x] 2.1 Crear `backend/entrenar_modelo.py` (dataset de 1500 filas y modelo `.pkl`) _Requisitos: 2.1_
  - [x] 2.2 Crear `backend/modelo.py` (predicción y amenaza por región, autoentrenamiento) _Requisitos: 2.2, 2.3, 2.4, 2.5_
- [x] 3. Clima
  - [x] 3.1 Crear `backend/clima.py` con cliente Open-Meteo en lote y respaldo _Requisitos: 1.2, 1.3_
  - [x] 3.2 Agregar la simulación de tormenta en `clima.py` _Requisitos: 3.2, 3.3_
- [x] 4. Reportes geoespaciales
  - [x] 4.1 Crear `backend/reportes.py` con repositorio Mongo (2dsphere, `$nearSphere`) _Requisitos: 4.1, 4.2, 4.5_
  - [x] 4.2 Agregar respaldo en memoria con 5 reportes y Haversine _Requisitos: 4.6, 4.7_
- [x] 5. Boletín IA
  - [x] 5.1 Crear `backend/alerta.py` con Gemini, Groq y reglas _Requisitos: 5.2, 5.3, 5.4_
- [x] 6. API
  - [x] 6.1 Crear `backend/main.py` con CORS y los 6 endpoints _Requisitos: 1.1, 1.4, 1.5, 3.1, 4.2, 4.3, 4.4, 5.1, 6.1_
- [x] 7. Pruebas y verificación
  - [x] 7.1 Crear pruebas pytest en `backend/tests/` _Requisitos: todos_
  - [x] 7.2 Ejecutar entrenamiento y pruebas, y verificar que pasan _Requisitos: 2.1, 6.2_
- [x] 8. Documentación y entrega
  - [x] 8.1 Crear `README.md` con ejecución local y sección "Cómo usamos Kiro"
  - [x] 8.2 Subir a GitHub con commits `feat:` en español

