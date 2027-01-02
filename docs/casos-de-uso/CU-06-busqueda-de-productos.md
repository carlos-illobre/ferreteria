# CU-06 — Búsqueda de productos y códigos de barras

**Objetivo:** encontrar cualquier producto en segundos, por texto o escaneando.
**Actores:** cualquier usuario.
**Requisitos:** RF-LP-08 (búsqueda en catálogo), RF-VE-01, RF-VE-14, RF-VE-21, RF-VE-10, RF-US-04, RF-US-06, RF-US-07, RF-IN-11, RF-IN-14, RF-LP-19, RF-LP-23, RF-LP-24.
**Dependencias:** CU-04 (dura: catálogo); CU-01 (blanda: sesión compartida celular–laptop).
**Entrega para otros CU:** un **buscador reutilizable** con dos contextos: venta/conteo y compra (CU-09, CU-11, CU-12).

## Flujo principal
1. El usuario escribe texto (nombre, marca, código, presentación), lo dice (RF-VE-21) o escanea con la cámara del celular o de la laptop.
2. El sistema muestra coincidencias con proveedor, presentación, precio de lista y stock (0, cantidad o desconocido).
   Primero las que mejor coinciden, después lo que hay y lo más vendido (RF-VE-14).

## Flujos alternativos
- **Código de barras desconocido:** el usuario busca el producto por texto y lo elige; el sistema
  asocia el código a ese producto para siempre.
- **Por voz:** toca el micrófono de la caja y dice el producto; al callarse, el texto queda en la caja y se busca. Si no se lo oyó, el
  micrófono está bloqueado o no hay internet, el sistema lo dice y se sigue escribiendo (RF-VE-21).
- **Contexto venta:** no muestra productos no vendibles; muestra discontinuados con stock.
- **Contexto compra:** muestra las ofertas vigentes; no muestra discontinuados. El stock no cambia el orden (RF-VE-14).
- **Catálogo filtrado:** por **sin contar** y **sin stock**.
- **Primera descarga del catálogo:** los buscadores muestran «Preparando los productos…» con el avance
  y buscan al terminar; si se corta, vuelve a empezar sola al volver la conexión o al reabrir.
- **Escaneo desde el celular:** si el usuario tiene una pantalla con buscador abierta en la laptop,
  el código escaneado en el celular llega a esa pantalla.
- **Foto de un producto:** con la cámara de la laptop o con el celular (RF-GE-19).

## Agregar a la venta
Al entrar se abre Vender (RF-US-07). En el Catálogo, cada resultado tiene "Agregar a la venta",
que abre la venta (CU-09) con ese producto.

## Comprobar el precio con la planilla
1. En la ficha de un producto, acá o en Vender, con el ojo abierto, se ve su fila en la planilla del proveedor, con la celda del precio marcada (RF-LP-23).
2. Si no es el precio, «Está mal», con una línea opcional: el producto queda «precio en duda» y se puede seguir vendiendo (RF-LP-24).
3. Quien importa listas mira la fila y lo resuelve: «Está bien», o ya se corrigió.
