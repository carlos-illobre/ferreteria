# ADR-0035 — Lectura de códigos: nativa en Android, librería cargada al usarla en la laptop con Windows

- **Estado:** Aceptado (arquitectura)
- **Fecha:** 2026-12-16
- **Requerimientos relacionados:** RF-GE-06, RF-VE-01, RF-VE-10, RF-US-02, RF-US-04, RF-US-06; RNF-04, RNF-12, RNF-14

## Contexto
Se leen códigos de barras (EAN-13, EAN-8, UPC, Code 128) y el QR del ingreso con la cámara del celular
(Android) y de la laptop (Windows, RNF-04). Chrome trae un lector nativo (`BarcodeDetector`) en Android,
macOS y ChromeOS, **no en Windows**. `domain/BarcodeScanner` y `CameraView` (del kit) hoy simulan la
cámara. Supuestos (RNF-20): `js.firstLoad` < 100 KB, `battery.proxies` (minutos con
cámara).

## Alternativas consideradas
| Alternativa | A favor | En contra |
|---|---|---|
| **Nativo donde exista; en Windows, `barcode-detector` (MIT, la misma API con ZXing en WebAssembly), cargado solo al abrir la cámara** | Un solo código; el celular usa lo nativo (menos CPU y batería) | La laptop baja unos cientos de KB la primera vez (wifi; después, caché) |
| Siempre la librería WebAssembly | Un solo camino | Más CPU y batería en el celular sin necesidad |
| En la laptop, solo el celular como lector (RF-US-06) | Nada que bajar | La laptop pierde su cámara (la pantalla aprobada la ofrece) |
| Lector USB | Muy rápido | Compra de hardware; fuera de lo aprobado |

## Decisión
1. `domain/BarcodeScanner` usa `BarcodeDetector`. Si el navegador no la tiene, carga `barcode-detector`
   **con `import()` dinámico** al abrir la cámara: no entra en la primera carga.
2. **Cámara:** `getUserMedia` con la cámara trasera (`facingMode: environment`), 1280 × 720. Se analiza
   un cuadro cada ~100 ms, se para al leer y **se apaga la cámara** apenas se cierra la ventana o se
   oculta la pantalla.
3. Formatos: EAN-13, EAN-8, UPC-A, UPC-E, Code 128 y QR.
4. La foto de productos y documentos usa la misma cámara y el achicado de ADR-0026.
5. **Permiso negado:** si `getUserMedia` falla por permiso, la ventana de la cámara lo dice con los
   pasos para habilitarla en Chrome y, en la laptop, ofrece el celular (RF-GE-06).
6. La lectura no usa la red: el código se busca en el catálogo del dispositivo (ADR-0029).

## Justificación
- **Batería:** lo nativo en el celular; pocas lecturas por segundo; cámara apagada al terminar.
- **Velocidad:** la primera carga no cambia; la librería la baja solo la laptop, con wifi.
- **Agentes y KISS:** una sola API en el código; la diferencia la resuelve una línea de carga.

## Lo que se pierde
- La primera lectura en la laptop tarda un poco más (baja la librería).

## Se revisa si
`battery.proxies` muestra más de 60 minutos de cámara por día o `js.firstLoad` crece por esta librería.
