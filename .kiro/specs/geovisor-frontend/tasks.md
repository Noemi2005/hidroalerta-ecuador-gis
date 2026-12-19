# Implementation Plan: geovisor-frontend

## Overview
Plan de implementación del módulo `geovisor-frontend`. Cada tarea cita los requisitos que cumple y se marca como hecha solo cuando el código y sus pruebas lo cumplen.

## Tasks
- [x] 1. Preparar proyecto frontend
  - [x] 1.1 Crear proyecto Angular standalone en `frontend/` con Ionic, Leaflet, Chart.js y Tailwind _Requisitos: 15.1_
  - [x] 1.2 Crear `environment.ts` y `environment.prod.ts` con `apiBase` y el reemplazo en `angular.json` _Requisitos: 15.1, 15.2_
  - [x] 1.3 Crear `styles.css` con tokens de color, tipografía, componentes y media queries _Requisitos: 13.1, 13.2, 13.4, 13.5, 13.6_
  - [x] 1.4 Configurar `index.html` (Inter, theme-color, Bootstrap Icons) _Requisitos: 1.2_
- [x] 2. Datos y estado
  - [x] 2.1 Crear `models.ts` con los tipos del contrato _Requisitos: 3.1, 8.1_
  - [x] 2.2 Crear `ApiService` con los 6 endpoints _Requisitos: 3.1, 4.1, 7.1, 8.1, 9.2, 10.5_
  - [x] 2.3 Crear `AvisoService` (toasts normal y de error) _Requisitos: 12.3_
  - [x] 2.4 Crear `EstadoService` (signals, filtros, orden por riesgo, carga/error) _Requisitos: 6.2, 6.3, 11.3, 11.4, 12.1_
  - [x] 2.5 Crear `RadarService` (RainViewer, fotogramas, play/pausa) _Requisitos: 5.1, 5.2, 5.3, 5.5_
- [x] 3. Mapa
  - [x] 3.1 Crear `MapaGeovisor` con vista inicial, cursor y zoom _Requisitos: 1.1, 1.3, 1.4_
  - [x] 3.2 Agregar selector de mapa base _Requisitos: 2.1, 2.2_
  - [x] 3.3 Agregar marcadores de riesgo con pulso ALTO _Requisitos: 3.1, 3.2, 3.3_
  - [x] 3.4 Agregar popup con gráfico Chart.js de 48 h _Requisitos: 3.4, 3.5, 15.3_
  - [x] 3.5 Agregar vuelo al seleccionar cantón o reporte _Requisitos: 6.4, 6.5_
  - [x] 3.6 Agregar capa de reportes con interruptor _Requisitos: 8.1, 8.2, 8.3_
  - [x] 3.7 Agregar radar con Play/Pausa y barra de tiempo _Requisitos: 5.1, 5.2, 5.3, 5.4, 5.5_
  - [x] 3.8 Agregar GPS: círculo de 15 km y lista de cercanos _Requisitos: 9.1, 9.2, 9.3, 9.4, 9.5_
  - [x] 3.9 Agregar leyenda de 192 px _Requisitos: 14.1_
  - [x] 3.10 Crear CapaLluvia (canvas de gotas por cantón, intensidades, velo, tope de 1500) _Requisitos: 16.1, 16.2, 16.3, 16.4, 16.5, 16.8, 16.9_
  - [x] 3.11 Agregar interruptor flotante Lluvia en el mapa y actualización con cada refresco de /clima _Requisitos: 16.6, 16.7_
- [x] 4. Interfaz
  - [x] 4.1 Crear `FiltroDesplegable` con buscador, casillas y contador _Requisitos: 11.1, 11.2_
  - [x] 4.2 Crear la barra superior con filtros, botón Simular tormenta, insignia y botones de ícono _Requisitos: 4.1, 4.2, 4.3, 11.1_
  - [x] 4.3 Crear `PanelLateral` con buscador y pestañas Cantones y Reportes _Requisitos: 6.1, 6.2, 6.3, 12.2, 12.4_
  - [x] 4.4 Agregar pestaña Alertas IA con boletín _Requisitos: 7.1, 7.2, 7.3_
  - [x] 4.5 Crear `ModalReporte` con validación y envío _Requisitos: 10.1, 10.2, 10.3, 10.4, 10.5, 10.6, 10.7_
  - [x] 4.6 Crear la barra de estado (`footer.statusbar` en `app.ts`) con coordenadas, zoom, modo y última actualización _Requisitos: 1.3, 1.4, 14.2_
  - [x] 4.7 Cajón móvil del panel y menú _Requisitos: 13.2, 13.3_
- [x] 5. Calidad y entrega
  - [x] 5.1 Compilar con `ng build` sin errores _Requisitos: todos_
  - [x] 5.2 Verificar en navegador (sin scroll de página, marcadores, popup) _Requisitos: 1.1, 1.2, 3.1_
  - [x] 5.3 Crear skill `auditar-gis-movil` en `.kiro/skills/` _Requisitos: 13.6_
  - [x] 5.4 Crear hook `command` de build con matcher `src/.*\.ts$`
  - [x] 5.5 Actualizar `README.md` y subir con commits `feat:` en español
  - [x] 5.6 Ejecutar la skill `auditar-gis-movil` en el navegador (320, 390, 768 y 1366 px) y corregir lo que falle _Requisitos: 13.2, 13.3, 13.6_

## Notes
- Las tareas se marcan como hechas solo cuando el código y sus pruebas lo cumplen.
- Los commits usan el prefijo `feat:` o `fix:` y el mensaje en español.

## Task Dependency Graph
```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1", "1.2", "1.3", "1.4"] },
    { "id": 1, "tasks": ["2.1", "2.2", "2.3", "2.4", "2.5"] },
    { "id": 2, "tasks": ["3.1", "3.2", "3.3", "3.4", "3.5", "3.6", "3.7", "3.8", "3.9", "3.10", "3.11"] },
    { "id": 3, "tasks": ["4.1", "4.2", "4.3", "4.4", "4.5", "4.6", "4.7"] },
    { "id": 4, "tasks": ["5.1", "5.2", "5.3", "5.4", "5.5", "5.6"] }
  ]
}
```
