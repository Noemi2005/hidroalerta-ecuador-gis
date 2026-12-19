---
inclusion: always
---

# Producto: HidroAlerta Ecuador GIS

## Qué es
Plataforma de alerta temprana de inundaciones y deslizamientos para Ecuador. Combina datos meteorológicos e hidrológicos reales (Open-Meteo) con un modelo de Machine Learning y reportes ciudadanos geolocalizados.

## Por qué existe
Las lluvias intensas causan inundaciones urbanas en la Costa y deslaves en Sierra y Amazonía. La población necesita saber el riesgo de su cantón y poder reportar emergencias cercanas.

## Reglas de producto
- El riesgo se clasifica solo como `BAJO`, `MEDIO` o `ALTO`. Un vocabulario único evita ambigüedad entre backend y frontend.
- En Costa la amenaza es `Inundación Urbana`. En Sierra y Amazonía es `Deslizamiento/Deslave`. Cada región tiene un peligro dominante distinto.
- La demo nunca debe fallar: si una fuente externa (MongoDB, Gemini, Groq, Open-Meteo) no responde, el sistema usa un respaldo local.
- Las coordenadas GeoJSON siempre van en orden `[lng, lat]`.
- Los textos de cara al usuario van en español.
