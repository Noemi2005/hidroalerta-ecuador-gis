# Diseño: geovisor-frontend

## Arquitectura

Aplicación Ionic + Angular standalone (sin router, una sola vista) en `frontend/`. Un servicio de estado con signals concentra los datos. Los componentes leen señales y no se llaman entre sí.

```
App (shell: ion-app, barra superior, panel, mapa, barra de estado, modal)
 ├─ FiltroDesplegable (x3: región, riesgo, amenaza)
 ├─ PanelLateral (buscador, pestañas Cantones | Reportes | Alertas IA)
 ├─ MapaGeovisor (Leaflet: base, marcadores, reportes, radar, GPS, leyenda, controles)
 ├─ ModalReporte (formulario)
 └─ BarraEstado
Servicios: ApiService (HttpClient), EstadoService (signals), RadarService (RainViewer), AvisoService (toasts Ionic)
```

## Decisiones técnicas
| Decisión | Razón |
|---|---|
| Signals en `EstadoService` en vez de NgRx | Alcance pequeño, menos código y reactividad directa con `effect`. |
| Popups Leaflet construidos con DOM y `textContent` | Evita XSS con texto de reportes (R15.3). |
| Un solo `L.tileLayer` de radar con `setUrl` por fotograma | RainViewer limita a 100 solicitudes/IP/min. Varias capas por fotograma superarían el límite. |
| Radar con `maxNativeZoom: 7` y esquema de color 2 | Desde 2026 RainViewer limita el zoom a 7 y solo ofrece Universal Blue. Solo hay datos pasados (`radar.past`). |
| Marcadores `L.divIcon` con CSS | El pulso del riesgo ALTO se anima con CSS, sin librerías. |
| Overlay propio para el modal y toasts de `ToastController` de Ionic | El modal sigue exactamente la guía visual. Los toasts usan el componente Ionic con estilos propios. |
| Tailwind v4 vía `@tailwindcss/postcss` para el diseño de las plantillas, variables CSS para los tokens | Los tokens de `design-system.md` quedan en un solo lugar. |
| Bootstrap Icons 1.11.3 fijado e incluido en `styles` de `angular.json` | Íconos sin CDN, la demo funciona sin conexión a CDN. |

## Modelo de datos (mismos campos que `api-contract.md`)
```ts
type Riesgo = 'BAJO' | 'MEDIO' | 'ALTO';
interface PuntoClima { id; nombre; provincia; region; lat; lng; lluvia_mm; prob_lluvia; temp;
  caudal_rio_m3s; riesgo_ml: Riesgo; amenaza; pronostico_48h: number[] }
interface RespuestaClima { modo: 'REAL' | 'SIMULACION'; resumen: {...}; puntos: PuntoClima[] }
interface Reporte { id; tipo; descripcion; ciudad; urgencia: Riesgo; ubicacion: {type:'Point', coordinates:[lng,lat]}; fecha }
interface NuevoReporte { tipo; descripcion; ciudad; urgencia; lat; lng }
```

## Flujo de datos
1. `App` ejecuta `EstadoService.cargarClima()` y `cargarReportes()` al iniciar.
2. `EstadoService.puntosFiltrados` (computed) aplica filtros y buscador. `MapaGeovisor` y `PanelLateral` lo leen.
3. Seleccionar un cantón escribe `seleccionadoId`. `MapaGeovisor` reacciona con `flyTo` y abre el popup.
4. "Elegir en el mapa" activa `eligiendoUbicacion`. El siguiente clic escribe `ubicacionReporte` y reabre el modal.

## Estados de UI
Cada llamada tiene `cargando`, `error` y datos. Las listas muestran spinner, estado vacío o error con "Reintentar". Los errores de red también emiten un toast.

## Diseño adaptable
Un solo punto de quiebre principal a 920 px: el panel pasa a `position: fixed` con `transform` y un fondo semitransparente. El resto de los quiebres (1160, 760, 560) se resuelven con media queries en `styles.css`.

## Pruebas y verificación
`ng build` debe terminar sin errores. Una prueba de humo en el navegador comprueba carga del mapa, marcadores y que `document.documentElement.scrollHeight <= innerHeight`.

## Efecto de lluvia (`capa-lluvia.ts`)
- Clase `CapaLluvia` con un `<canvas>` hijo del contenedor Leaflet (`z-index: 401`, `pointer-events: none`). Se dibuja con `requestAnimationFrame`.
- Cada zona guarda sus gotas en coordenadas normalizadas dentro del círculo. La gota cae por la cuerda del círculo, así nunca sale de la zona. El viento leve desplaza la gota 0.22 px por px de caída.
- Perfiles de intensidad: llovizna (25 gotas, <2.5 mm), moderada (60), fuerte (110), torrencial (180, >30 mm o ciudad simulada en modo `SIMULACION`).
- Radio en px = radio del perfil × 2^(zoom − 7), acotado entre 30 y 700 px. El borde se difumina con un gradiente radial y con opacidad decreciente de las gotas cerca del borde.
- Tope de 1500 gotas: si la suma supera el tope, cada zona se escala con el mismo factor.
- `EstadoService.mostrarLluvia` (signal) controla el interruptor flotante. Apagada, la capa cancela el `requestAnimationFrame` y limpia el canvas.
- Usa solo `lat`, `lng`, `nombre`, `lluvia_mm` del contrato. No agrega campos.
