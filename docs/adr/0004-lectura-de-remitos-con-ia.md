# ADR-0004 — Lectura de remitos y facturas con un modelo de IA con visión

- **Estado:** Preliminar (OK): se revisa en el diseño arquitectónico
- **Requisitos relacionados:** RF-CO-02, RF-CO-03
- **Fecha:** 2026-12-11

## Contexto
Al recibir mercadería, el empleado saca una foto al remito o factura y el sistema debe extraer
proveedor, número, fecha, renglones (código, descripción, cantidad, precio, descuentos) y pedir
verificación. Los formatos varían por proveedor, a veces son manuscritos y las fotos son de celular.

## Decisión
Usar un **modelo de lenguaje con visión** vía API, que recibe la imagen y devuelve datos
estructurados (JSON con un esquema fijo) más un nivel de confianza por campo. Luego el sistema
**vincula cada renglón con el catálogo** (por código del proveedor, código de barras o similitud de
descripción) y presenta al empleado una pantalla de verificación donde solo corrige lo dudoso.
El proveedor del modelo queda detrás de una interfaz para poder cambiarlo. Debe ser de **costo
mínimo** (RF-CO-03): por ejemplo, Claude Haiku u otra alternativa de bajo costo.

## Alternativas consideradas
| Alternativa | Pros | Contras |
|---|---|---|
| OCR tradicional (Tesseract) + reglas por proveedor | Gratis, local | Baja precisión con fotos de celular y manuscritos; mucho mantenimiento |
| Servicios de "document AI" (Google, AWS, Azure) | Buena precisión en facturas | Orientados a facturas estándar; costo similar; más integración |
| Carga manual | Sin costo | Contradice el principio de evitar la carga manual |

## Consecuencias
- Costo por foto (centavos de dólar) y dependencia de un servicio externo con internet.
- Las imágenes contienen datos comerciales que se envían a un tercero: revisar condiciones de uso.
- La verificación humana es obligatoria siempre; nunca se ingresa stock sin confirmación.
