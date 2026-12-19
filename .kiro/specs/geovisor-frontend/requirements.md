# Documento de Requisitos: geovisor-frontend

## Introducción

Geovisor web/móvil de HidroAlerta Ecuador GIS (`frontend/`). Muestra el riesgo ML por cantón, el radar de lluvia, los reportes ciudadanos y las alertas de IA, consumiendo solo los endpoints de `api-contract.md`.

## Glosario
- **Sistema**: la aplicación Ionic + Angular en `frontend/`.
- **API**: el backend FastAPI con base en `environment.apiBase`.
- **Punto**: un cantón devuelto en `puntos` de `/api/ecuador/clima`.

## Requisitos

### Requisito 1: Geovisor a pantalla completa
**Historia de usuario:** Como ciudadano, quiero un mapa que ocupe toda la pantalla, para ver Ecuador sin desplazarme por la página.

#### Criterios de aceptación
1. CUANDO la aplicación se carga EL SISTEMA DEBE mostrar un mapa Leaflet de 100vw × 100vh centrado en lat -1.8312, lng -78.1834 con zoom 7.
2. CUANDO la aplicación se carga EL SISTEMA DEBE impedir el scroll de la página con `overflow: hidden` en el documento.
3. CUANDO el usuario mueve el cursor sobre el mapa EL SISTEMA DEBE mostrar latitud y longitud en la barra de estado.
4. CUANDO el usuario cambia el zoom EL SISTEMA DEBE actualizar el nivel de zoom en la barra de estado.

### Requisito 2: Selector de mapa base
**Historia de usuario:** Como usuario, quiero alternar entre mapa oscuro y satelital, para elegir la vista que mejor se lea.

#### Criterios de aceptación
1. CUANDO la aplicación se carga EL SISTEMA DEBE mostrar CartoDB Dark Matter como mapa base.
2. CUANDO el usuario pulsa el botón flotante de mapa base EL SISTEMA DEBE alternar entre CartoDB Dark Matter y Esri World Imagery.

### Requisito 3: Marcadores de riesgo ML
**Historia de usuario:** Como ciudadano, quiero ver el riesgo de cada cantón, para saber dónde hay peligro.

#### Criterios de aceptación
1. CUANDO la aplicación se carga EL SISTEMA DEBE solicitar `GET /api/ecuador/clima` y dibujar un círculo por cada punto.
2. CUANDO `riesgo_ml` es `BAJO`, `MEDIO` o `ALTO` EL SISTEMA DEBE colorear el círculo con `#10b981`, `#f59e0b` o `#ef4444` respectivamente.
3. CUANDO `riesgo_ml` es `ALTO` EL SISTEMA DEBE aplicar al círculo una animación de pulso CSS de 1.6 s.
4. CUANDO el usuario pulsa un círculo EL SISTEMA DEBE abrir un popup de 268 px con ciudad, provincia, lluvia en mm/h, caudal en m³/s, amenaza y un gráfico Chart.js del pronóstico de 48 h.
5. CUANDO el usuario cierra un popup EL SISTEMA DEBE destruir su gráfico Chart.js.

### Requisito 4: Simulación de tormenta
**Historia de usuario:** Como organizador de la demo, quiero simular una tormenta, para mostrar el sistema en escenario crítico.

#### Criterios de aceptación
1. CUANDO el usuario pulsa "Simular tormenta" EL SISTEMA DEBE solicitar `GET /api/ecuador/simular-tormenta` y redibujar los marcadores con la respuesta.
2. CUANDO la respuesta tiene `modo` igual a `SIMULACION` EL SISTEMA DEBE mostrar la insignia "MODO SIMULACIÓN" y el modo en la barra de estado.
3. CUANDO el usuario pulsa "Datos reales" durante la simulación EL SISTEMA DEBE solicitar `GET /api/ecuador/clima` y ocultar la insignia.

