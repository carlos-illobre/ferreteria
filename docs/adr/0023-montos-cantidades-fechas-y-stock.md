# ADR-0023 — Montos, cantidades, fechas, stock y lugar para la auditoría futura

- **Estado:** Aceptado (arquitectura)
- **Fecha:** 2026-12-16
- **Requerimientos relacionados:** RF-PR-01, RF-PR-06, RF-VE-07, RF-IN-01, RF-LP-12, RF-RE-04; RNF-25

## Contexto
Las listas traen precios con hasta 4 decimales (ERPA: 7.399,9021). El total de la venta se redondea
hacia arriba a un múltiplo ($1000, RF-PR-06). Con números de coma flotante, un total que es
exactamente 1000 puede calcularse como 1000,0000000001 y redondearse a 2000. Los fraccionables se
venden en pasos (100 g, 0,5 m): sumar 0,1 + 0,2 da 0,30000000000000004. Además, la auditoría
(quién y cuándo) quedó fuera del MVP, pero tiene que poder sumarse después sin rehacer nada.

## Alternativas consideradas
| Alternativa | A favor | En contra |
|---|---|---|
| Todo en coma flotante, tal cual hoy | Sin cambios | El error de redondeo puede cobrar $1000 de más |
| Todo en enteros, también los cálculos | Exacto | El precio por unidad sin redondear (RF-PR-01) no es entero; multiplicaciones que pasan el límite seguro de JavaScript; reescribir las reglas |
| Decimales exactos (librería decimal) | Exacto | Librería y sintaxis nueva en cada regla; más peso en el cliente |
| **Guardar en enteros, calcular en coma flotante y llevar a centavos antes de redondear hacia arriba** | Corrige el único caso dañino con un cambio en un lugar; las reglas de hoy casi no cambian | Diferencias de menos de medio centavo en el paso a centavos (a favor del cliente) |

## Decisión
1. **Montos guardados como enteros:** importes en **centavos**; precios de lista en **diezmilésimos de
   peso** (exactos como vienen en la planilla). Porcentajes como enteros en centésimos (10,5 % = 1050).
2. **Cálculos** en coma flotante con las reglas de `src/shared`. **Antes de todo redondeo hacia arriba**
   (`chargeTotal`) el importe se lleva a centavos enteros (`Math.round(x × 100)`) y recién ahí se aplica
   el múltiplo. Un solo lugar del código (RF-PR-06).
3. **Cantidades** guardadas como enteros en **milésimos** de su unidad (100 g = 100 en kg×1000; 1 unidad
   = 1000). El stock se suma en enteros.
4. **Stock:** libro de movimientos que no se edita (venta, devolución, recepción, conteo, baja) +
   **saldo** en el producto, actualizados en la misma transacción.
5. **Fechas:** los instantes en UTC (ISO 8601); el **día del negocio** (ventas del día, caja, ventas
   diferidas, reportes) se calcula en la zona `America/Argentina/Buenos_Aires` y lo da el servidor.
   Las fechas que pide la funcionalidad (hora de la venta, fecha del conteo, del pago) son **datos del
   negocio**, no auditoría.
6. **Quién, como dato del negocio:** solo los cinco casos que pide la funcionalidad guardan el usuario
   (`user_id`) en su propia tabla: precio a mano, reporte de Sugerencias, anomalía, movimiento de stock,
   apertura y cierre de caja. Es dato del negocio, no auditoría: no depende de que la auditoría exista.
7. **Auditoría (fuera del MVP):** nada más guarda quién hizo la operación. Para sumarla después sin
   rehacer: toda escritura pasa por la transacción del pedido, que ya conoce la sesión; la auditoría
   futura será **un módulo aparte** que se engancha a ese único punto declarado (`audit_log` en su
   propia tabla), sin tocar las tablas del negocio.

## Justificación
- **Agentes:** la regla de redondeo y la conversión viven en un solo archivo; las unidades de
  almacenamiento quedan escritas en `src/CONVENTIONS.md` (glosario) y en el nombre de cada columna
  (`amount_cents`, `list_price_e4`, `quantity_milli`).
- **Corrección:** el único error dañino (cobrar un múltiplo de más) desaparece.
- **KISS:** sin librería de decimales; las reglas actuales siguen.
- **Auditoría:** el punto único de escritura deja agregarla con un cambio chico.

## Lo que se pierde
- Pasar de enteros a números para mostrar y calcular (una función por unidad, en `src/shared`).
- Diferencias de menos de medio centavo antes del redondeo final, siempre a favor del cliente.
