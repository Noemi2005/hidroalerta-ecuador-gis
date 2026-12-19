---
inclusion: always
---

# Sistema de diseño del geovisor (`frontend/`)

Estilo de geoportal institucional, sobrio y denso pero ordenado, con la identidad violeta de Kiro. Se usa el nombre **HidroAlerta Ecuador**. No se copian logos ni textos de otros proyectos. Razón: una sola guía evita que el aspecto derive entre componentes y mantiene el contraste legible en pantallas pequeñas.

## Reglas de contrato (no negociables)
- El frontend consume solo los endpoints de `api-contract.md`, con los mismos campos JSON. No se inventan endpoints ni campos.
- Riesgo solo `BAJO`, `MEDIO`, `ALTO`. Coordenadas GeoJSON `[lng, lat]`. Textos de cara al usuario en español.
- La API base se configura en `src/environments/environment.ts` (`http://localhost:8000` en local). Producción usa la URL de Render en `environment.prod.ts`. Sin secretos en el código.

## Distribución (sin scroll de página)
- Raíz `100vw × 100vh` (`100dvh` cuando exista), `overflow: hidden`.
- Barra superior 64 px: logo y nombre a la izquierda, filtros segmentados al centro (Región, Nivel de riesgo, Amenaza; etiqueta y valor debajo, menú con buscador y casillas), botones de solo ícono a la derecha (38×38, radio 8).
- Panel lateral 330 px: buscador, pestañas, lista y pie pequeño.
- Mapa: controles flotantes 36×36 a 14 px del borde. Leyenda de 192 px abajo a la izquierda.
- Barra de estado 28 px: coordenadas, zoom, modo REAL/SIMULACIÓN, hora de última actualización.
- Modales centrados (formulario `min(560px, 94vw)`). Toasts abajo al centro.

## Tipografía
- Inter (Google Fonts 300–800), respaldo `"Segoe UI", system-ui, Arial`. Valores técnicos en `Consolas`.
- Base 13.5 px. Botones e inputs 12.5 px / 600. Etiquetas y pestañas 12 px / 600.
- Encabezados de sección en MAYÚSCULAS, 10–10.5 px / 800, `letter-spacing` .07em–.11em.
- Datos destacados 19 px / 800. Barra de estado 10.5 px.
- `font-variant-numeric: tabular-nums` y `-webkit-font-smoothing: antialiased`.

## Colores (variables CSS, tema oscuro)
| Variable | Valor | Uso |
|---|---|---|
| `--brand` | `#9046FF` | botones primarios, activos, enlaces |
| `--brand-hover` | `#7A35E0` | hover del primario |
| `--brand-2` | `#B380FF` | degradados |
| `--brand-soft` | `rgba(144,70,255,.16)` | fondo de activos y contadores |
| `--accent` | `#F4B400` | solo resaltados puntuales |
| `--bg` | `#0E0B14` | fondo |
| `--card` | `#17131F` | barra, panel, tarjetas, modales |
| `--hover` | `#1F1929` | hover |
| `--line` | `#2C2438` | bordes |
| `--ink` | `#EDE9F5` | texto |
| `--title` | `#FFFFFF` | títulos |
| `--muted` | `#9A92AB` | texto secundario |

- Toast normal: blanco sobre `#2A1F44`. Toast de error: blanco sobre `#9B2226`. Fondo tras modales: `rgba(8,6,12,.65)` con `blur(2px)`.
- Riesgo (solo acentos, nunca fondos grandes): `#10b981` BAJO, `#f59e0b` MEDIO, `#ef4444` ALTO.
- Categorías de reportes: `#1565C0`, `#C62828`, `#2E7D32`, `#EF6C00`, `#6A1B9A`, `#00838F`, `#607D8B`.
- `<meta name="theme-color" content="#0E0B14">`.

## Sombras, radios y foco
- Sombras: pequeña `0 1px 3px rgba(0,0,0,.35)`, media `0 8px 24px rgba(0,0,0,.45)`, grande `0 20px 50px rgba(0,0,0,.55)`.
- Radios: 3 px controles flotantes, 5–6 px inputs y botones, 8 px tarjetas y menús, 10 px modales, 99 px chips e insignias.
- Foco: `border-color: var(--brand)` y `box-shadow: 0 0 0 2px rgba(144,70,255,.28)`.

## Componentes
- Botón: fondo `--card`, borde `--line`, alto mínimo 36 px, radio 6, texto 12.5/600. Primario: fondo `--brand`, texto blanco. Ghost: fondo `--hover`.
- Input/select: 35 px de alto, borde `--line`, radio 5, con el foco anterior.
- Menú desplegable: borde superior 2 px `--brand`, radio inferior 8, sombra media, buscador arriba, ítems con casilla y contador.
- Pestañas: texto gris. La activa en `--brand` con línea inferior de 2 px.
- Ítem de lista: punto de 8 px del color del riesgo, título 13.5/700, línea secundaria `--muted`. Hover `--hover`. Activo con fondo `--brand-soft` y franja izquierda de 3 px `--brand`.
- Interruptor 34×19 (círculo blanco de 15 px), activo en `--brand`. Chips en pastilla. Tarjetas con borde `--line`, radio 8, padding 12.
- Popup de 268 px, radio 10: cabecera con el color del riesgo y texto blanco, cuerpo oscuro con lista de datos e íconos.
- Íconos: Bootstrap Icons 1.11.3. Scrollbars finas de 6–7 px. Estado vacío centrado con ícono de 24 px.
- Marcador ALTO con pulso CSS suave de 1.6 s.

## Adaptable
- ≤ 1160 px: barra superior compacta.
- ≤ 920 px: botón de menú. El panel pasa a cajón deslizable `min(88vw, 340px)` con fondo `rgba(0,0,0,.5)`. Los filtros hacen scroll horizontal.
- ≤ 760 px: cabeceras de modal apilan título y acciones.
- ≤ 560 px: formularios en una columna.
- Todo control táctil mide al menos 40×40 px en pantallas táctiles (≤ 920 px).

## Movimiento
Hover .1–.18 s, panel lateral .22 s, toast .2 s, `scale(1.14)` en hover de elementos pequeños. Sin animaciones largas, salvo el pulso ALTO y el radar.