### Requisito 5: Radar animado RainViewer
**Historia de usuario:** Como usuario, quiero ver el movimiento de la lluvia, para anticipar su llegada.

#### Criterios de aceptación
1. CUANDO el usuario activa el radar EL SISTEMA DEBE consultar `https://api.rainviewer.com/public/weather-maps.json` y superponer el primer fotograma de `radar.past`.
2. CUANDO el usuario pulsa Play EL SISTEMA DEBE avanzar los fotogramas de forma cíclica cada 600 ms.
3. CUANDO el usuario pulsa Pausa EL SISTEMA DEBE detener la animación en el fotograma actual.
4. CUANDO el usuario mueve la barra de tiempo EL SISTEMA DEBE mostrar el fotograma elegido y la hora local correspondiente.
5. SI la consulta a RainViewer falla CUANDO el usuario activa el radar ENTONCES EL SISTEMA DEBE mostrar un toast de error y mantener el mapa utilizable.

### Requisito 6: Panel lateral de cantones
**Historia de usuario:** Como ciudadano, quiero buscar mi cantón, para ver su riesgo y centrar el mapa.

#### Criterios de aceptación
1. CUANDO la aplicación se carga EL SISTEMA DEBE mostrar un panel lateral de 330 px con buscador, pestañas Cantones, Reportes y Alertas IA, lista y pie.
2. CUANDO el usuario escribe en el buscador EL SISTEMA DEBE filtrar la lista por nombre de cantón o provincia sin distinguir mayúsculas ni tildes.
3. CUANDO la pestaña Cantones está activa EL SISTEMA DEBE ordenar la lista por riesgo (ALTO, MEDIO, BAJO) y, dentro de cada nivel, por lluvia descendente.
4. CUANDO el usuario elige un cantón de la lista EL SISTEMA DEBE volar con el mapa a su ubicación y abrir su popup.
5. CUANDO el usuario elige un reporte de la lista EL SISTEMA DEBE volar con el mapa a su ubicación y abrir su popup.

### Requisito 7: Alertas IA
**Historia de usuario:** Como ciudadano, quiero un boletín claro del riesgo, para saber qué hacer.

#### Criterios de aceptación
1. CUANDO el usuario pulsa "Generar boletín" en un cantón de la pestaña Alertas IA EL SISTEMA DEBE enviar `POST /api/ecuador/alerta-ia` con `ciudad`, `lluvia_mm`, `caudal_rio_m3s`, `riesgo_ml` y `amenaza`.
2. CUANDO la API responde EL SISTEMA DEBE mostrar el texto de `boletin` en la tarjeta del cantón.
3. MIENTRAS el boletín se genera EL SISTEMA DEBE mostrar un indicador de carga en la tarjeta.

### Requisito 8: Capa de reportes ciudadanos
**Historia de usuario:** Como ciudadano, quiero ver los reportes de otros, para conocer incidentes cercanos.

#### Criterios de aceptación
1. CUANDO la aplicación se carga EL SISTEMA DEBE solicitar `GET /api/ecuador/reportes` y dibujar un pin por reporte usando `coordinates` como `[lng, lat]`.
2. CUANDO el usuario pulsa un pin EL SISTEMA DEBE mostrar tipo, descripción, ciudad, urgencia y fecha.
3. CUANDO el usuario apaga el interruptor de reportes EL SISTEMA DEBE ocultar los pines.

### Requisito 9: Alertas cerca de mí (GPS)
**Historia de usuario:** Como ciudadano, quiero ver incidentes alrededor mío, para protegerme.

