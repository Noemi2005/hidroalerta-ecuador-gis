# Requirements Document

## Introduction

Esta spec agrega los controles interactivos al geovisor de HidroAlerta Ecuador GIS en `frontend/`. Se integra con el código existente (`EstadoService`, `ApiService`, `RadarService`, `MapaGeovisor`, `PanelLateral`, `CapaLluvia`) sin reemplazarlo. Incluye: panel de control flotante con tarjetas KPI, buscador con autocompletado, filtros combinados y capas; barra inferior de línea de tiempo con proyección a 48 h; y botones de demo en vivo para simular una tormenta extrema y volver a datos reales.

Convención EARS: las palabras clave van en inglés (WHEN, WHILE, IF/THEN, WHERE, THE, SHALL) por compatibilidad con el validador. Equivalen a CUANDO, MIENTRAS, SI/ENTONCES, DONDE, EL SISTEMA DEBE. Los textos de cara al usuario van en español.

## Glossary

- **Geovisor**: aplicación web Angular/Ionic de `frontend/` que muestra el mapa Leaflet y sus controles.
- **Panel_Control**: panel flotante con KPIs, buscador, filtros y capas. En escritorio es un panel lateral izquierdo de 360 px. En móvil es una hoja inferior.
- **Hoja_Inferior**: `ion-modal` con breakpoints que aloja el Panel_Control en pantallas de 920 px o menos.
- **Tarjeta_KPI**: tarjeta con un indicador en vivo calculado a partir de los puntos de clima cargados.
- **Buscador**: campo de texto con lista de sugerencias de cantones y provincias.
- **Sugerencia**: elemento de la lista del Buscador que corresponde a un cantón.
- **Filtro_Region**: selector de una opción entre Todas, Costa, Sierra, Amazonía y Galápagos.
- **Filtro_Riesgo**: selector de una opción entre Todos, ALTO, MEDIO y BAJO.
- **Interruptor_Capa**: toggle que muestra u oculta una capa del mapa: Radar, Marcadores ML o Reportes Ciudadanos.
- **Barra_Tiempo**: barra flotante inferior con un slider de horizonte temporal.
- **Horizonte**: valor del slider en horas: 0 (Ahora), 3, 6, 12, 24 o 48.
- **Proyección**: lluvia estimada de un cantón en el Horizonte elegido, tomada de `pronostico_48h`.
- **Boton_Simular**: botón rojo "Simular Fenómeno El Niño / Tormenta Extrema".
- **Boton_Real**: botón "Datos Reales en Vivo".
- **EstadoService**: servicio de estado con signals que ya existe en `frontend/src/app/services/estado.service.ts`.
- **API**: backend FastAPI definido en `api-contract.md`.
- **Punto**: objeto `PuntoClima` de un cantón devuelto por la API.
- **Modo**: valor `REAL` o `SIMULACION` del último clima cargado.

## Requirements

### Requirement 1: Panel de control flotante en escritorio

**User Story:** Como ciudadano en escritorio, quiero un panel de control flotante sobre el mapa, para consultar y filtrar el riesgo sin perder de vista el mapa.

#### Acceptance Criteria

1. WHILE el ancho de pantalla es mayor a 920 px, THE Geovisor SHALL mostrar el Panel_Control flotante a la izquierda del mapa con un ancho de 360 px.
2. THE Panel_Control SHALL usar un fondo translúcido oscuro con desenfoque (`backdrop-filter`) y los colores del sistema de diseño.
3. WHILE el ancho de pantalla es mayor a 920 px, THE Geovisor SHALL mantener la altura de la página sin scroll.
4. THE Geovisor SHALL conservar las pestañas Cantones, Reportes y Alertas IA del panel existente dentro del Panel_Control.

### Requirement 2: Hoja inferior en móvil

**User Story:** Como ciudadano en móvil, quiero que el panel sea una hoja inferior deslizable, para usar el mapa con una mano.

