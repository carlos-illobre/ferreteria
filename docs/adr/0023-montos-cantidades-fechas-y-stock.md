# ADR-0023 — Montos, cantidades, fechas, stock y punto de enganche de la auditoría

- **Estado:** Aceptado (arquitectura)
- **Fecha:** 2026-12-16
- **Requerimientos relacionados:** RF-PR-01, RF-PR-06, RF-VE-07, RF-VE-18, RF-VE-19, RF-IN-01, RF-LP-12, RF-RE-04, RF-CO-05; RNF-25; RF-AU-01, RF-AU-12

## Contexto
Las listas traen precios con hasta 4 decimales (7.399,9021). El total se redondea hacia arriba a un
múltiplo ($1000, RF-PR-06): en coma flotante, un total de exactamente 1000 puede dar 1000,0000000001 y
redondearse a 2000. Los fraccionables se venden en pasos (100 g, 0,5 m): 0,1 + 0,2 da
0,30000000000000004. La auditoría (ADR-0050) se suma sin rehacer nada.

## Alternativas consideradas
| Alternativa | A favor | En contra |
|---|---|---|
| Todo en coma flotante | Sin cambios | El error de redondeo puede cobrar $1000 de más |
| Todo en enteros, también los cálculos | Exacto | El precio por unidad sin redondear (RF-PR-01) no es entero; multiplicaciones que pasan el límite seguro de JavaScript; reescribir las reglas |
| Decimales exactos (librería) | Exacto | Librería y sintaxis nueva en cada regla; más peso en el cliente |
| **Guardar en enteros, calcular en coma flotante y llevar a centavos antes de redondear hacia arriba** | Corrige el único caso dañino en un lugar; las reglas casi no cambian | Diferencias de menos de medio centavo (a favor del cliente) |

## Decisión
1. **Montos como enteros:** importes en **centavos**; precios de lista en **diezmilésimos de peso**
   (exactos como vienen en la planilla); porcentajes en centésimos (10,5 % = 1050).
2. **Cálculos** en coma flotante con las reglas de `src/shared`. **Antes de todo redondeo hacia arriba**
   (`chargeTotal`) el importe se lleva a centavos enteros (`Math.round(x × 100)`) y recién ahí se aplica
   el múltiplo. Un solo lugar del código (RF-PR-06).
   - **Excepción: los descuentos del pedido, uno sobre otro** (RF-CO-05). Se calculan con enteros (`BigInt`,
     `src/shared/orders/discountChain.ts`) y se redondea una sola vez, al centavo: el total del pedido y lo que se compara con la
     factura son exactos. Se guardan en dos columnas: `discount_e2`, el equivalente (medio para arriba: 10+5+3 = 1707), que
     leen el precio y todo lo demás, y `discount_chain`, cada uno (JSON), solo si son más de uno. La cadena vale mientras su
     equivalente sea el guardado; si no (la escribió una versión anterior), vale el equivalente. El precio de venta usa siempre
     el equivalente, igual en el dispositivo y en el servidor (RF-PR-13).
3. **Cantidades** como enteros en **milésimos** de su unidad (100 g = 100 en kg×1000; 1 unidad = 1000).
4. **Stock:** libro de movimientos que no se edita (venta, devolución, recepción, conteo, baja) +
   **saldo** en el producto, actualizados en la misma transacción.
5. **Fechas:** instantes en UTC (ISO 8601); el **día del negocio** (ventas del día, caja, ventas
   diferidas, reportes) se calcula en `America/Argentina/Buenos_Aires` y lo da el servidor. Las fechas
   que pide la funcionalidad (hora de la venta, fecha del conteo, del pago) son datos del negocio.
