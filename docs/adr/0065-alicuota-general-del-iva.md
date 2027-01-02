# ADR-0065 — La alícuota general del IVA, guardada en cada producto que la sigue

- **Estado:** Aceptado (arquitectura)
- **Fecha:** 2027-01-01
- **Requerimientos relacionados:** RF-PR-15, RF-PR-16, RF-LP-05, RF-LP-06, RF-RE-02, RF-CC-04; ADR-0021 §3, ADR-0029, ADR-0039

## Contexto
La alícuota sale de la lista del proveedor si la dice por producto (IXNOVA: 21 % y 10,5 %); si no (ERPA, 3GE, un provisorio),
del parámetro «IVA» de Administración. La leen el catálogo de los dispositivos, el cobro, los pedidos, la recepción, los reportes
y las cuentas corrientes. Las migraciones en horario de servicio solo agregan, y la versión anterior tiene que poder seguir andando.

## Alternativas consideradas
| Alternativa | A favor | En contra |
|---|---|---|
| `vat_rate_e2` nula = «la general», resuelta al leer | Un dato menos; guardar el parámetro no toca productos | En SQLite, aceptar nulos es rehacer la tabla; la versión anterior leería nulo como 0 %: precios sin IVA; cada consulta tiene que resolverla; igual hay que marcar los productos para los dispositivos |
| **`vat_rate_e2` siempre con la que rige, más una marca de quién sigue a la general** | Solo agrega; la versión anterior lee bien; ninguna lectura cambia | Guardar el parámetro escribe esos productos (miles, una vez cada tanto) |

## Decisión
1. `product.vat_rate_e2` es siempre la alícuota en uso. `product.is_vat_general` = 1: su lista no la dice y sigue al parámetro. Un
   receta que no la conoce devuelve `null` (ADR-0067); la importación pone la del parámetro y la marca.
2. **Guardar el parámetro** (`changeGeneralVat`), en la misma transacción: anota la anterior en `general_vat_change`, escribe la nueva
   en los productos marcados y les sube la versión del catálogo; después avisa a los dispositivos (ADR-0029 §3).
3. **Cuál era en un momento** la dice un solo lugar, `src/backend/app/vatRateAt.ts`, hacia atrás: la primera lista posterior que la
   cambió (`vat_rate_change`, con `was_vat_general`) y, si era la general, el primer cambio posterior del parámetro. Lo usan el costo
   de una venta escrita después (ADR-0039 §2) y «Compras».
4. **Un renglón de pedido** guarda la alícuota y si su precio incluye IVA junto con el precio (RF-LP-16). Un borrador usa la de hoy.
5. **Lo ya importado:** la migración marca los productos con 21 % de las listas cuyo parser no la dice (`erpa`, `3ge`) y los
   provisorios. Ninguna alícuota cambia.

## Justificación
- **Seguridad de los datos:** la versión anterior y una vuelta atrás leen la alícuota correcta.
- **Agentes:** las consultas siguen leyendo una columna; la regla nueva vive en la importación, en guardar y en `vatRateAt`.

## Lo que se pierde
- Cambiar el parámetro hace que cada dispositivo baje de nuevo los productos que la siguen.
- Un producto nuevo importado por la versión anterior, si se vuelve atrás, no queda marcado hasta la lista siguiente.

## Se revisa si
Una lista dice la alícuota solo en algunas filas, o rigen más alícuotas generales que una.