#### Acceptance Criteria

1. WHILE el ancho de pantalla es de 920 px o menos, THE Geovisor SHALL alojar el Panel_Control en una Hoja_Inferior con `ion-modal`.
2. THE Hoja_Inferior SHALL definir los breakpoints 0.25, 0.5 y 0.9 de la altura de pantalla, con 0.25 como valor inicial.
3. WHILE la Hoja_Inferior está en el breakpoint 0.25, THE Geovisor SHALL permitir tocar y arrastrar el mapa.
4. WHEN el usuario toca el botón de menú de la barra superior, THE Geovisor SHALL llevar la Hoja_Inferior al breakpoint 0.9.
5. WHEN el usuario selecciona una Sugerencia en móvil, THE Geovisor SHALL llevar la Hoja_Inferior al breakpoint 0.25.
6. WHILE el ancho de pantalla es de 920 px o menos, THE Geovisor SHALL mostrar cada control táctil nuevo con un tamaño mínimo de 40×40 px.

### Requirement 3: Tarjetas KPI en vivo

**User Story:** Como ciudadano, quiero ver indicadores clave en vivo, para entender la situación nacional de un vistazo.

#### Acceptance Criteria

1. THE Panel_Control SHALL mostrar tres Tarjeta_KPI: Cantón más lluvioso ahora, Alertas Rojas activas y Precipitación máxima en mm/h.
2. THE Tarjeta_KPI de Cantón más lluvioso SHALL mostrar el nombre del Punto con mayor `lluvia_mm` entre todos los Puntos cargados.
3. THE Tarjeta_KPI de Alertas Rojas SHALL mostrar el número de Puntos con `riesgo_ml` igual a `ALTO` entre todos los Puntos cargados.
4. THE Tarjeta_KPI de Precipitación máxima SHALL mostrar el mayor `lluvia_mm` entre todos los Puntos cargados, con un decimal y la unidad mm/h.
5. WHEN el EstadoService carga nuevos Puntos, THE Tarjeta_KPI SHALL actualizar sus valores sin recargar la página.
6. IF no hay Puntos cargados, THEN THE Tarjeta_KPI SHALL mostrar el valor "—".
7. THE Tarjeta_KPI SHALL calcular sus valores sobre los Puntos sin aplicar los filtros del Panel_Control ni la Proyección.

### Requirement 4: Buscador con autocompletado

**User Story:** Como ciudadano, quiero buscar mi cantón o provincia con autocompletado, para llegar rápido a su detalle en el mapa.

#### Acceptance Criteria

1. WHEN el usuario escribe en el Buscador, THE Buscador SHALL mostrar las Sugerencias cuyo nombre de cantón o provincia contiene el texto, sin distinguir mayúsculas ni tildes.
2. THE Buscador SHALL mostrar como máximo 8 Sugerencias.
3. THE Sugerencia SHALL mostrar el nombre del cantón, su provincia y su nivel de riesgo.
4. WHEN el usuario selecciona una Sugerencia, THE Buscador SHALL llamar a `EstadoService.seleccionar('punto', id)` con el id del Punto.
5. WHEN el usuario selecciona una Sugerencia, THE Geovisor SHALL volar al cantón con `flyTo` y abrir su popup de detalle.
6. WHEN el usuario selecciona una Sugerencia, THE Buscador SHALL cerrar la lista de Sugerencias.
7. IF el texto escrito no coincide con ningún Punto, THEN THE Buscador SHALL mostrar el mensaje "Sin resultados".
8. WHEN el usuario pulsa las teclas de flecha en el Buscador, THE Buscador SHALL mover el resaltado entre las Sugerencias.
9. WHEN el usuario pulsa Enter con una Sugerencia resaltada, THE Buscador SHALL seleccionar esa Sugerencia.
10. WHEN el usuario pulsa Escape, THE Buscador SHALL cerrar la lista de Sugerencias.

### Requirement 5: Filtros combinados en tiempo real