6. **Quién, como dato del negocio:** solo seis casos guardan el usuario en su tabla: precio
   a mano, reporte de Sugerencias, anomalía, movimiento de stock, apertura y cierre de caja, y la venta (RF-VE-19).
   - **La venta tiene dos columnas:** `charged_by`, quién la cobró, y `loaded_by`, quién cargó una en papel. Son dos cosas distintas: en una sola,
     Reportes contaría como vendedor a quien pasó el cuaderno. Vacías: no se sabe (también lo que escribe una versión anterior).
   - **Las de antes** se completan al arrancar, ya sirviendo (`src/backend/sell/onStart.ts`): es la única lectura del registro desde el negocio, y no lo
     cambia. Solo mira cobros hechos, «Registrar igual» y ventas en papel cargadas; no toca una venta que ya lo dice. Corre en cada arranque,
     para lo que la versión anterior haya escrito mientras convivían.
7. **Auditoría:** fuera de esos seis casos, ninguna tabla del negocio guarda quién hizo la operación. Toda
   escritura pasa por la conexión de la base, en la transacción del pedido, que conoce la sesión: ahí toma el antes y
   el después el módulo aparte `src/modules/audit/` (ADR-0050), con sus propias tablas (`audit_entry`, `audit_change`),
   sin tocar las del negocio. Cada ruta que cambia algo lo declara en una línea, `audit("…")`, junto a su permiso. Los
   seis casos siguen siendo datos del negocio; el registro tiene además la acción de la persona (RF-AU-12).
8. **La unidad de venta** (RF-VE-18). `product.unit` y `unit_content_milli`: cuánto de esa unidad trae lo que dice la lista. Sin contenido, la unidad
   (si hay) es la de la lista y no se cambia.
   - **El precio de lista se guarda como viene.** Por unidad de venta se divide en un solo lugar (`perSaleUnit`), igual en la fila del catálogo y en el
     servidor (RF-PR-13), sin redondear: `$ 50.000 ÷ 3` por 3 vuelve a dar $ 50.000. El único redondeo sigue siendo el del total.
   - **Cada renglón vendido y cada movimiento guardan su unidad y su contenido;** vacíos, son lo que dice la lista. `contentFor` y `productUnits`
     comparan lo escrito con el producto de hoy: en la misma unidad, uno a uno; en otra, por lo que trae cada una.
   - **El dispositivo dice en qué unidad mostró la cantidad, nunca cuánto trae:** eso lo sabe el servidor, del producto o del libro de stock (movimiento
     `unit`). Una unidad que el producto nunca tuvo se rechaza (`unit_changed`).
   - **Al cambiar, el saldo y el mínimo se multiplican** y se llevan a milésimos. Si se vuelve atrás sin cambios en el medio, los dos son exactamente
     los de antes (el movimiento `unit` guarda el mínimo que había). En la misma unidad con otro contenido, quien lo cambia dice si estaba mal (`isCorrection`): si
     falta y hay stock o mínimo, se rechaza (`stock_unsaid`).
   - `units_per_pack` es otra cosa: cuántas unidades de la lista vienen por caja. Lo pisa cada lista; lo que eligió una persona, no. Al recibir se
     multiplican.
   - **Si un lector empieza a dar la unidad,** hay que decidir antes qué pasa con el stock y las ventas de los productos ya convertidos: hoy la de la lista
     reemplaza a la elegida y el saldo queda con el mismo número.

## Justificación
- **Seguridad de los datos:** desaparece el único error dañino (cobrar un múltiplo de más).
- **Agentes:** el redondeo y la conversión viven en un archivo; las unidades van en `src/CONVENTIONS.md`
  (glosario) y en el nombre de cada columna (`amount_cents`, `list_price_e4`, `quantity_milli`).
- **KISS:** sin librería de decimales; las reglas actuales siguen; la auditoría se agrega con un cambio
  chico.

## Lo que se pierde
- Convertir de enteros a números para mostrar y calcular (una función por unidad, en `src/shared`).
- Diferencias de menos de medio centavo antes del redondeo final, siempre a favor del cliente.
