# Design Document

## Overview

Se agregan al geovisor existente tres bloques de interfaz: un Panel de Control (KPIs, buscador, filtros, capas, demo), una Barra de Tiempo y la conexión de ambos con el mapa. El diseño reutiliza `EstadoService`, `ApiService`, `RadarService`, `MapaGeovisor` y `CapaLluvia`. No se agregan endpoints ni campos.

Decisiones clave:

1. **Lógica pura aparte.** Los cálculos (KPIs, sugerencias, filtrado, proyección) viven en `frontend/src/app/logica-controles.ts` como funciones puras sin Angular. Así se prueban con pruebas basadas en propiedades.
2. **Estado en `EstadoService`.** Se agregan signals nuevos (`horizonteH`, `mostrarMarcadores`) y computed (`kpis`, `puntosProyectados`). Los componentes solo leen y llaman métodos, como ya hace el proyecto.
3. **Filtros compartidos.** El Filtro_Region y el Filtro_Riesgo escriben en `filtros` existente. Los menús de la barra superior siguen funcionando y quedan sincronizados.
4. **Proyección solo sobre lluvia.** La Barra_Tiempo reemplaza `lluvia_mm` por la lluvia proyectada solo para la capa de lluvia. `riesgo_ml`, marcadores, lista y KPIs usan los datos actuales, porque la API no entrega un riesgo futuro.
5. **Un solo contenido, dos contenedores.** En escritorio el Panel_Control es el `aside.panel` existente, reestilado como panel flotante de 360 px. En móvil el mismo contenido va dentro de un `ion-modal` con breakpoints. Un signal `esMovil` (`matchMedia('(max-width: 920px)')`) decide cuál se renderiza. Así no hay dos instancias a la vez.
6. **Galápagos = Insular.** El backend devuelve la región `Insular` (verificado en `backend/cantones.py` y `backend/tests/test_api.py`). El valor interno y el filtro siguen siendo `Insular`. En pantalla siempre se muestra "Galápagos" mediante la función pura `etiquetaRegion(valor)`, que también se aplica en `FiltroDesplegable` (menú de la barra superior) para que no aparezca "Insular".
7. **Sin cambios en estilos globales previos.** Los estilos nuevos se agregan en un bloque nuevo al final de `styles.css`. Solo se sobrescribe lo necesario para que el panel flote y el radar y la leyenda no choquen con la Barra_Tiempo.

## Architecture

```mermaid
flowchart LR
  subgraph UI[Componentes standalone]
    PC[PanelControles]
    BT[BarraTiempo]
    PL[PanelLateral existente]
    MG[MapaGeovisor existente]
    APP[App existente]
  end
  subgraph Estado[EstadoService]
    P[puntos]
    F[filtros]
    H[horizonteH]
    MM[mostrarMarcadores]
    K[kpis computed]
    PP[puntosProyectados computed]
    PF[puntosFiltrados computed]
  end
  L[logica-controles.ts funciones puras]
  API[ApiService]
  R[RadarService]
  PC --> Estado
  BT --> H
  APP --> PC
  APP --> PL
  APP --> BT
  K --> L
  PF --> L
  PP --> L
  MG --> PP
  MG --> PF
  MG --> MM
  PC --> R
  Estado --> API
```

Flujo de la demo: clic en Boton_Simular → `EstadoService.cargarClima(true)` → `ApiService.simularTormenta()` → `puntos`, `modo`, `resumen` se actualizan → `kpis`, `puntosFiltrados`, `puntosProyectados` se recalculan → el mapa se redibuja por sus effects existentes.

## Components and Interfaces

### `logica-controles.ts` (nuevo, funciones puras)