**User Story:** Como ciudadano, quiero filtrar por región y riesgo en tiempo real, para ver solo lo que me interesa.

#### Acceptance Criteria

1. THE Panel_Control SHALL mostrar el Filtro_Region con las opciones Todas, Costa, Sierra, Amazonía y Galápagos.
2. THE Panel_Control SHALL mostrar el Filtro_Riesgo con las opciones Todos, ALTO, MEDIO y BAJO.
3. WHEN el usuario elige una opción del Filtro_Region distinta de Todas, THE Geovisor SHALL mostrar solo los Puntos de esa región en el mapa y en la lista de cantones.
4. WHEN el usuario elige una opción del Filtro_Riesgo distinta de Todos, THE Geovisor SHALL mostrar solo los Puntos con ese `riesgo_ml` en el mapa y en la lista de cantones.
5. WHEN el usuario elige la opción Galápagos, THE Geovisor SHALL filtrar por la región `Insular` que devuelve la API.
   - La API devuelve el valor `Insular` en el campo `region` (verificado en `backend/cantones.py` y `backend/tests/test_api.py`).
6. WHEN el usuario elige Todas o Todos, THE Geovisor SHALL quitar el filtro correspondiente.
7. WHILE hay filtros de Región y de Riesgo activos, THE Geovisor SHALL mostrar solo los Puntos que cumplen ambos.
8. THE Filtro_Region y el Filtro_Riesgo SHALL reutilizar el estado `filtros` del EstadoService, de modo que los menús desplegables de la barra superior reflejen la misma selección.
9. THE Panel_Control SHALL marcar visualmente la opción activa de cada filtro.
10. THE Geovisor SHALL mostrar la región `Insular` con el texto "Galápagos" en los filtros del Panel_Control, en los menús desplegables de la barra superior y en cualquier otro texto de cara al usuario.

### Requirement 6: Interruptores de capas

**User Story:** Como ciudadano, quiero encender y apagar capas del mapa, para reducir ruido visual.

#### Acceptance Criteria

1. THE Panel_Control SHALL mostrar tres Interruptor_Capa: Radar RainViewer, Marcadores ML y Reportes Ciudadanos.
2. WHEN el usuario apaga el Interruptor_Capa de Marcadores ML, THE Geovisor SHALL ocultar los marcadores de riesgo del mapa.
3. WHEN el usuario enciende el Interruptor_Capa de Marcadores ML, THE Geovisor SHALL mostrar los marcadores de riesgo según los filtros activos.
4. WHEN el usuario cambia el Interruptor_Capa de Reportes Ciudadanos, THE Geovisor SHALL mostrar u ocultar los reportes ciudadanos usando el estado `mostrarReportes` existente.
5. WHEN el usuario cambia el Interruptor_Capa de Radar, THE Geovisor SHALL activar o desactivar el radar usando `RadarService.alternar()`.
6. WHILE el radar está cargando, THE Interruptor_Capa de Radar SHALL estar deshabilitado.
7. THE Interruptor_Capa SHALL reflejar el estado actual de su capa, incluso cuando la capa se cambia con los botones flotantes del mapa.
8. THE Interruptor_Capa SHALL exponer su estado con el atributo `aria-checked`.

### Requirement 7: Línea de tiempo de proyección

**User Story:** Como ciudadano, quiero una línea de tiempo, para ver cómo evolucionará la lluvia en las próximas 48 horas.

#### Acceptance Criteria

