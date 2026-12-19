# Implementation Plan: controles-interactivos-geovisor

## Overview

Se implementa en TypeScript sobre el frontend Angular/Ionic existente. Primero la lógica pura y su prueba, luego el estado, los componentes nuevos, la integración con el mapa y la verificación final. No se reemplazan componentes ni estilos previos.

## Tasks

- [x] 1. Preparar herramientas de prueba y lógica pura
  - [x] 1.1 Agregar `vitest`, `jsdom` y `fast-check` como devDependencies de `frontend/` y un script `test:unit` que ejecute `vitest run`
    - _Requirements: 9.2_
  - [x] 1.2 Crear `frontend/src/app/logica-controles.ts` con `HORIZONTES`, `REGIONES_UI`, `calcularKpis`, `sugerencias`, `filtrarPuntos`, `etiquetaRegion`, `lluviaProyectada`, `proyectar` y `maxProyectado`
    - _Requirements: 5.10, 3.2, 3.3, 3.4, 3.6, 4.1, 4.2, 5.3, 5.4, 5.5, 5.7, 7.2, 7.5, 7.6, 7.9, 7.11, 7.13_
  - [x] 1.3 Escribir property test de KPIs consistentes con los datos
    - **Property 1: KPIs consistentes con los datos**
    - **Validates: Requirements 3.2, 3.3, 3.4, 3.7**
  - [x] 1.4 Escribir property test de sugerencias válidas y acotadas
    - **Property 2: Sugerencias válidas y acotadas**
    - **Validates: Requirements 4.1, 4.2**
  - [x] 1.5 Escribir property test de filtro combinado
    - **Property 3: Filtro combinado equivale a la intersección**
    - **Validates: Requirements 5.3, 5.4, 5.7**
  - [x] 1.6 Escribir property test de quitar un filtro
    - **Property 4: Quitar un filtro restaura la lista**
    - **Validates: Requirements 5.6**
  - [x] 1.7 Escribir property test de valor proyectado
    - **Property 5: Valor proyectado**
    - **Validates: Requirements 7.5, 7.6**
  - [x] 1.8 Escribir property test de que la proyección solo cambia la lluvia
    - **Property 6: La proyección solo cambia la lluvia**
    - **Validates: Requirements 7.13**
  - [x] 1.9 Escribir property test de máximo proyectado
    - **Property 7: Máximo proyectado**
    - **Validates: Requirements 7.11**
  - [x] 1.10 Escribir pruebas de casos límite: lista vacía en KPIs y sugerencias, pronóstico vacío o corto, consulta sin coincidencias
    - _Requirements: 3.6, 4.7, 7.9, 9.6_

- [x] 2. Checkpoint: lógica pura
  - Ejecutar `npm run test:unit` en `frontend/` y confirmar que todas las pruebas pasan.

- [x] 3. Ampliar EstadoService
  - [x] 3.1 Agregar `horizonteH`, `mostrarMarcadores`, `kpis` y `puntosProyectados` en `estado.service.ts`
    - _Requirements: 3.5, 3.7, 6.2, 6.3, 7.3, 7.10_
  - [x] 3.2 Agregar `fijarFiltroUnico` y `valorFiltroUnico` sobre `filtros`, con la región Galápagos mapeada a `Insular`
    - _Requirements: 5.5, 5.6, 5.8_
  - [x] 3.3 Escribir pruebas de ejemplo del servicio: filtros compartidos con los menús, `cargarClima(true)` y `cargarClima(false)` con API simulada, conservación de puntos y de horizonte ante fallo o recarga
    - _Requirements: 5.8, 7.10, 8.2, 8.3, 8.5, 8.7_

- [x] 4. Componente PanelControles
  - [x] 4.1 Crear `components/panel-controles.ts` con las tres Tarjeta_KPI y el estado vacío "—"
    - _Requirements: 3.1, 3.5, 3.6, 9.6_
  - [x] 4.2 Agregar el Buscador con autocompletado, lista `role="listbox"`, teclado (flechas, Enter, Escape), mensaje "Sin resultados" y llamada a `estado.seleccionar('punto', id)`
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.7, 4.8, 4.9, 4.10_
  - [x] 4.3 Agregar Filtro_Region y Filtro_Riesgo como pastillas con `aria-pressed`
    - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.6, 5.7, 5.9_
  - [x] 4.4 Agregar los tres Interruptor_Capa con `role="switch"` y `aria-checked`, conectados a `RadarService`, `mostrarMarcadores` y `mostrarReportes`
    - _Requirements: 6.1, 6.4, 6.5, 6.6, 6.7, 6.8_
  - [x] 4.5 Agregar Boton_Simular rojo y Boton_Real con indicador de carga y estado deshabilitado
    - _Requirements: 8.1, 8.2, 8.4, 8.5, 8.6, 8.9_
  - [x] 4.6 Escribir pruebas de ejemplo del componente: KPIs, opciones de filtros, atributos aria, textos de los botones de demo, navegación con teclado y llamadas a servicios
    - _Requirements: 3.1, 4.4, 4.6, 5.1, 5.2, 6.1, 6.8, 8.1, 8.4_

