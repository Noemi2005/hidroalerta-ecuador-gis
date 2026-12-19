---
name: auditoria-kirothon
description: Audita el repositorio del proyecto contra todas las reglas y buenas prácticas de la Kirothon (specs EARS, steering, hooks, skills, MCP, seguridad y README) antes de cada entrega o commit importante.
---

# Auditoría de Cumplimiento — Kirothon Univalle 2026

Cuando el usuario active esta skill (o pida revisar si el proyecto está listo para entregar), inspecciona el repositorio completo y verifica **punto por punto** el cumplimiento de las reglas de evaluación. Reporta primero los bloqueantes (críticos) y propón los arreglos antes de editar.

---

## 1. QUÉ SÍ DEBE CUMPLIR EL REPOSITORIO (OBLIGATORIO + PUNTOS EXTRA)

### A. Carpeta `.kiro/` visible en Git (Crítico)

- Verifica que exista `.kiro/` en la raíz del proyecto.
- Revisa `.gitignore` y confirma que `.kiro/` **NO** esté ignorada (al correr `git check-ignore .kiro` no debe devolver nada).

### B. Specs completas — SDD (Crítico)

- Debe existir al menos una funcionalidad en `.kiro/specs/<nombre-funcionalidad>/` con los **3 archivos**:
  1. `requirements.md`: historias de usuario y criterios de aceptación escritos en **notación EARS** (`CUANDO [evento] EL SISTEMA DEBE [comportamiento]`) para que sean testeables.
  2. `design.md`: arquitectura, modelo de datos y decisiones técnicas alineadas con `requirements.md`.
  3. `tasks.md`: plan de tareas ejecutables. Todas las tareas implementadas deben estar marcadas como **Done**, y el código en `src/` debe hacer exactamente lo que dicen.

### C. Steering (`.kiro/steering/`)

- Debe existir al menos `product.md` y `tech.md` (y opcionalmente `structure.md`).
- Cada archivo debe tratar un solo tema, tener nombre claro, explicar el **porqué** de las reglas y usar frontmatter válido (`inclusion: always` o `inclusion: fileMatch` con `fileMatchPattern`).

### D. Hooks (`.kiro/hooks/`)

- Debe existir al menos un hook en formato `.json` válido (ej. `pruebas-al-guardar.json`).
- Debe tener `matcher` preciso (ej. `src/.*\.ts$`, nunca todo el repo).
- Para tareas deterministas (tests, lint, build), **debe usar `"type": "command"`** (comando de shell) para no gastar créditos.

### E. Skills (`.kiro/skills/<nombre>/SKILL.md`)

- El campo `name` del frontmatter debe ser **idéntico** al nombre de la carpeta (solo minúsculas y guiones).
- El campo `description` debe ser concreto y accionable.

### F. MCP y Powers (si se usan)

- Si existe `.kiro/settings/mcp.json`, solo debe listar servidores realmente usados.
- Cualquier credencial o secreto en `mcp.json` debe usar `${VARIABLE}` (nunca texto plano) y `autoApprove` debe estar vacío (`[]`) o limitado.
- Si se instalaron **Powers** en Kiro, como no quedan en `.kiro/`, deben estar documentados en el `README.md` explicando qué power se usó y qué resolvió.

### G. Documentación (`README.md`) (Crítico)

- Debe incluir **instrucciones claras y exactas para ejecutar el proyecto en local** (instalación, ejecución y pruebas).
- Debe tener una sección titulada **`## Cómo usamos Kiro`** explicando concretamente cómo se utilizó cada función presente en el repo: Specs (SDD), Steering, Hooks, Skills, MCP y/o Powers.

---

## 2. QUÉ NO HACER (PROHIBIDO / DESCALIFICABLE O PENALIZADO)

1. **NO subir secretos, API keys, tokens ni contraseñas** en el código fuente, en `.kiro/steering/`, ni en `.kiro/settings/mcp.json`.
2. **NO ignorar `.kiro/` en `.gitignore`:** si no está en el repo público, el evaluador automático no ve tu trabajo con Kiro.
3. **NO programar la funcionalidad principal sin Spec** ni dejar tareas en `tasks.md` sin marcar como `Done` cuando ya estén listas (o marcarlas `Done` sin que el código las cumpla).
4. **NO usar hooks de tipo prompt** para correr pruebas o linters (gastan créditos innecesarios; usa comandos de shell).
5. **NO dejar `autoApprove` abierto** para todas las herramientas en servidores MCP locales.
6. **NO inventar uso de Powers o MCP en el README** si no se usaron realmente.
7. **NO depender de configuraciones ocultas** que impidan al jurado correr el proyecto siguiendo solo el `README.md`.

---

## 3. FORMATO DE SALIDA AL EJECUTAR ESTA SKILL

Al auditar el proyecto, responde siempre con este formato:

1. **Estado general:** `LISTO PARA ENTREGAR` o `FALTAN AJUSTES`.
2. **Bloqueantes críticos:** lista de lo que falta de «Lo mínimo» o fallos de seguridad.
3. **Mejoras que suman puntos:** steering, hooks, skills, MCP/Powers o detalles del README.
4. **Plan de corrección:** propón los cambios concretos y espera confirmación antes de editar archivos.
