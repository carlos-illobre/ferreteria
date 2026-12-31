# CU-06 — Búsqueda de productos y códigos de barras

**Objetivo:** encontrar cualquier producto en segundos, por texto o escaneando.
**Actores:** cualquier usuario.
**Requisitos:** RF-LP-08 (búsqueda en catálogo), RF-VE-01, RF-VE-14, RF-VE-10, RF-US-04, RF-US-06, RF-US-07, RF-IN-11, RF-IN-14, RF-LP-19.
**Dependencias:** CU-04 (dura: catálogo); CU-01 (blanda: sesión compartida celular–laptop).
**Entrega para otros CU:** un **buscador reutilizable** con dos contextos: venta/conteo y compra (CU-09, CU-11, CU-12).

## Flujo principal
1. El usuario escribe texto (nombre, marca, código, presentación) o escanea con la cámara del celular o de la laptop.
2. El sistema muestra coincidencias con proveedor, presentación, precio de lista y stock (0, cantidad o desconocido).
   Primero las que mejor coinciden, después lo que hay y lo más vendido (RF-VE-14).

## Flujos alternativos
- **Código de barras desconocido:** el usuario busca el producto por texto y lo elige; el sistema
  asocia el código a ese producto para siempre.
- **Contexto venta:** no muestra productos no vendibles; muestra discontinuados con stock.
- **Contexto compra:** muestra las ofertas vigentes; no muestra discontinuados. El stock no cambia el orden (RF-VE-14).
- **Catálogo filtrado:** por **sin contar** y **sin stock**.
- **Primera descarga del catálogo:** los buscadores muestran «Preparando los productos…» con el avance
  y buscan al terminar; si se corta, vuelve a empezar sola al volver la conexión o al reabrir.
- **Escaneo desde el celular:** si el usuario tiene una pantalla con buscador abierta en la laptop,
  el código escaneado en el celular llega a esa pantalla.
- **Foto de un producto con el celular:** desde la ventana de la foto en la laptop se la pide al celular conectado, o se
  conecta uno; la foto llega a la laptop, que la muestra para confirmarla o sacar otra (RF-IN-11).

## Agregar a la venta
Al entrar se abre Vender (RF-US-07). En el Catálogo, cada resultado tiene "Agregar a la venta",
que abre la venta (CU-09) con ese producto.
