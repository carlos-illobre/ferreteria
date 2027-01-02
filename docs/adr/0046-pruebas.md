# ADR-0046 — Pruebas: nacen de los requerimientos; el código que no ejercitan se elimina

- **Estado:** Aceptado (arquitectura)
- **Fecha:** 2026-12-16
- **Requerimientos relacionados:** RNF-26, RNF-28; ADR-0016, ADR-0019, ADR-0022, ADR-0025, ADR-0028, ADR-0041, ADR-0043

## Contexto
Las pruebas tienen que detectar cambios accidentales sin frenar a los agentes. Criterios en el orden
del [README](README.md#criterios-de-las-decisiones-de-arquitectura): seguridad primero; código para
agentes antes que recursos.

## Alternativas consideradas
| Alternativa | A favor | En contra |
|---|---|---|
| **Pocos tipos: reglas, casos de uso, seguridad, parsers, base, stores, visuales y pocos recorridos completos** | Cubre lo que maneja plata y datos; rápidas; un agente sabe dónde va cada prueba | Los componentes no tienen pruebas propias (las cubren las visuales) |
| Pruebas unitarias de cada componente visual | Cubren detalles de la pantalla | Se rompen con cada cambio sin encontrar errores; duplican las visuales |
| Muchos datos simulados (mocks) en cada prueba | Aíslan cada pieza | Prueban la simulación, no el código; muchos archivos |
| Un porcentaje mínimo de cobertura con exclusiones | Menos pruebas | Deja código sin probar que nadie necesita |
| Pruebas de carga y en otros navegadores | — | Con 2 dispositivos y solo Chrome (RNF-04) no aportan |
| Pruebas contra un PostgreSQL real | Verifican la portabilidad | Frenan el desarrollo; la portabilidad la verifica la revisión de código (RNF-26) |

## Decisión
1. **Herramientas:** Vitest para todo lo que no es navegador; Playwright para pruebas visuales y
   recorridos completos (ADR-0016).
2. **Regla: las pruebas marcan el código que no aporta valor, y ese código se elimina.**
   - Cada prueba nace de un requerimiento (RF, RNF, caso de uso) o de un escenario real, y cita su ID.
     **No se escriben pruebas para cubrir código.**
   - La cobertura de caminos (branches) muestra qué código no ejercita ninguna de esas pruebas: ese
     código no aporta valor y **se borra**. Si en realidad cumple un requerimiento que todavía no tenía
     prueba, se agrega la prueba de ese requerimiento, no una hecha para tapar la línea.
   - No hay exclusiones de cobertura. `pnpm check` falla mientras quede código sin ejercitar.
   **Tipos de prueba:**

   | Tipo | Qué cubre | Cómo | Cobertura medida |
   |---|---|---|---|
   | Reglas del negocio (`src/shared`, reglas del backend) | Precio del renglón, redondeo del total, deuda, imputación, caja, pedidos, recepción, reportes | Tablas de casos: entrada → resultado | 100 % |
   | Casos de uso del backend | Cada GET y POST (ADR-0028): camino normal, datos inválidos, guardado repetido (`Idempotency-Key`), sin sesión | `app.request()` de Hono contra SQLite en memoria con datos inventados, sin red | 100 % |
   | Stores del frontend | Estado de cada pantalla: agregar, sacar, guardar, error al guardar, sesión vencida, sin conexión | El `api.ts` de la pantalla se reemplaza por sus `mocks/` en memoria; relojes simulados de Vitest para esperas (ADR-0027) | 100 % |
   | Seguridad | **Una prueba que recorre todas las rutas** y exige 401 sin sesión; origen distinto rechazado; límite de intentos de login; tamaños máximos (ADR-0043) | Vitest con `app.request()` | — |
   | Recetas de planillas | Cada pieza del motor; cada receta con su muestra inventada, igual que su lector de antes (ADR-0067) | Vitest | 100 % |
   | Base de datos | Todas las migraciones sobre una base vacía; los tipos del código coinciden con el esquema (ADR-0022) | Vitest con SQLite en memoria | — |
   | Pruebas visuales | Diseño aprobado de cada pantalla (ADR-0016) | Playwright contra la aplicación con los `mocks/` | — |
   | Recorridos completos (E2E), entre 5 y 8 | Vender y cobrar, recibir un pedido, contar stock, cobrar a un cliente, entrar con QR | Playwright contra el backend real con datos inventados y reloj fijo | — |

   Las piezas finas de `src/frontend/lib/` que tocan funciones del navegador (IndexedDB, SSE, cámara,
   visibilidad) las prueban los recorridos completos, y los componentes visuales, las pruebas visuales;
   ahí la cobertura no se mide con Vitest, pero la regla es la misma: lo que ninguna prueba ejercita se
   elimina.
3. **Sin código para caminos imposibles:** los datos se validan una sola vez, en la entrada (esquemas
   Valibot, ADR-0028); los tipos hacen imposibles los estados inválidos; las reglas confían en lo que
   reciben. Las fallas de infraestructura (disco lleno, base bloqueada) se manejan en **un solo lugar
   central** del backend, probado una vez.
4. **Trazabilidad:** el nombre de cada caso cita el ID que lo justifica (por ejemplo,
   `RF-PR-06: redondea el total hacia arriba al final`), y cada regla de los requerimientos funcionales
   tiene al menos un caso.
5. **Ubicación:** cada prueba va al lado de su archivo (`x.ts` → `x.test.ts`), con nombres que dicen qué
   regla verifica. Los recorridos completos van en `tests/e2e/`; las visuales siguen en `tests/visual/`.
6. **Dónde corre:**

   | Dónde | Qué | Tiempo |
   |---|---|---|
   | El agente, mientras trabaja | Las pruebas del archivo que tocó; las visuales solo de la pantalla que cambió (`-g <pantalla>`) | Instantáneo |
   | `pnpm check` (`pnpm test`, que falla si queda código sin probar) | Reglas, casos de uso, stores, seguridad, parsers y base | Segundos |
   | GitHub Actions en cada PR, trabajos en paralelo (salvo un cambio que es solo documentación, ADR-0041 §1) | Pruebas visuales y recorridos completos | Minutos, mientras se revisa el PR |

   En «Revisión», las pruebas de `pnpm test` corren en dos partes a la vez; el 100 % se exige sobre la
   cobertura de las dos juntas, con el mismo `vitest.config.ts` (ADR-0041 §1).
7. **Los `mocks/` en el build real, solo para el celular de muestra:** el celular del ingreso en la
   computadora es la aplicación misma dentro de un marco (`?demo=1`, lineamientos «Ingreso en la
   computadora»). En el build que habla con el backend, cada módulo con su gemelo en `mocks/` se usa a
   través de un conmutador (`tools/vite/demoMocks.ts`, `app/demo/`): responde el módulo real, salvo dentro de
   ese marco, que antes de arrancar carga aparte todos los `mocks/` y los pone en su lugar. `?demo=1` vale solo
   en un marco de una página del mismo sitio; ahí la aplicación no le pide nada al servidor (`/api/` responde
   como sin conexión y los eventos no se abren) y lo que guarda en el dispositivo queda en memoria del marco.
   Los `mocks/` no entran en la primera carga; el service worker los guarda como cualquier archivo del build
   (ADR-0036). Lo prueba `tests/e2e/demoPhone.spec.ts`.

## Justificación
- **Seguridad:** la prueba que recorre todas las rutas cubre sola cada ruta nueva; los casos de uso
  prueban sesión, validación y guardado repetido.
- **Batería, datos y velocidad:** no cambian; las pruebas no corren en los dispositivos.
- **Agentes:** cada prueba al lado de su archivo, en tablas y con el ID de la regla; un solo reemplazo
  del servidor por pantalla (sus `mocks/`, los mismos de las vistas previas y las visuales); el código sin
  probar lo señala la herramienta, no la memoria de nadie, y se borra o se prueba.
- **Recursos:** nada corre en la VPS; `pnpm check` sigue en segundos.

## Lo que se pierde
- Los `mocks/` de cada pantalla se mantienen junto al backend real (los usan los stores, las vistas
  previas y las visuales): un cambio en la API se refleja en los dos.
- Los componentes visuales no tienen pruebas de comportamiento propias; un error de interacción fuera
  de los recorridos completos lo encuentra la revisión.

## Se revisa si
- `pnpm check` tarda más de 60 s, o las pruebas de GitHub de un PR más de 10 minutos.
- Un error en producción no lo detectó ninguna prueba: se agrega el caso y se revisa el tipo que debió
  detectarlo.
