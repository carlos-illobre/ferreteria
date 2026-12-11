# Muestras de listas de precios

Listas reales desactualizadas (públicas). Son los **casos de prueba** de los primeros parsers: cada
parser tiene un test que lee su muestra y verifica la tabla de control.

## Formatos

| Archivo | Encabezado | Productos | EAN | IVA | Particularidades |
|---|---|---|---|---|---|
| `Lista 3GE 26-08-26.xlsx` | Hoja `Lista`, fila 1 | 2.167 | No | No lo indica | Filas de grupo con la marca; filas vacías; precio unitario y precio por bulto; fecha solo en el nombre del archivo; ítems a $0,01 |
| `Lista ERPA.xlsx` | Hoja `Principal`, fila 1 | 729 | 99% | No lo indica | Precio sugerido de venta (≈ lista × 1,609); `CantidadCaja` en texto libre; textos con espacios de relleno; sin fecha |
| `lista_precios_ixnova_14-8-2026.xlsx` | Hoja `Lista de precios`, fila 8 | 4.109 | No | "Precios netos, SIN IVA" + alícuota por producto (21% / 10,5%) | 7 filas institucionales con la fecha; filas de grupo (rubro); precio de presentación y precio unitario; descuentos por cantidad en la descripción; hojas extra `Cambios de precios` y `Ofertas vigentes` (con vencimiento) |

### Columnas
- **3GE:** `Código`, `Descripción`, `Precio Unitario`, `Bulto` (unidades por bulto), `Precio Bulto` (precio unitario comprando el bulto).
- **ERPA:** `ListaPrecio_Id`, `DescripcionLista`, `Producto_id`, `Marca_Id`, `CantidadCaja`, `Envase`, `Presentacion`, `DescripcionGrupo`, `Descripcion`, `ListaPrecio`, `PrecioSugerido`, `PRECIO_SUGERIDO_ONLINE`, `CodigoBarra`.
- **IXNOVA:** `Marca`, `Cod Articulo`, `Descripción`, `Precio IXNOVA` (presentación), `Precio Unitario`, `IVA`.

Ninguna muestra trae fotos de productos (IXNOVA solo incluye una imagen de encabezado).

## Lo que todo parser debe resolver
Ubicar el encabezado; saltear filas institucionales, vacías y de grupo; heredar marca o rubro de
las filas de grupo; limpiar textos; leer metadatos (fecha, IVA) del contenido **o del nombre del archivo**.

## Tabla de control

| Muestra | Productos | Ejemplo verificable |
|---|---|---|
| 3GE | 2.167 | `3MADDFSA3904` · marca `3M` · unitario 33.421,00 · bulto 12 · precio bulto 31.749,95 |
| ERPA | 729 | `SBD TR PR 100 E` · SUPRABOND · lista 7.399,9021 · EAN `7793300708860` |
| IXNOVA | 4.109 | `0020250/1` · FIXNOVA ADHESIVOS · 2.759,44 · sin IVA · 21% |
