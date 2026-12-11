# LP — Listas de precios y catálogo (core)

- **RF-LP-01** `[ORIG]` Importar listas de precios Excel de proveedores. Cada formato se lee con su parser.
- **RF-LP-02** `[SI?]` Nadie configura formatos a mano. Al importar, el sistema prueba los parsers
  existentes; si ninguno reconoce la planilla, la guarda como **pendiente** y genera una anomalía.
  El administrador pide a una IA que genere el parser nuevo y lo integra a `main`.
- **RF-LP-03** `[OK]` Cada parser reconoce su formato y declara el proveedor: quien importa solo sube
  el archivo (si es técnicamente viable).
- **RF-LP-04** `[OK]` Al desplegarse un parser nuevo, las planillas pendientes que reconoce se importan
  solas y su anomalía se cierra.
- **RF-LP-05** `[SI?]` El parser informa si los precios incluyen IVA y la alícuota de cada producto.
- **RF-LP-06** `[OK]` Si la planilla no indica el IVA, el parser lo fija como dato conocido del
  proveedor. Solo si el parser no lo sabe, se muestra un selector "con IVA / sin IVA" precargado con
  la respuesta de la importación anterior del mismo formato. Si la respuesta cambia, se genera una anomalía.
- **RF-LP-07** `[SI]` Una lista nueva de un proveedor reemplaza a la vigente; se conserva el
  **historial de precios**.
- **RF-LP-08** `[ORIG]` Pantalla propia de importación y de **búsqueda en el catálogo** de
  proveedores, aunque el producto no esté en el inventario, para armar pedidos de compra.
- **RF-LP-09** `[OK?]` Un mismo artículo ofrecido por varios proveedores se trata como productos
  distintos (sin unificar) en el MVP.

## Formatos conocidos
Muestras y particularidades de cada formato: [`../analisis/muestras/README.md`](../analisis/muestras/README.md).
Pendientes: → Q-10 a Q-19.
