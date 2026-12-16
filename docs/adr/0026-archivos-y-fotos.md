# ADR-0026 — Archivos y fotos: achicadas en el dispositivo, en WebP, y las de documentos se borran al procesarlas

- **Estado:** Aceptado (arquitectura)
- **Fecha:** 2026-12-16
- **Requerimientos relacionados:** RF-IN-11, RF-CO-02, RF-CO-04, RF-VE-05, RF-RE-03, RF-EM-01, RF-LP-18;
  RNF-01, RNF-13, RNF-14

## Contexto
El sistema recibe fotos de productos, de documentos que lee la IA (remitos, facturas, hojas del
cuaderno, comprobantes de costos fijos), capturas de Sugerencias y planillas. El espacio en disco es
**crítico** (una VPS de Oracle, RNF-24). El responsable decidió que las fotos de remitos y
facturas se guardan **solo hasta procesarlas**. Supuestos (RNF-20): `photos.perDay` = 10,
`products.total` ≤ 50.000, `data.cellularPerMonth` < 100 MB, `storage.used` < 70 %.

## Alternativas consideradas
| Tema | Alternativa | A favor | En contra |
|---|---|---|---|
| Dónde se achica | **En el dispositivo** (canvas) | Sube 10–20 veces menos bytes (datos y radio encendida menos tiempo); el servidor no necesita librería de imágenes | Algo de CPU del celular por foto (décimas de segundo) |
| | En el servidor | Un solo lugar | Sube la foto entera (2–5 MB) por la red móvil; librería nativa en el servidor |
| Formato | **WebP** | Chrome lo codifica desde un canvas; un 25–35 % menos que JPEG a igual calidad; lo aceptan los modelos de IA | — |
| | AVIF | Todavía más chico | Chrome no lo codifica desde un canvas: habría que hacerlo en el servidor |
| | JPEG | Universal | Más pesado |
| Tamaños de producto | **Dos: miniatura y grande** | La lista baja miniaturas de pocos KB | Dos archivos por producto |
| | Uno solo | Más simple | Cada lista de productos bajaría fotos grandes |
| Dónde se guardan | **Disco de la VPS** | Sin servicio aparte; rápido | Disco limitado (por eso se borra y se achica) |
| | Almacenamiento de objetos | Más espacio | Otro servicio en el camino de cada foto |

## Decisión
1. **Todas las imágenes se achican en el dispositivo** y se suben en **WebP**:
   | Imagen | Tamaño (lado mayor) | Calidad | Peso aproximado |
   |---|---|---|---|
   | Producto, grande | 800 px | 0,75 | 40–70 KB |
   | Producto, miniatura | 160 px | 0,70 | 3–6 KB |
   | Documento para la IA | 1600 px | 0,80 | 150–300 KB |
   | Captura de Sugerencias | ancho de la pantalla, hasta 1366 px | 0,70 | 50–120 KB |
2. **Fotos de documentos (remitos, facturas, cuaderno, comprobantes): se borran al procesarlas**, es
   decir cuando el usuario confirma o descarta la lectura. Las que quedaron sin confirmar más de 7 días
   se borran **al arrancar el servidor y cada vez que se sube una foto de documento** (sin
   temporizador). Queda solo el registro chico de la lectura (ADR-0024). No van al respaldo.
3. **Foto de producto:** una nueva reemplaza y borra la anterior (RF-IN-11).
4. **Planillas:** solo la última por proveedor y las pendientes (ADR-0025).
5. **Capturas de Sugerencias:** se guardan mientras exista el reporte.
6. Archivos en el disco de la VPS, con **nombre = hash del contenido** y caché permanente en el
   navegador: una foto que no cambió no se vuelve a bajar.

## Justificación
- **Espacio:** con 10 documentos por día que se borran, el disco crece solo con fotos de productos:
  unos 60 KB por producto con foto (5.000 productos con foto ≈ 300 MB).
- **Datos y batería:** una foto de documento sube unos 250 KB en vez de 3 MB; las listas bajan
  miniaturas de 5 KB.
- **Agentes y KISS:** una función de achicado en el cliente con una tabla de tamaños; nada de
  librerías de imágenes en el servidor.

## Lo que se pierde
- Después de confirmar un remito no hay foto para volver a mirar (consultarla ya estaba fuera del
  MVP). Si la lectura quedó mal, se corrige a mano.
- WebP 800 px no sirve para imprimir ni para ampliar mucho (no se pide).
- **Se revisa si** `photos.perDay` > 50 o `storage.used` > 70 %.