```ts
export const HORIZONTES = [
  { horas: 0, etiqueta: 'Ahora' },
  { horas: 3, etiqueta: '+3h' },
  { horas: 6, etiqueta: '+6h' },
  { horas: 12, etiqueta: '+12h' },
  { horas: 24, etiqueta: '+24h' },
  { horas: 48, etiqueta: '+48h' },
] as const;

export const REGIONES_UI = [
  { etiqueta: 'Todas', valor: null },
  { etiqueta: 'Costa', valor: 'Costa' },
  { etiqueta: 'Sierra', valor: 'Sierra' },
  { etiqueta: 'Amazonía', valor: 'Amazonía' },
  { etiqueta: 'Galápagos', valor: 'Insular' },
] as const;

export interface Kpis { cantonMasLluvioso: string | null; alertasRojas: number; precipMax: number | null; }

/** 'Insular' (valor de la API) se muestra como 'Galápagos'. Otros valores no cambian. */
export function etiquetaRegion(valor: string): string;

export function calcularKpis(puntos: PuntoClima[]): Kpis;
export function sugerencias(puntos: PuntoClima[], consulta: string, max = 8): PuntoClima[];
export function filtrarPuntos(puntos: PuntoClima[], region: string | null, riesgo: Riesgo | null): PuntoClima[];
export function lluviaProyectada(p: PuntoClima, horas: number): number;
export function proyectar(puntos: PuntoClima[], horas: number): PuntoClima[];
export function maxProyectado(puntos: PuntoClima[], horas: number): number;
```

Reglas:

- `calcularKpis`: con lista vacía devuelve `null`, 0 y `null`. Si no, toma el punto de mayor `lluvia_mm`.
- `sugerencias`: normaliza con `normalizar()` de `models.ts`. Devuelve los puntos cuyo `nombre` o `provincia` contiene la consulta normalizada. Con consulta vacía devuelve `[]`. Ordena por coincidencia de nombre primero y luego por `lluvia_mm` descendente. Corta en `max`.
- `filtrarPuntos`: aplica región y riesgo con AND. `null` significa sin filtro.
- `lluviaProyectada`: si `horas <= 0` o `pronostico_48h` no existe o está vacío, devuelve `p.lluvia_mm`. Si no, devuelve `pronostico_48h[min(horas, len - 1)]`.
- `proyectar`: devuelve copias de los puntos con solo `lluvia_mm` reemplazado.
- `maxProyectado`: máximo de `lluviaProyectada` o 0 si no hay puntos.

### `EstadoService` (ampliación, sin romper lo existente)

```ts
readonly horizonteH = signal(0);
readonly mostrarMarcadores = signal(true);
readonly kpis = computed(() => calcularKpis(this.puntos()));
readonly puntosProyectados = computed(() => proyectar(this.puntosFiltrados(), this.horizonteH()));
fijarFiltroUnico(clave: 'region' | 'riesgo', valor: string | null): void;
valorFiltroUnico(clave: 'region' | 'riesgo'): string | null;
```

`fijarFiltroUnico` reemplaza el Set de `filtros[clave]` por un Set con un solo valor, o por un Set vacío si el valor es `null`. `valorFiltroUnico` devuelve el valor solo si el Set tiene exactamente un elemento. `puntosFiltrados` no cambia.

### `PanelControles` (nuevo, `components/panel-controles.ts`)

Se ubica dentro del contenedor del panel, encima de las pestañas de `PanelLateral`. Contiene, en orden:

1. Tres `Tarjeta_KPI` (rejilla de 3 columnas en escritorio; en móvil se mantienen en una fila con scroll horizontal si no caben).
2. `Buscador` con lista `role="listbox"`, `aria-activedescendant`, navegación con flechas, Enter y Escape. Al elegir una sugerencia llama a `estado.seleccionar('punto', id)`, limpia el texto de la lista y cierra la lista. `seleccionar` ya fija `panelAbierto` en falso y dispara el vuelo y el popup del mapa.
3. Segmentos de Filtro_Region y Filtro_Riesgo (botones tipo pastilla con `aria-pressed`).
4. Tres Interruptor_Capa (`role="switch"`, `aria-checked`): Radar (`radar.alternar()`, `radar.activo()`), Marcadores ML (`estado.mostrarMarcadores`), Reportes Ciudadanos (`estado.mostrarReportes`).
5. Botón de demo: rojo `Simular Fenómeno El Niño / Tormenta Extrema` cuando `modo() === 'REAL'`. Cuando `modo() === 'SIMULACION'` muestra `Datos Reales en Vivo`. Ambos se deshabilitan con `cargandoClima()` y muestran un `ion-spinner`.

