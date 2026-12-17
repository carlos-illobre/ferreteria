# ADR-0019 — Backend en TypeScript sobre Node.js

- **Estado:** Aceptado (arquitectura)
- **Fecha:** 2026-12-16
- **Requerimientos relacionados:** RF-PR-01 a RF-PR-11, RF-CC-04, RF-VE-09; RNF-10, RNF-11, RNF-13,
  RNF-14, RNF-20, RNF-24, RNF-26, RNF-27; Constitución art. 12

## Contexto
Usar el mismo lenguaje que el frontend no es un requisito. Lo que pesa: el cliente calcula al instante
algunas reglas que el servidor vuelve a aplicar al guardar, y la VPS es compartida con otras aplicaciones
(RNF-27). Carga mínima: `devices.concurrent` = 2, `sales.perDay` = 50.

Las reglas de `src/shared` (57 archivos, unas 1.180 líneas), por grupo:

| Grupo | Qué es | Archivos | Líneas |
|---|---|---|---|
| **(a) El cliente las calcula al instante** | Mientras se carga, o sobre lo que muestra cuando la persona lo cambia | 19 | 294 |
| **(b) Solo las necesita el servidor** | El cliente muestra lo que devuelve el servidor | 8 | 116 |
| **(c) Presentación o utilidades** | No son reglas del negocio | 15 | 100 |
| **(d) Tipos del contrato** | Lo que viaja entre cliente y servidor | 15 | 666 |

- **(a)** `sell/chargeTotal`, `sell/lineUnitPrice`, `sell/priceFromCost` (precio sugerido en el buscador,
  ADR-0029), `sell/manualPriceDeviation`, `sell/stepQuantity`, `sales/returnQuantity`,
  `sales/paperSaleProblems`, `customers/imputePayment` (reparto del pago mientras se escribe el monto),
  `orders/orderTotals`, `receive/lineCheck`, `receive/unitsToStock`, `count/isCountDifferent`; y las que
  la pantalla vuelve a calcular sobre lo que recibió cuando la persona cambia algo (con «Deshacer»):
  `invoices/invoiceState`, `invoices/invoiceSummary` (marcar pagada), `expenses/isTax`,
  `expenses/totalsByCategory` (sumar un costo), `lists/priceChangeKind` (filtrar los cambios),
  `orders/isOrderLate` y `catalog/isBelowMinStock` (también las usa el servidor: tarea diaria de atrasos,
  sugeridos por stock mínimo).
- **(b)** `customers/accountDebt`, `customers/accountLinePrice`, `customers/accountPurchases`,
  `customers/payAccount`, `receive/orderAfterReceiving`, `reports/grossMargin`, `reports/periodResult`,
  `sales/cashTotals`. El frontend las usa mientras trabaja con datos inventados.
- **(c)** `dates/*` (9), `arrays/*` (3), `admin/paramValue`, `lists/changeText`, `catalog/priceRise`,
  `expenses/sumAmounts`.

**Medición** (contenedor de desarrollo x86_64, no la VPS ARM): el mismo servidor mínimo en cada opción,
una ruta que lee 20 productos de una base SQLite de 50.000 y devuelve JSON, limitado a un núcleo.
«Normal» = 2 dispositivos, 4 pedidos por segundo durante 20 s; «pico» = 8 conexiones sin pausa durante 10 s.

| | Node 22 + Hono + better-sqlite3 | Bun 1.4 + Hono + `bun:sqlite` | Go 1.26 + `net/http` + SQLite en Go puro | Rust 1.97 + axum + rusqlite |
|---|---|---|---|---|
| Memoria en reposo | 59 MB | 25 MB | 9 MB | 4 MB |
| Memoria normal / pico | 57 / 67 MB | 29 / 47 MB | 10 / 18 MB | 5 / 7 MB |
| CPU en reposo | 0 en régimen (30 ms en los 10 s después de arrancar) | 10 ms en 10 s después de arrancar | 0 | 0 |
| CPU por pedido | 43 µs | 23 µs | 52 µs | 20 µs |
| Arranque hasta el primer pedido | 99 ms | 24–81 ms | 24 ms | 8 ms |
| Lo que va al servidor | Node (unos 200 MB) + build + módulo nativo | Bun (107 MB) + build | Binario de 10 MB | Binario de 2,7 MB |
| Compilar desde cero | segundos (Vite) | segundos | 19 s | 73 s |

Sin verificar: una imagen `node:*-slim` ocupa unos 200 MB; JVM arranca con 100 MB o más; C# compilado de
antemano, 20–30 MB.

