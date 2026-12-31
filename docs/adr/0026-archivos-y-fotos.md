# ADR-0026 — Archivos y fotos: achicadas en el dispositivo, en WebP, y las de documentos se borran al procesarlas

- **Estado:** Aceptado (arquitectura)
- **Fecha:** 2026-12-16
- **Requerimientos relacionados:** RF-IN-11, RF-CC-01, RF-CO-02, RF-CO-04, RF-VE-05, RF-RE-03, RF-EM-01,
  RF-LP-18, RF-GE-07;
  RNF-01, RNF-13, RNF-14, RNF-27

## Contexto
El sistema recibe fotos de productos, logos de clientes (opcionales, lineamientos de UX), de documentos que lee la IA (remitos, facturas, hojas del cuaderno,
comprobantes de costos fijos), capturas de Sugerencias y planillas. El disco de la VPS es limitado. Las
fotos de remitos y facturas se guardan **solo hasta procesarlas** (RNF-01). Supuestos (RNF-20):
`photos.perDay` = 10, `products.total` ≤ 50.000, `data.cellularPerMonth` < 100 MB, `storage.used` < 70 %.

## Alternativas consideradas
| Tema | Alternativa | A favor | En contra |
|---|---|---|---|
| Dónde se achica | **En el dispositivo** (canvas) | Sube 10–20 veces menos bytes; el servidor no necesita librería de imágenes | Décimas de segundo de CPU del celular por foto |
| | En el servidor | Un solo lugar | Sube la foto entera (2–5 MB) por la red móvil; librería nativa en el servidor |
| Formato | **WebP** | Chrome lo codifica desde un canvas; 25–35 % menos que JPEG; lo aceptan los modelos de IA | — |
| | AVIF | Todavía más chico | Chrome no lo codifica desde un canvas |
| | JPEG | Universal | Más pesado |
| Tamaños de producto | **Miniatura y grande** | La lista baja miniaturas de pocos KB | Dos archivos por producto |
| | Uno solo | Más simple | Cada lista bajaría fotos grandes |
| Dónde se guardan | **Disco de la VPS** | Sin servicio aparte; rápido | Disco limitado (por eso se borra y se achica) |
| | Almacenamiento de objetos | Más espacio | Otro servicio en el camino de cada foto |

## Decisión
1. **Todas las imágenes se achican en el dispositivo** y se suben en **WebP**:
   | Imagen | Lado mayor | Calidad | Peso aproximado |
   |---|---|---|---|
   | Producto, grande | 800 px | 0,75 | 40–70 KB |
   | Producto, miniatura | 160 px | 0,70 | 3–6 KB |
   | Logo de cliente | 320 px | 0,75 | 10–20 KB |
   | Documento para la IA | 1600 px | 0,80 | 150–300 KB |
   | Captura de Sugerencias | ancho de la pantalla, hasta 1366 px | 0,70 | 50–120 KB |
2. **Fotos de documentos** (remitos, facturas, cuaderno, comprobantes): se borran cuando el usuario
   confirma o descarta la lectura; salir de la pantalla sin confirmar la descarta (RF-GE-07). Ninguna
   pantalla dice que la foto queda guardada. Las que quedan sin confirmar más de 7 días se borran **al arrancar el
   servidor y cada vez que se sube una foto de documento** (sin temporizador). Queda solo el registro
   chico de la lectura (ADR-0024). No van a los respaldos.
3. **Foto de producto y logo de cliente:** uno nuevo reemplaza y borra el anterior (RF-IN-11); el logo
   se borra al sacarlo.
4. **Planillas:** solo la última por proveedor y las pendientes (ADR-0025).
5. **Capturas de Sugerencias:** se guardan mientras exista el reporte.
6. Archivos en el disco de la VPS, con **nombre = hash del contenido**. Como dos usos pueden ser el mismo
   archivo, se borra solo cuando ninguna tabla lo nombra (producto, cliente, captura, lectura;
   `app/imagesInUse.ts`). Un archivo se sirve solo a quien tiene el permiso de una pantalla que lo muestra
   (ADR-0047 §3), según las filas que lo nombran: foto de producto, las pantallas con buscador, Pedidos y Clientes;
   logo, Clientes y Vender; captura, Sugerencias; foto de documento, la pantalla que la leyó; planilla, Planillas
   (`app/fileReaders.ts`). Si lo nombran varias, alcanza el permiso de cualquiera; si no lo nombra ninguna, no se
   encuentra. Caché permanente en el navegador solo para las fotos de productos y los logos;
   lo demás (fotos de documentos, capturas, planillas) se sirve con `no-store`, para que no quede en una
   computadora compartida después de «Salir» (RNF-01).
7. **Subidas sin usar:** una imagen subida que ninguna fila nombra (una foto que nunca se guardó) se borra
   con las tareas diarias (ADR-0037) si tiene más de un día; el día deja llegar la acción que la usa. La foto de un
   producto que el celular saca para la laptop (RF-IN-11) se sube igual, y se borra al pasársela. Esto y las
   fotos sin confirmar esperan a que la fecha del servidor sea segura (RNF-33).

## Justificación
- **Batería y datos:** una foto de documento sube unos 250 KB en vez de 3 MB; las listas bajan
  miniaturas de 5 KB; una foto que no cambió no se vuelve a bajar.
- **Agentes y KISS:** una función de achicado en el cliente con una tabla de tamaños; sin librerías de
  imágenes en el servidor.
- **Disco:** solo crecen las fotos de productos (unos 60 KB por producto con foto: 5.000 ≈ 300 MB) y
  los logos de clientes (unos 15 KB cada uno).

## Lo que se pierde
- Después de confirmar un remito no hay foto para volver a mirar; si la lectura quedó mal, se corrige a
  mano.
- WebP de 800 px no sirve para imprimir ni para ampliar mucho (no se pide).

## Se revisa si
`photos.perDay` > 50 o `storage.used` > 70 %.