Texto del buscador: reutiliza `estado.busqueda` para que la lista de cantones se filtre igual que hoy. Al seleccionar una sugerencia el texto se deja intacto para no vaciar la lista.

### `BarraTiempo` (nuevo, `components/barra-tiempo.ts`)

`<input type="range" min="0" max="5" step="1">` sobre el índice de `HORIZONTES`, con etiquetas clicables debajo. Lee y escribe `estado.horizonteH`. Muestra la etiqueta `Proyección +Nh` cuando `horizonteH() > 0` y el máximo proyectado (`maxProyectado`) en mm/h. `aria-valuetext` usa la etiqueta del horizonte.

### Cambios en componentes existentes

- `MapaGeovisor`:
  - El effect de marcadores lee `estado.mostrarMarcadores()`. Si es falso vacía `capaPuntos` y la quita del mapa.
  - El effect de `CapaLluvia.actualizar` usa `estado.puntosProyectados()` en lugar de `puntosFiltrados()`.
  - El botón flotante de marcadores de riesgo no se agrega. El radar y los reportes ya tienen botón, que seguirá sincronizado por compartir signals.
- `App`:
  - Agrega `esMovil` y `ion-modal` con `breakpoints="[0.25, 0.5, 0.9]"`, `initialBreakpoint="0.25"`, `backdropBreakpoint="0.5"`, `[isOpen]="true"`, `[canDismiss]="false"`.
  - El botón de menú de la barra superior pone la hoja en 0.9 con `setCurrentBreakpoint(0.9)`.
  - Renderiza `<app-barra-tiempo>` dentro de `main.mapa-area`.
  - Al seleccionar un cantón en móvil la hoja baja a 0.25 (effect sobre `estado.seleccion()`).
- `FiltroDesplegable`: muestra las opciones de región con `etiquetaRegion`. El valor que se guarda en `filtros` sigue siendo el de la API.
- `PanelLateral`: su buscador interno se retira del template porque pasa a `PanelControles`. Pestañas y listas se conservan.
- `styles.css`: bloque nuevo `/* Controles interactivos */` con clases `ctrl-*`, `kpi-*`, `glass`, `linea-tiempo-*`. Ajustes mínimos: en escritorio `.panel` pasa a posición absoluta flotante de 360 px y `.leyenda` y `.radar-barra` se desplazan para no tapar la Barra_Tiempo.

## Data Models

No hay modelos nuevos de API. Tipos internos:

```ts
interface Kpis { cantonMasLluvioso: string | null; alertasRojas: number; precipMax: number | null; }
type Horizonte = typeof HORIZONTES[number];
```

`PuntoClima`, `Riesgo` y `Modo` se importan de `models.ts` sin cambios.

## Error Handling

- Fallo de `simular-tormenta` o `clima`: `EstadoService.cargarClima` ya conserva `puntos`, apaga `cargandoClima` y muestra un toast de error. Los botones de demo se vuelven a habilitar.
- Fallo del radar: `RadarService` ya muestra un toast y deja el interruptor apagado.
- `puntos` vacío: KPIs muestran "—", el buscador no ofrece sugerencias y muestra "Sin resultados" al escribir.
- `pronostico_48h` ausente o corto: `lluviaProyectada` usa el último valor o `lluvia_mm`.
- `matchMedia` no disponible: `esMovil` queda en falso y se usa el diseño de escritorio.