## Alternativas consideradas
| Criterio (en orden) | **TypeScript en Node** | TypeScript en Bun | Go | Rust |
|---|---|---|---|---|
| 1. Seguridad y disponibilidad | Muy probado, pero **muchas dependencias de npm** (riesgo de cadena de suministro, acotado por ADR-0043) | Más joven en servidores; sin `better-sqlite3`; mismas dependencias de npm | Biblioteca estándar fuerte; pocas dependencias | **Al menos igual que Node:** memoria segura verificada al compilar y muchas menos dependencias |
| 2. Batería y datos | (a) queda en TypeScript en el cliente | Igual | Igual | Igual; (a) en WASM sumaría un segundo lenguaje al build y un archivo que bajar antes de calcular |
| 3. Velocidad | Menos de 1 ms con esta carga; no cambia `time.server` | Igual | Igual | Igual |
| 4. Agentes | **Un lenguaje**: (a) y (d) una sola vez; mismo ESLint, formato y límites; lo que mejor escriben | Igual que Node; menos documentación | (a) **dos veces**, (d) generado; dos juegos de convenciones y herramientas | (a) dos veces o en WASM; (d) generado; el *borrow checker* alarga cada cambio; compilar tarda |
| 5. Disco | Imagen de unos 200 MB | Parecido | Unos 12 MB | Unos 5 MB |
| 6. Memoria | 60–70 MB | 25–47 MB | 9–18 MB | 4–7 MB |
| 7. CPU | Despreciable (0,02 % de un núcleo); 0 en reposo | Despreciable | Despreciable | Despreciable |
| Ecosistema | Hono, Kysely (SQLite y PostgreSQL), openid-client, SimpleWebAuthn, SheetJS (`.xls` y `.xlsx`), SSE | Lo mismo, con `bun:sqlite` y un dialecto de Kysely de la comunidad | `.xls` viejo: librerías poco mantenidas | axum, sqlx/rusqlite, OIDC, webauthn-rs, calamine |

Deno: como Bun, menos estable y con compatibilidad con SQLite nativo menos probada. Python, Kotlin/Java y
C#: los mismos problemas que Go, con más consumo. Con Go o Rust, lo más barato sería (a) duplicado con
casos de prueba en JSON que corren los dos lados, (b) solo en el servidor y (d) generado: rompe «una
regla en un solo lugar» (art. 12) para 19 archivos.

## Decisión
1. El backend se escribe en **TypeScript estricto** sobre **Node.js LTS** (la LTS activa al empezar la
   construcción, fijada en `package.json` → `engines` y en `.nvmrc`).
2. **Reparto de las reglas:** (a) y (d) una sola vez en `src/shared/`, usadas por los dos lados; (b) pasan
   a `src/backend/<feature>/` al conectar cada pantalla; (c) formatos en `src/frontend/`, utilidades que
   usan los dos lados en `src/shared/`. Lo verifica la revisión de cada PR de construcción.
3. **El servidor es la autoridad:** recalcula todo lo que el cliente muestra antes de guardarlo.
4. Cada entrada del servidor se valida en tiempo de ejecución (Valibot, ADR-0028).
5. Los indicadores de RNF-27 se miden desde el MVP con las métricas de ADR-0024.

## Justificación
- **Agentes** (criterio 4) decide: un lenguaje; cada regla y cada tipo en un lugar; un agente que cambia
  el redondeo toca un archivo y los dos lados quedan iguales.
- **Seguridad** (1): Node no gana (Rust está al menos a la par); el riesgo de npm se acota con ADR-0043.
- **Batería, datos y velocidad** (2, 3): empate; pasar (b) al servidor achica el JavaScript del cliente.
- **Disco, memoria, CPU** (5–7): lo que Rust ahorra es poco en términos absolutos (unos 55 MB de 12 GB de
  memoria y unos 200 MB de los 178 GB libres de disco); el gasto grande está en el motor de contenedores (ADR-0045).

## Lo que se pierde
- Unos 50–60 MB de memoria y unos 190 MB de disco frente a Go o Rust.
- Validar en tiempo de ejecución es un paso que TypeScript no da solo.

## Se revisa si
`time.server` supera su umbral por causa del entorno; `server.rssIdle` > 100 MB, `server.rssBusy`
> 150 MB, `server.cpuIdle` > 1 s por hora o `image.bytes` > 300 MB; o Bun suma años de uso estable en
servidores (ahorra la mitad de la memoria sin cambiar de lenguaje).
