# ADR-0029 — Catálogo en el dispositivo con cambios incrementales

- **Estado:** Aceptado (arquitectura)
- **Fecha:** 2026-12-16
- **Requerimientos relacionados:** RF-VE-01, RF-VE-14, RF-LP-08, RF-LP-19, RF-PR-13, RF-US-31, CU-06; RNF-10, RNF-11, RNF-13, RNF-14, RNF-26, RNF-29

## Contexto
El buscador aprobado (`domain/ProductFinder`) busca en el cliente mientras se escribe, y Vender calcula el
precio al instante con los datos del producto. Lo usan Vender, Productos, Inventario y Pedido. Supuestos
(RNF-20): `products.total` ≤ 50.000, `catalog.bytes` ≤ 3 MB comprimido, `time.search` < 0,1 s,
`data.cellularPerMonth` < 100 MB.

## Alternativas consideradas
| Alternativa | A favor | En contra |
|---|---|---|
| **Copia compacta en el dispositivo (IndexedDB) + cambios incrementales** | Búsqueda instantánea sin red; cero datos por letra; el buscador aprobado no cambia | Primera descarga de 1 a 3 MB; código de sincronización; 15–20 MB de memoria en el celular con 50.000 productos |
| Búsqueda en el servidor (SQLite FTS5) por letra | Nada guardado en el dispositivo | Un viaje por letra: 100–300 ms en 4G (no cumple 0,1 s); más datos y radio encendida; FTS5 no es portable (RNF-26) |
| Mixto: índice chico local, ficha a pedido | Menos memoria | Dos caminos; el precio al instante necesita igual los datos de precio |

## Decisión
1. Cada dispositivo guarda en **IndexedDB** una fila compacta por producto vendible o de catálogo: id,
   texto de búsqueda normalizado, nombre, marca, presentación, proveedor, código, códigos de barras,
   precio de lista, IVA, unidad y paso, stock e «inventariado», estado, último %, descuento del último
   pedido y hash de la foto. La ficha completa (historial, etc.) se pide al abrirla.
   Las mismas filas se guardan también **juntas en una sola pieza comprimida**, que es la que se lee al abrir: el
   navegador tarda diez veces más en entregar miles de filas de a una. Las filas por id son la verdad: la pieza dice de
   qué versión es y qué ids cambiaron desde que se armó, y esos se leen aparte. Si no coincide con la versión guardada (la
   copia de una versión anterior de la aplicación, o una pestaña que sigue abierta con ella), se leen las filas de a una
   y la pieza se arma de nuevo en la próxima escritura. Está en la misma base, así que se borra con ella (§4).
2. Cada fila tiene una **versión**: un contador global que sube con cada cambio (importación, venta,
   conteo, recepción, código asociado, IVA de Administración). El dispositivo guarda la última que tiene y pide
   `GET /api/catalog/changes?since=<versión>`: filas cambiadas e ids borrados.
3. **Cuándo sincroniza:** al abrir la aplicación, al volver a una pantalla con buscador y cuando el
   servidor avisa «el catálogo cambió» por el canal en tiempo real (ADR-0030), solo con la pantalla
   visible. Nunca en segundo plano (RNF-14).
4. La primera vez baja el catálogo entero comprimido; los buscadores muestran el avance. Si la descarga
   se corta, vuelve a empezar desde cero al volver la conexión o al reabrir (RF-LP-19). También baja el
   catálogo entero cuando la base del servidor es otra que la de las filas guardadas o tiene una versión menor: no
   puede decir qué cambió. Cada respuesta del catálogo lleva el **identificador de la base** (`databaseId`), que el
   servidor renueva al arrancar si la base no es la del arranque anterior: una nueva, una copia restaurada
   (ADR-0048 §12) o cualquier archivo puesto en su lugar (volver a la versión anterior, pasar a otra máquina). Un
   reinicio o una versión nueva no lo cambian. Al «Salir», el dispositivo borra su copia (tiene costos y stock:
   RNF-29), y la sesión siguiente la baja entera. También la borra cuando el servidor le dice que la cuenta de su
   sesión se quitó (401 `account_removed` o el evento `accountRemoved`, ADR-0031 §5; RF-US-31). Una sesión que solo
   terminó (Chrome cerrado, la huella del día, sus días cumplidos) la deja si vuelve a entrar la misma cuenta:
   borrarla ahí bajaría el catálogo entero cada día en cada dispositivo (RNF-13). Si entra otra cuenta, o la cuenta
   pierde todos los permisos del catálogo, la borra ([ADR-0047](0047-roles-y-permisos.md) §4).
5. La búsqueda recorre en memoria el arreglo ya normalizado (5–10 ms con 50.000 productos).
6. **El servidor es la autoridad:** al cobrar recalcula el precio; si el del dispositivo quedó viejo,
   responde «el precio cambió» con el nuevo, no cobra, y la pantalla lo muestra para volver a confirmar
   (RF-PR-13).
7. El servidor mide `catalog.bytes` en cada importación.
8. **Los más vendidos** (RF-VE-14) viajan con el catálogo como **una lista de ids ordenada**, sin cantidades, con una
   marca de su contenido. El dispositivo manda la marca de la que tiene (`&sellers=`) y la recibe de nuevo solo si
   cambió. Un puesto en cada fila obligaría a mandar de nuevo muchas filas por cada venta, que corre a las demás. Como
   se cuentan días enteros hasta ayer, casi siempre cambia una vez por día. El orden se arma en el dispositivo, en una
   sola pasada que guarda los cinco mejores: ordenar todas las coincidencias pasa `time.search` con una letra.
   Cada dispositivo la pide después de cada venta, y armarla recorre las ventas de 90 días: el servidor guarda en
   memoria la última mientras no cambie el día ni la cantidad de ventas, de anuladas y de productos vinculados que
   cuentan. Un nombre que cambia solo desempata, y espera a la lista siguiente.
   La lista de Productos usa la misma regla y pide de a 60: dibuja los que están cerca de lo que se ve y suma más al
   bajar. Dibujar todas las filas (50.000) tarda minutos.

## Justificación
- **Batería y datos:** la radio no se enciende por cada letra; después de la primera vez, unos KB por día.
- **Velocidad:** cumple `time.search` sin red.
- **Agentes y reutilización:** el buscador aprobado sigue igual; la sincronización es un módulo en
  `domain/` y una ruta en el backend.

## Lo que se pierde
- Primera descarga de 1–3 MB por dispositivo (con wifi, RNF-13), repetida después de cada «Salir» o de quitar la
  cuenta, y memoria del celular.
- La copia queda en un dispositivo que ya no tiene la cookie de una cuenta quitada (una compu con Chrome cerrado,
  ADR-0031 «Lo que se pierde») hasta el próximo «Salir» en ese navegador.
- Unos segundos en que un dispositivo puede ver un precio o stock anterior (lo corrige el servidor).

## Se revisa si
`products.total` > 100.000, `catalog.bytes` > 5 MB o `time.search` pasa su umbral.