## Testing Strategy

- **Propiedades (vitest + fast-check, mínimo 100 iteraciones):** funciones puras de `logica-controles.ts`. Cada propiedad de diseño tiene una sola prueba.
- **Ejemplos de componente (vitest con TestBed):** renderizado de KPIs, atributos `aria-*`, opciones de filtros, texto de botones de demo, navegación con teclado del buscador, llamadas a `seleccionar`, `cargarClima`, `alternar`.
- **Casos límite:** lista vacía, pronóstico vacío o corto, fallo de API en la demo.
- **Integración y humo manual:** `ng build` sin errores. En navegador: panel de 360 px, sin scroll de página, hoja inferior con tres breakpoints, vuelo al elegir sugerencia, cambio de lluvia con el slider, demo de simulación y regreso a datos reales. Se ejecuta la skill `auditar-gis-movil` para tamaños táctiles y contraste.
- No se usan pruebas de propiedades para CSS, `ion-modal` ni Leaflet.

## Correctness Properties

*Una propiedad es una característica que debe cumplirse en todas las ejecuciones válidas del sistema. Une la especificación legible con garantías verificables por máquina.*

### Property 1: KPIs consistentes con los datos

*For any* lista de Puntos no vacía, `calcularKpis` SHALL devolver `alertasRojas` igual al número de Puntos con `riesgo_ml === 'ALTO'`, `precipMax` igual al mayor `lluvia_mm` de la lista, y `cantonMasLluvioso` igual al nombre de un Punto cuyo `lluvia_mm` es igual a `precipMax`. El resultado SHALL depender solo de la lista recibida, de modo que filtros y horizonte no lo cambian.

**Validates: Requirements 3.2, 3.3, 3.4, 3.7**

### Property 2: Sugerencias válidas y acotadas

*For any* lista de Puntos y cualquier consulta, `sugerencias` SHALL devolver como máximo 8 elementos, cada uno con `nombre` o `provincia` que contiene la consulta normalizada (sin tildes ni mayúsculas), y SHALL devolver todos los coincidentes cuando hay 8 o menos.

**Validates: Requirements 4.1, 4.2**

### Property 3: Filtro combinado equivale a la intersección

*For any* lista de Puntos, región y riesgo (cada uno posiblemente `null`), `filtrarPuntos` SHALL devolver exactamente los Puntos que cumplen la región (si no es `null`) y el riesgo (si no es `null`).

**Validates: Requirements 5.3, 5.4, 5.7**

### Property 4: Quitar un filtro restaura la lista

*For any* lista de Puntos y cualquier valor de región, aplicar `filtrarPuntos(puntos, region, null)` y luego quitar el filtro con `null` SHALL producir la misma lista que `filtrarPuntos(puntos, null, null)`, que es la lista completa.

**Validates: Requirements 5.6**

### Property 5: Valor proyectado

*For any* Punto y cualquier número entero de horas mayor o igual a 0, `lluviaProyectada` SHALL devolver `lluvia_mm` cuando `horas` es 0 o el pronóstico está vacío, y `pronostico_48h[min(horas, len - 1)]` en el resto de los casos.

**Validates: Requirements 7.5, 7.6**

### Property 6: La proyección solo cambia la lluvia

*For any* lista de Puntos y cualquier horizonte, `proyectar` SHALL devolver una lista de la misma longitud y orden, y cada elemento SHALL tener todos los campos iguales al original excepto `lluvia_mm`, que es `lluviaProyectada`. En particular `riesgo_ml` no cambia.

**Validates: Requirements 7.13**

### Property 7: Máximo proyectado

*For any* lista de Puntos y cualquier horizonte, `maxProyectado` SHALL ser mayor o igual que la lluvia proyectada de cada Punto y, si la lista no está vacía, igual a la de al menos uno.

**Validates: Requirements 7.11**