- [x] 5. Componente BarraTiempo
  - [x] 5.1 Crear `components/barra-tiempo.ts` con slider de 6 pasos, etiquetas clicables, indicador "Proyección +Nh", máximo proyectado y `aria-valuetext`
    - _Requirements: 7.1, 7.2, 7.3, 7.4, 7.8, 7.11, 7.12_
  - [x] 5.2 Escribir pruebas de ejemplo: horizonte inicial, cambio por slider y por etiqueta, indicador visible solo con horizonte mayor que 0
    - _Requirements: 7.2, 7.3, 7.4, 7.8_

- [x] 6. Integración con mapa y estructura de la aplicación
  - [x] 6.1 Modificar `MapaGeovisor`: marcadores según `mostrarMarcadores` y capa de lluvia alimentada por `puntosProyectados`
    - _Requirements: 6.2, 6.3, 7.7_
  - [x] 6.2 Modificar `App`: señal `esMovil`, `ion-modal` con breakpoints 0.25, 0.5 y 0.9, botón de menú hacia 0.9, bajada a 0.25 al seleccionar, y `app-barra-tiempo` dentro del mapa
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 7.1_
  - [x] 6.3 Modificar `FiltroDesplegable` para mostrar "Galápagos" en lugar de `Insular` con `etiquetaRegion`, sin cambiar el valor guardado en `filtros`
    - _Requirements: 5.5, 5.10_
  - [x] 6.4 Modificar `PanelLateral`: retirar el buscador interno y conservar pestañas y listas
    - _Requirements: 1.4, 4.1_
  - [x] 6.5 Agregar el bloque de estilos nuevos en `styles.css`: panel flotante de 360 px con glassmorphism, tarjetas KPI, pastillas, interruptores, barra de tiempo, botón rojo, desplazamiento de leyenda y radar, y tamaños táctiles de 40×40 px
    - _Requirements: 1.1, 1.2, 1.3, 2.3, 2.6, 7.1, 8.9, 9.2_
  - [x] 6.6 Verificar que no hay secretos ni endpoints fuera del contrato en los archivos nuevos o modificados
    - _Requirements: 9.1, 9.3, 9.4, 9.5_

- [x] 7. Checkpoint: compilación y pruebas
  - Ejecutar `npm run test:unit` y `npx ng build` en `frontend/` sin errores.

- [ ] 8. Verificación y entrega
  - [x] 8.1 Verificar en navegador: panel de 360 px, sin scroll de página, vuelo al elegir sugerencia, proyección con el slider, demo de simulación y regreso a datos reales
    - _Requirements: 1.1, 1.3, 4.5, 7.7, 8.3_
  - [x] 8.2 Ejecutar la skill `auditar-gis-movil` y corregir hallazgos de tamaños táctiles, contraste y secretos
    - _Requirements: 2.3, 2.6_
  - [-] 8.3 Actualizar `README.md` con los controles nuevos y confirmar con commits `feat:` en español
    - _Requirements: 9.2_

## Notes

- Cada property test debe correr al menos 100 iteraciones con `fast-check` y llevar la etiqueta `Feature: controles-interactivos-geovisor, Property N`.
- Las tareas se marcan como hechas solo cuando el código y sus pruebas lo cumplen.

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1"] },
    { "id": 1, "tasks": ["1.2"] },
    { "id": 2, "tasks": ["1.3", "1.4", "1.5", "1.6", "1.7", "1.8", "1.9", "1.10", "3.1", "3.2"] },
    { "id": 3, "tasks": ["2", "3.3", "4.1", "5.1"] },
    { "id": 4, "tasks": ["4.2", "4.3", "4.4", "4.5", "5.2"] },
    { "id": 5, "tasks": ["4.6", "6.1", "6.2", "6.3", "6.4"] },
    { "id": 6, "tasks": ["6.5", "6.6"] },
    { "id": 7, "tasks": ["7"] },
    { "id": 8, "tasks": ["8.1", "8.2"] },
    { "id": 9, "tasks": ["8.3"] }
  ]
}
```

