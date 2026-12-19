---
name: auditar-gis-movil
description: Audita el geovisor de frontend/ en móvil y escritorio. Verifica mapa a 100vh sin scroll de página, controles táctiles de mínimo 40×40 px, panel lateral como cajón en móvil, contraste legible y ausencia de secretos en el código.
---

# Auditoría GIS móvil — HidroAlerta Ecuador

Ejecuta esta skill antes de cada entrega que toque `frontend/`. Reporta cada punto como `OK` o `FALLA` con archivo y línea, y corrige lo que falle.

## 1. Mapa a 100vh sin scroll de página
- `html`, `body` y el contenedor raíz usan `height: 100%`/`100dvh` y `overflow: hidden` en `frontend/src/styles.css`.
- Ningún elemento de primer nivel usa `100vh` más margen o padding sin `box-sizing: border-box`.
- Prueba en el navegador (320, 390, 768 y 1366 px de ancho): `document.documentElement.scrollHeight <= window.innerHeight` y `scrollWidth <= innerWidth`.
- El mapa Leaflet llena el área entre la barra superior y la barra de estado (28 px). La barra superior mide 64 px en escritorio y 108 px en móvil, donde se divide en dos filas (menú, logo y acciones arriba; filtros abajo).

## 2. Controles táctiles de mínimo 40×40 px
- En `@media (max-width: 920px)` o `(pointer: coarse)` todos los `button`, `input`, `select`, casillas y controles flotantes miden al menos 40×40 px.
- Revisa con `getBoundingClientRect()` en 390 px de ancho todos los elementos `button, a, input, select, [role=button]` visibles. Lista los menores a 40 px.

## 3. Panel lateral como cajón en móvil
- A ≤ 920 px el panel es `position: fixed`, ancho `min(88vw, 340px)`, con `transform` y transición de .22 s.
- Existe botón de menú visible y un fondo `rgba(0,0,0,.5)` que cierra el cajón al tocarlo.
- A > 920 px el panel mide 330 px y es fijo.

## 4. Contraste legible
- Texto `--ink` (#EDE9F5) y `--muted` (#9A92AB) sobre `--card` (#17131F) y `--bg` (#0E0B14) con relación ≥ 4.5:1. Texto blanco sobre `--brand` (#9046FF) ≥ 3:1 para texto en negrita de 12.5 px o más.
- Los colores de riesgo se usan solo como acentos, nunca como fondo grande de texto pequeño.

## 5. Sin secretos en el código
- Busca en `frontend/src`, `frontend/*.json` y `.kiro/`: `api[_-]?key`, `secret`, `token`, `password`, `AIza`, `gsk_`, `mongodb(\+srv)?://[^ ]*:[^ ]*@`.
- `environment.ts` y `environment.prod.ts` solo contienen la URL base de la API.
- `.env` está en `.gitignore`.

## 6. Contrato y diseño
- Los endpoints llamados en `frontend/src/app/services/api.service.ts` existen en `.kiro/steering/api-contract.md`, con los mismos campos.
- Las coordenadas GeoJSON se leen como `[lng, lat]`.
- Los colores y las medidas coinciden con `.kiro/steering/design-system.md`.

## Formato de salida
1. **Estado general:** `LISTO` o `FALTAN AJUSTES`.
2. **Tabla** de los 6 bloques con `OK`/`FALLA` y evidencia.
3. **Correcciones aplicadas** o pendientes.
