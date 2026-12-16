# ADR-0044 — Lenguaje del backend, revisado por el uso de recursos del servidor: se mantiene TypeScript en Node

- **Estado:** Aceptado (arquitectura)
- **Fecha:** 2026-12-16
- **Requerimientos relacionados:** RNF-27 (nuevo), RNF-11, RNF-13, RNF-14, RNF-20, RNF-26; Constitución art. 12
- **Revisa:** ADR-0019 (no lo analizó con Rust ni con RNF-27); el resultado no cambia la decisión

## Contexto
El responsable pidió dos cosas: que ADR-0019 analice Rust, y que el servidor use **CPU, memoria y disco
de forma óptima** porque en la VPS van a correr más aplicaciones (RNF-27). Las alternativas se pesan con
el orden de criterios del responsable ([README](README.md#criterios-de-las-decisiones-de-arquitectura)):
seguridad y disponibilidad, batería y datos, velocidad, agentes, disco, memoria, CPU.

Lo que más pesa al cambiar de lenguaje son las reglas de `src/shared` que usa el cliente. Hoy son 57
archivos y unas 1.180 líneas. Clasificados:

| Grupo | Qué es | Archivos | Líneas | Dónde va (con cualquier lenguaje) |
|---|---|---|---|---|
| **(a) El cliente las necesita antes de guardar** | Respuesta al instante mientras se carga | 12 | 189 | `src/shared/` (el cliente las usa; el servidor las vuelve a aplicar al guardar) |
| **(b) Solo las necesita el servidor** | El cliente muestra lo que devuelve el servidor | 15 | 221 | `src/backend/<feature>/` (se sacan del cliente: menos JavaScript que bajar) |
| **(c) Presentación o utilidades** | No son reglas del negocio | 15 | 100 | Formatos y textos en `src/frontend/`; fechas y listas, en `src/shared/` si las usan los dos lados |
| **(d) Tipos del contrato** | Lo que viaja entre cliente y servidor | 15 | 666 | `src/shared/<feature>/types.ts` (con otro lenguaje, se generan desde un solo origen) |

- **(a)** `sell/chargeTotal`, `sell/lineUnitPrice`, `sell/priceFromCost` (precio sugerido en el
  buscador, con el catálogo en el dispositivo, ADR-0029), `sell/manualPriceDeviation`,
  `sell/stepQuantity`, `sales/returnQuantity`, `sales/paperSaleProblems`, `customers/imputePayment`
  (cómo se reparte un pago mientras se escribe el monto), `orders/orderTotals`, `receive/lineCheck`,
  `receive/unitsToStock`, `count/isCountDifferent`.
- **(b)** `customers/accountDebt`, `customers/accountLinePrice`, `customers/accountPurchases`,
  `customers/payAccount`, `receive/orderAfterReceiving`, `catalog/isBelowMinStock`, `expenses/isTax`,
  `expenses/totalsByCategory`, `invoices/invoiceState`, `invoices/invoiceSummary`,
  `lists/priceChangeKind`, `orders/isOrderLate`, `reports/grossMargin`, `reports/periodResult`,
  `sales/cashTotals`.
- **(c)** `dates/*` (9), `arrays/*` (3), `admin/paramValue`, `lists/changeText`, `catalog/priceRise`,
  `expenses/sumAmounts`.

Hoy el frontend usa también las de (b) porque trabaja con datos inventados; al conectar cada pantalla,
esas reglas pasan al servidor.

**Medición propia** (2026-12-16, en el contenedor de desarrollo: x86_64, 4 núcleos; **no en la VPS
ARM**). El mismo servidor mínimo en cada opción: una ruta que lee 20 productos de una base SQLite de
50.000 y devuelve JSON. Proceso limitado a un núcleo. «Normal» = 2 dispositivos, 4 pedidos por segundo
durante 20 s; «pico» = 8 conexiones sin pausa durante 10 s.

| | Node 22 + Hono + better-sqlite3 | Bun 1.4 + Hono + `bun:sqlite` | Go 1.26 + `net/http` + SQLite en Go puro | Rust 1.97 + axum + rusqlite |
|---|---|---|---|---|
| Memoria en reposo | 59 MB | 25 MB | 9 MB | 4 MB |
| Memoria normal / pico | 57 / 67 MB | 29 / 47 MB | 10 / 18 MB | 5 / 7 MB |
| CPU en reposo | 0 en 60 s, ya en régimen (30 ms en los 10 s después de arrancar) | 10 ms en 10 s después de arrancar | 0 | 0 |
| CPU por pedido | 43 µs | 23 µs | 52 µs (SQLite en Go puro) | 20 µs |
| Arranque hasta el primer pedido | 99 ms | 24–81 ms | 24 ms | 8 ms |
| Lo que hay que llevar al servidor | Node (unos 200 MB instalado) + el build + el módulo nativo | Bun (107 MB, un archivo) + el build | Un binario de 10 MB | Un binario de 2,7 MB |
| Compilar desde cero (este servidor mínimo) | segundos (Vite) | segundos | 19 s | 73 s |

Sin verificar (de memoria): una imagen `node:*-slim` ocupa unos 200 MB en disco; una imagen con solo un
binario estático, lo que pesa el binario. Java o Kotlin en la JVM arrancan con 100 MB o más; C# compilado
de antemano, unos 20–30 MB.

## Alternativas consideradas
| Criterio (en orden) | **TypeScript en Node** | TypeScript en Bun | Go | Rust |
|---|---|---|---|---|
| 1. Seguridad y disponibilidad | Muy probado, pero con **muchas dependencias de npm**: la cadena de suministro es un riesgo real (se acota: ADR-0043) | Más joven: menos años de uso en servidores; `better-sqlite3` no corre, hay que usar `bun:sqlite`; mismas dependencias de npm | Biblioteca estándar fuerte (HTTP, cripto); pocas dependencias | **Al menos igual que Node:** seguridad de memoria verificada al compilar y muchas menos dependencias |
| 2. Batería y datos | Igual en todas: (a) queda en TypeScript en el cliente. Preguntarle al servidor en cada tecla gastaría batería y datos: descartado | Igual | Igual | Igual. Compilar (a) a WASM para el navegador suma un segundo lenguaje al build del frontend y un archivo que bajar e iniciar antes de calcular (sin medir: pocos KB si solo hay números; decenas de KB con objetos y textos, contra el límite de 100 KB) |
| 3. Velocidad | Todas responden en menos de 1 ms con esta carga; ninguna cambia `time.server` (0,2 s) | Igual | Igual | Igual |
| 4. Agentes | **Un lenguaje**: (a) y (d) una sola vez; mismo ESLint, formato y límites; lo que mejor escriben | Igual que Node; menos ejemplos y documentación | (a) **dos veces** (189 líneas en TS y en Go), (d) generado desde Go; dos juegos de convenciones y de herramientas; Go lo escriben muy bien | (a) dos veces o en WASM; (d) generado; el compilador atrapa mucho, pero el *borrow checker* hace que un cambio lleve más vueltas; compilar tarda |
| 5. Disco | Imagen de unos 200 MB (sin verificar) | Parecido | Unos 12 MB | Unos 5 MB |
| 6. Memoria | 60–70 MB | 25–47 MB | 9–18 MB | 4–7 MB |
| 7. CPU | Despreciable con 4 pedidos por segundo (0,02 % de un núcleo); 0 en reposo ya en régimen | Despreciable | Despreciable | Despreciable |
| Ecosistema necesario | Todo probado: Hono, Kysely (SQLite y PostgreSQL), arctic, SimpleWebAuthn, SheetJS (`.xls` y `.xlsx`), SSE | Lo mismo, con `bun:sqlite` y un dialecto de Kysely de la comunidad | HTTP, SSE, OIDC, WebAuthn, `.xlsx`: sí; `.xls` viejo: librerías poco mantenidas | axum, sqlx/rusqlite, OIDC, webauthn-rs, calamine (`.xls` y `.xlsx`): sí |

Si se eligiera Go o Rust, la forma más barata es: (a) duplicado con **casos de prueba en JSON** que corren
los dos lados (una regla, dos implementaciones verificadas contra los mismos casos), (b) solo en el
servidor, (d) generado. Es posible, pero rompe «una regla en un solo lugar» (art. 12) para 12 archivos.

## Decisión
1. **Se mantiene TypeScript en Node LTS** (ADR-0019). En seguridad (1) Rust y Go están al menos a la
   par; en 2 y 3 todas empatan. **La decisión se apoya en el criterio 4 (agentes):** un solo lenguaje,
   reglas y tipos escritos una vez, builds rápidos. Lo que Rust ahorra en esta máquina es poco en
   términos absolutos: unos 55 MB de 12 GB de memoria y unos 200 MB de los 178 GB libres de disco.
2. **Las reglas se reparten** según la tabla de grupos: (a) en `src/shared/`; (b) pasan a
   `src/backend/<feature>/` al conectar cada pantalla (el cliente baja menos código); (c) formatos en el
   frontend y utilidades comunes en `src/shared/`; (d) en `src/shared/`. Lo verifica la revisión de cada
   PR de construcción.
3. **El ahorro de memoria grande no está en el lenguaje sino en el motor de contenedores** (247 MB
   medidos en la VPS para la otra aplicación, contra 60 MB del proceso): lo revisa ADR-0045.
4. Los indicadores de RNF-27 (`server.rssIdle`, `server.rssBusy`, `server.cpuPerRequest`,
   `server.cpuIdle`, `image.bytes`) se miden desde el MVP con las métricas de ADR-0024 (sin
   temporizadores: al vaciar las métricas de cada hora).
5. **Otros ADR aceptados que toca RNF-27:**
   | ADR | Efecto | Qué se propone |
   |---|---|---|
   | 0019 | Lenguaje | Se mantiene (este ADR) |
   | 0032 | Docker sin root por aplicación: el mayor gasto de memoria | ADR-0045 |
   | 0024 | Métricas | Nota con fecha al aprobar este ADR: suma los indicadores de RNF-27 |
   | 0041 | Imagen base | La más chica que sirva; `image.bytes` medido en CI (nota con fecha al aprobar ADR-0045) |
   | 0021, 0022 | SQLite dentro del proceso: sin servidor de base | A favor; nada que cambiar |
   | 0026 | Fotos achicadas en el dispositivo | A favor; `db.growthPerMonth` y `storage.used` lo vigilan |
   | 0028 | Compresión de respuestas: CPU del servidor a cambio de datos móviles | Se mantiene: datos (2) va antes que CPU (7); los archivos del frontend van ya comprimidos desde el build |
   | 0039 | Reportes calculados al abrir | Se mantiene: CPU despreciable con este volumen |
   | 0043 | Registros con tope | A favor; nada que cambiar |

## Justificación
- **Agentes** (4) va antes que disco, memoria y CPU en el orden del responsable: un solo lenguaje
  mantiene cada regla y cada tipo en un lugar. En seguridad (1) Node no gana: Rust está al menos a la
  par; el riesgo de npm se acota con ADR-0043.
- **Memoria y CPU:** 60–70 MB y CPU despreciable dejan lugar de sobra en 12 GB; lo que más pesa es el
  motor de contenedores (ADR-0045).
- **Batería y datos:** pasar (b) al servidor achica el JavaScript del cliente.

## Lo que se pierde
- Unos 50–60 MB de memoria y unos 190 MB de disco frente a Go o Rust.
- **Se revisa si** `server.rssIdle` > 100 MB, `server.rssBusy` > 150 MB, `server.cpuIdle` > 1 s por
  hora o `image.bytes` > 300 MB; o si Bun suma años de uso estable en servidores (ahorra la mitad de la
  memoria sin cambiar de lenguaje).
