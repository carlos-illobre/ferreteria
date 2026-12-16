# ADR-0040 — Pruebas con backend: Vitest, base inventada en memoria y vistas previas en la VPS

- **Estado:** Propuesto
- **Fecha:** 2026-12-16
- **Requerimientos relacionados:** RNF-18, RNF-26; Constitución 2.1.2; ADR-0011, ADR-0015, ADR-0016, ADR-0022, ADR-0028
- **Revisa:** ADR-0016 (estados del servidor), ADR-0015 (vistas previas por rama)

## Contexto
Hoy el frontend lee datos inventados de `features/*/mocks` y las vistas previas de cada rama son
estáticas en GitHub Pages (ADR-0015). Con el backend: las reglas y los casos de uso necesitan pruebas;
las pruebas visuales (ADR-0016) y las vistas previas necesitan datos; RNF-18 pide que las pruebas usen
siempre datos inventados en una base aparte. No hay pruebas contra PostgreSQL (RNF-26).

## Alternativas consideradas
| Tema | Alternativa | A favor | En contra |
|---|---|---|---|
| Ejecutor | **Vitest** (MIT) | Usa la configuración y los alias de Vite; TypeScript sin pasos | Una dependencia más |
| | `node:test` | Viene con Node | Sin los alias de Vite; configuración aparte |
| Casos de uso | **`app.request()` de Hono contra SQLite en memoria** con las migraciones y datos inventados | Prueba la ruta, la validación y la base de verdad; sin servidor ni mocks | Cada prueba crea su base (milisegundos) |
| | Mocks de la capa de datos | Rápidas | No prueban las consultas; código de prueba que mantener |
| Datos de pantallas | **Backend real con una base inventada** (`seed`) | Un solo origen de datos; prueba también el contrato | Hay que arrancar el backend en la prueba |
| | Seguir con los mocks del frontend | Ya existen | Dos fuentes de verdad; los mocks se desvían del backend |
| Vistas previas | **Una instancia por PR en la VPS**, con su base inventada | El responsable sigue navegando cada rama | Memoria en la VPS por PR abierto (Q-92) |
| | Solo `main` publicado | Simple | El responsable revisa recién después de aprobar |
| | Mocks solo para vistas previas | GitHub Pages gratis | Vuelven las dos fuentes de verdad |

## Decisión
1. **`pnpm test`** (Vitest), dentro de `pnpm check`: reglas de `src/shared` y casos de uso del backend.
   Cada prueba de caso de uso crea una base SQLite en memoria con las migraciones, carga lo que necesita
   con funciones de `src/backend/<feature>/test/` y llama a la ruta con `app.request()`.
2. **Datos inventados:** `pnpm seed` crea una base con los datos de los mocks actuales (que pasan de
   `features/*/mocks` a `src/backend/seed/`), con la hora fija. Los mocks del frontend se borran a medida
   que cada pantalla se conecta.
3. **Pruebas visuales** (ADR-0016): corren contra el build servido por el backend con la base
   inventada; los estados que manda el servidor se alcanzan con datos de la base, no con código de
   prueba.
4. **Vistas previas:** al abrir o actualizar un PR, el workflow levanta en la VPS una instancia
   `ferrebress-preview@<pr>` con su propia base inventada en `/srv/ferrebress/previews/<pr>/`, bajo
   `https://<dominio>/ramas/<pr>/`. Al cerrar el PR se borra (eventos del PR, sin temporizadores). Usuario
   del sistema y archivos separados de la base real (RNF-18).

## Justificación
- **Agentes:** un solo origen de datos; una prueba de caso de uso lee como el caso de uso.
- **KISS:** sin mocks del backend ni servicios externos; Vitest reutiliza Vite.
- **Revisión:** el responsable sigue revisando cada rama navegándola, ahora con el backend real.

## Lo que se pierde
- Cada PR abierto ocupa unos 60 MB de memoria en la VPS mientras está abierto.
- Las vistas previas dejan de estar en GitHub Pages: dependen de la VPS.
- **Se revisa si** la memoria de la VPS pasa el 70 % con las vistas previas abiertas.
