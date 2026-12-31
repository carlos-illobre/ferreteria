# CU-27 — Ver la planilla de un proveedor y buscar en ella

**Objetivo:** encontrar algo en la lista del proveedor tal como él la escribió, sin Excel.
**Actores:** vendedor o quien arma los pedidos. **Requisitos:** RF-VP-01 a RF-VP-31
([ver-planillas.md](../requerimientos/ver-planillas.md)). **Dependencias:**
- **Dura:** CU-04 (la planilla guardada y sus lectores).
- **Blanda:** CU-06 y CU-07 (el producto de la fila), CU-19 (el permiso), CU-24 (teclado).

## Flujo principal
1. En Planillas, la persona toca el nombre de la planilla del proveedor.
2. Se abre la planilla: arriba el proveedor, la fecha y «Precios del proveedor, no de venta»; abajo, sus filas.
3. Escribe «silicona». Se marcan las coincidencias, la pantalla va a la primera y dice «1 de 12».
4. Con Enter o las flechas pasa a la siguiente. Si prefiere, prende «Ver solo esas filas».
5. Toca una fila. Se abre el producto con nuestro precio de venta, el stock y la fila completa.
6. Lo agrega a la venta, o cierra y sigue donde estaba, con la misma búsqueda.

## Variantes
- **La planilla tiene varias hojas:** se elige arriba; cada una dice cuántas filas coinciden con lo buscado.
- **Nada coincide:** lo dice y, si otra hoja tiene, ofrece ir.
- **La fila no es un producto:** se ve la fila y se dice que no tiene precio de venta ni stock.
- **El producto ya no está en la lista o nunca se vendió:** lo dice igual que la ficha.
- **Dos productos en la misma fila:** se abre el que se tocó.
- **Nadie reconoce la planilla (pendiente):** se ve con las letras de las columnas; tocar una fila muestra solo la fila.
- **Alguien importa una lista nueva mientras se mira:** sigue a la vista la que se abrió. Al volver a entrar está la nueva;
  si el archivo ya no existe, lo dice y vuelve a Planillas.
- **Sin conexión:** la que ya está abierta se sigue usando; abrir otra dice «Sin conexión», con «Reintentar».
- **No se puede leer (dañada, demasiado grande):** «No se pudo abrir la planilla», con «Descargar» para quien puede.
- **La persona solo tiene «Ver las planillas»:** en Planillas ve las listas y las abre, y nada para importar ni descargar.
- **A la persona le sacan el permiso mientras la mira:** la pantalla se cierra, como cualquier otra (RF-US-28).

## Celular
Igual. El nombre queda fijo a la izquierda y lo demás se corre de costado; se abre con el nombre y el precio a la vista.

## Anomalías que genera
Ninguna: mirar no cambia nada.

## Parámetros
Ninguno nuevo.