1. THE Geovisor SHALL mostrar la Barra_Tiempo flotante en la parte inferior central del mapa.
2. THE Barra_Tiempo SHALL ofrecer los Horizontes Ahora, +3h, +6h, +12h, +24h y +48h.
3. THE Barra_Tiempo SHALL tener Ahora como Horizonte inicial.
4. WHEN el usuario mueve el slider o toca una etiqueta de Horizonte, THE Geovisor SHALL fijar el Horizonte elegido.
5. WHEN se fija un Horizonte mayor que 0, THE Geovisor SHALL calcular la Proyección de cada Punto como `pronostico_48h[h]`, usando el último valor disponible si el arreglo es más corto.
6. WHEN se fija el Horizonte Ahora, THE Geovisor SHALL usar el `lluvia_mm` actual de cada Punto.
7. WHEN cambia el Horizonte, THE Geovisor SHALL actualizar la capa de lluvia del mapa con la Proyección de los Puntos filtrados.
8. WHILE el Horizonte es mayor que 0, THE Barra_Tiempo SHALL mostrar un indicador con el texto "Proyección +Nh".
9. IF un Punto no tiene `pronostico_48h` o este está vacío, THEN THE Geovisor SHALL usar el `lluvia_mm` actual de ese Punto.
10. WHEN llegan nuevos Puntos de la API, THE Geovisor SHALL conservar el Horizonte elegido y recalcular la Proyección.
11. THE Barra_Tiempo SHALL mostrar un valor máximo de lluvia proyectada en mm/h para el Horizonte elegido.
12. THE Barra_Tiempo SHALL permitir operar el slider con el teclado y exponer `aria-valuetext` con la etiqueta del Horizonte.
13. THE Proyección SHALL no modificar los valores `riesgo_ml` ni los KPI.

### Requirement 8: Demo en vivo de tormenta extrema

**User Story:** Como presentador de la demo, quiero simular una tormenta extrema con un clic, para mostrar el sistema en un escenario crítico.

#### Acceptance Criteria

1. WHILE el Modo es `REAL`, THE Panel_Control SHALL mostrar el Boton_Simular en rojo con el texto "Simular Fenómeno El Niño / Tormenta Extrema".
2. WHEN el usuario pulsa el Boton_Simular, THE Geovisor SHALL llamar a `GET /api/ecuador/simular-tormenta` mediante `EstadoService.cargarClima(true)`.
3. WHEN la API responde con `modo` igual a `SIMULACION`, THE Geovisor SHALL actualizar el mapa, la lista y las Tarjeta_KPI con los Puntos simulados.
4. WHILE el Modo es `SIMULACION`, THE Panel_Control SHALL mostrar el Boton_Real con el texto "Datos Reales en Vivo".
5. WHEN el usuario pulsa el Boton_Real, THE Geovisor SHALL llamar a `GET /api/ecuador/clima` mediante `EstadoService.cargarClima(false)`.
6. WHILE el clima se está cargando, THE Boton_Simular y el Boton_Real SHALL estar deshabilitados y mostrar un indicador de carga.
7. IF la llamada de simulación o de datos reales falla, THEN THE Geovisor SHALL conservar los Puntos anteriores y mostrar un aviso de error en español.
8. WHILE el Modo es `SIMULACION`, THE Geovisor SHALL mostrar la insignia "MODO SIMULACIÓN" existente.
9. THE Boton_Simular SHALL usar el color de riesgo ALTO `#ef4444` como acento.

### Requirement 9: Respeto al contrato y al diseño existentes

**User Story:** Como mantenedor, quiero respetar el contrato y el diseño existentes, para no romper el trabajo del equipo.

#### Acceptance Criteria

1. THE Geovisor SHALL consumir solo los endpoints definidos en `api-contract.md` y los campos JSON de `PuntoClima`.
2. THE Geovisor SHALL conservar los componentes, rutas y estilos globales existentes y agregar los nuevos como componentes standalone con clases CSS nuevas.
3. THE Geovisor SHALL mostrar los textos de cara al usuario en español.
4. THE Geovisor SHALL tratar los valores `riesgo_ml` solo como `BAJO`, `MEDIO` o `ALTO`.
5. THE Geovisor SHALL no incluir secretos en el código.
6. IF `puntos` está vacío, THEN THE Panel_Control SHALL mostrar los controles deshabilitados o con valores neutros sin lanzar errores.