#### Criterios de aceptación
1. CUANDO el usuario pulsa "Alertas cerca de mí (GPS)" EL SISTEMA DEBE solicitar la ubicación del dispositivo.
2. CUANDO el dispositivo entrega la ubicación EL SISTEMA DEBE solicitar `GET /api/ecuador/reportes/cercanos?lat&lng&radio_km=15`.
3. CUANDO llega la respuesta EL SISTEMA DEBE dibujar un círculo de 15 km centrado en el usuario y listar los incidentes en la pestaña Reportes.
4. SI el usuario deniega el permiso de ubicación CUANDO el sistema la solicita ENTONCES EL SISTEMA DEBE mostrar un toast de error.
5. SI el dispositivo no tiene geolocalización CUANDO el usuario pulsa el botón GPS ENTONCES EL SISTEMA DEBE mostrar un toast de error.

### Requisito 10: Nuevo reporte ciudadano
**Historia de usuario:** Como ciudadano, quiero reportar una emergencia, para alertar a los demás.

#### Criterios de aceptación
1. CUANDO el usuario pulsa "Nuevo reporte" EL SISTEMA DEBE abrir un modal centrado con tipo, descripción, ciudad y urgencia (ALTO, MEDIO, BAJO).
2. CUANDO el usuario pulsa "Usar mi GPS" EL SISTEMA DEBE fijar la ubicación del reporte con la posición del dispositivo.
3. CUANDO el usuario pulsa "Elegir en el mapa" y hace clic en el mapa EL SISTEMA DEBE fijar la ubicación del reporte en ese punto y reabrir el modal.
4. CUANDO el usuario envía el formulario sin ubicación o con campos vacíos EL SISTEMA DEBE mostrar el error junto al campo y no llamar a la API.
5. CUANDO el usuario envía un formulario válido EL SISTEMA DEBE enviar `POST /api/ecuador/reportes` con `tipo`, `descripcion`, `ciudad`, `urgencia`, `lat` y `lng`.
6. CUANDO la API confirma el reporte EL SISTEMA DEBE cerrar el modal, recargar la capa de reportes y mostrar un toast de confirmación.
7. SI la API rechaza el reporte CUANDO el usuario lo envía ENTONCES EL SISTEMA DEBE mostrar un toast de error y conservar los datos del formulario.

### Requisito 11: Filtros de la barra superior
**Historia de usuario:** Como analista, quiero filtrar por región, riesgo y amenaza, para enfocarme en lo relevante.

#### Criterios de aceptación
1. CUANDO la aplicación se carga EL SISTEMA DEBE mostrar tres filtros segmentados (Región, Nivel de riesgo, Amenaza) con etiqueta y valor debajo.
2. CUANDO el usuario abre un filtro EL SISTEMA DEBE mostrar un menú con buscador y casillas con contador por opción.
3. CUANDO el usuario marca o desmarca una casilla EL SISTEMA DEBE actualizar a la vez los marcadores del mapa y la lista del panel.
4. CUANDO ninguna casilla de un filtro está marcada EL SISTEMA DEBE mostrar todas las opciones de ese filtro.

### Requisito 12: Estados de carga, vacío y error
**Historia de usuario:** Como usuario, quiero saber qué ocurre con cada solicitud, para no quedarme sin información.

#### Criterios de aceptación
1. CUANDO una llamada a la API está en curso EL SISTEMA DEBE mostrar un indicador de carga en el elemento que la espera.
2. CUANDO una lista no tiene elementos EL SISTEMA DEBE mostrar un estado vacío centrado con ícono de 24 px y un texto en español.
3. SI una llamada a la API falla CUANDO el sistema la ejecuta ENTONCES EL SISTEMA DEBE mostrar un toast de error y mantener el mapa utilizable.
4. SI la carga del clima falla CUANDO el sistema la ejecuta ENTONCES EL SISTEMA DEBE mostrar en el panel un mensaje de error con un botón "Reintentar".

### Requisito 13: Diseño adaptable
**Historia de usuario:** Como usuario móvil, quiero usar el geovisor en el teléfono, para consultarlo en campo.

