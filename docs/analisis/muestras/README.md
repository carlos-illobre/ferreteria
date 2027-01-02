# Muestras de listas de precios

Tres planillas **inventadas** con la forma de las listas de 3GE, ERPA e IXNOVA: las mismas hojas, encabezados, filas de
grupo, formatos y casos raros. Productos, códigos, precios, códigos de barras, direcciones, teléfonos y correos no son de
nadie; de los proveedores solo quedan el nombre, que identifica a su parser, y algunas marcas y nombres comerciales. Son
los **casos de prueba** de los primeros parsers: cada parser tiene un test que lee su muestra y verifica la tabla de control.

**Ninguna lista real entra al repositorio** (es público: ADR-0025, Constitución 11.1); `pnpm checks` falla con cualquier
planilla que no sea una de estas tres (`tools/checks/sheetFiles.mjs`). Las escribe `node tools/samples/make.mjs`: para
sumar un caso raro se inventa ahí la fila y se cambian el hash de la verificación y la tabla de control.

## Formatos

Los códigos de barras usan el rango de uso interno (empiezan con 20), con su dígito verificador.

| Archivo | Encabezado | Productos | EAN | IVA | Particularidades |
|---|---|---|---|---|---|
| `Lista 3GE 26-08-26.xlsx` | Hoja `Lista`, fila 1 | 41 | No | No lo indica | Filas de grupo con la marca; filas vacías; precio unitario y precio por bulto; fecha solo en el nombre del archivo; ítems a $0,01 |
| `Lista ERPA.xlsx` | Hoja `Principal`, fila 1 | 98 | Todos menos 3 | No lo indica | Precio sugerido de venta (≈ lista × 1,609); `CantidadCaja` en texto libre; textos con espacios de relleno; un producto sin descripción; sin fecha |
| `lista_precios_ixnova_14-8-2026.xlsx` | Hoja `Lista de precios`, fila 8 | 38 | No | "Precios netos, SIN IVA" + alícuota por producto (21% / 10,5%) | 7 filas institucionales con la fecha; filas de grupo (rubro); precio de presentación y precio unitario, que en los tornillos redondea medio centavo; descuentos por cantidad en la descripción; hojas extra `Cambios de precios` y `Ofertas vigentes` (con vencimiento; una, desde 24 unidades) |

Las listas de los proveedores tienen entre 700 y 4.200 productos: la prueba que necesita ese tamaño arma las filas
(`src/backend/lists/parsers.test.ts`).

### Columnas
- **3GE:** `Código`, `Descripción`, `Precio Unitario`, `Bulto` (unidades por bulto), `Precio Bulto` (precio unitario comprando el bulto).
- **ERPA:** `ListaPrecio_Id`, `DescripcionLista`, `Producto_id`, `Marca_Id`, `CantidadCaja`, `Envase`, `Presentacion`, `DescripcionGrupo`, `Descripcion`, `ListaPrecio`, `PrecioSugerido`, `PRECIO_SUGERIDO_ONLINE`, `CodigoBarra`.
- **IXNOVA:** `Marca`, `Cod Articulo`, `Descripción`, `Precio IXNOVA` (presentación), `Precio Unitario`, `IVA`.

Ninguna muestra trae fotos de productos, y las listas de los proveedores tampoco.

## Lo que todo parser debe resolver
Ubicar el encabezado; saltear filas institucionales, vacías y de grupo; heredar marca o rubro de
las filas de grupo; limpiar textos; leer metadatos (fecha, IVA) del contenido **o del nombre del archivo**.

## Tabla de control

| Muestra | Productos | Ejemplo verificable |
|---|---|---|
| 3GE | 41 | `CFCINTSA0101` · marca `Cintaflex` · unitario 32.875,00 · bulto 12 · precio bulto 31.231,25 |
| ERPA | 98 | `ADH TR PR 100 E` · SUPRABOND · lista 7.250,4183 · EAN `2000000401379` |
| IXNOVA | 38 | `0096250/1` · FIXNOVA ADHESIVOS · 2.815,20 · sin IVA · 21% |