#### Criterios de aceptación
1. CUANDO el ancho de pantalla es mayor a 920 px EL SISTEMA DEBE mostrar el panel lateral fijo de 330 px.
2. CUANDO el ancho de pantalla es de 920 px o menos EL SISTEMA DEBE mostrar un botón de menú y convertir el panel en un cajón deslizable de `min(88vw, 340px)` con fondo `rgba(0,0,0,.5)`.
3. CUANDO el usuario toca el fondo del cajón EL SISTEMA DEBE cerrar el cajón.
4. CUANDO el ancho de pantalla es de 920 px o menos EL SISTEMA DEBE hacer scroll horizontal en los filtros.
5. CUANDO el ancho de pantalla es de 560 px o menos EL SISTEMA DEBE mostrar los formularios en una columna.
6. CUANDO el dispositivo es táctil EL SISTEMA DEBE dar a cada control interactivo un tamaño mínimo de 40×40 px.

### Requisito 14: Leyenda y barra de estado
**Historia de usuario:** Como usuario, quiero una leyenda y datos del estado, para interpretar el mapa.

#### Criterios de aceptación
1. CUANDO la aplicación se carga EL SISTEMA DEBE mostrar una leyenda de 192 px abajo a la izquierda con los tres niveles de riesgo.
2. CUANDO los datos del clima se actualizan EL SISTEMA DEBE mostrar la hora de la última actualización y el modo REAL o SIMULACIÓN en la barra de estado de 28 px.

### Requisito 15: Configuración y seguridad
**Historia de usuario:** Como desarrollador, quiero la API configurable y sin secretos, para desplegar en Render sin riesgos.

#### Criterios de aceptación
1. CUANDO se compila para desarrollo EL SISTEMA DEBE usar `http://localhost:8000` como base de la API definida en `environment.ts`.
2. CUANDO se compila para producción EL SISTEMA DEBE usar la URL de Render definida en `environment.prod.ts`.
3. CUANDO se construye una cadena con texto recibido de la API para el DOM EL SISTEMA DEBE escapar el texto o asignarlo con `textContent`.

### Requisito 16: Efecto visual de lluvia sobre el mapa
**Historia de usuario:** Como ciudadano, quiero ver llover sobre los cantones afectados, para identificar de un vistazo dónde llueve y con qué fuerza.

#### Criterios de aceptación
1. CUANDO `/api/ecuador/clima` devuelve un punto con `lluvia_mm` mayor a 0 EL SISTEMA DEBE dibujar gotas animadas en una zona circular alrededor de su `lat` y `lng` sobre un canvas con `pointer-events: none`.
2. CUANDO `lluvia_mm` es menor a 2.5, de 2.5 a 10, de 10 a 30 o mayor a 30 EL SISTEMA DEBE aplicar la intensidad llovizna, moderada, fuerte o torrencial respectivamente, con más gotas, más largas y más rápidas a mayor intensidad.
3. CUANDO el modo es `SIMULACION` EL SISTEMA DEBE aplicar intensidad torrencial a Machala, Río Jubones, Quito y Tena.
4. CUANDO se dibuja una zona de lluvia EL SISTEMA DEBE aplicar un velo azulado oscuro con borde difuminado por gradiente radial.
5. CUANDO el usuario hace zoom o mueve el mapa EL SISTEMA DEBE reposicionar las zonas con `latLngToContainerPoint` y aumentar su radio al subir el zoom.
6. CUANDO el usuario pulsa el interruptor "Lluvia en el mapa" EL SISTEMA DEBE activar o apagar el efecto, que por defecto está activo.
7. CUANDO se refrescan los datos de `/clima` o `/simular-tormenta` EL SISTEMA DEBE reconstruir las zonas de lluvia con los datos nuevos.
8. CUANDO la suma de gotas supera 1500 EL SISTEMA DEBE reducir proporcionalmente las gotas de cada zona hasta no superar ese total.
9. CUANDO la pestaña del navegador pasa a estar oculta EL SISTEMA DEBE pausar la animación y reanudarla al volver a estar visible.
