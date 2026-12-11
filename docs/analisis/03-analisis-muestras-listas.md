# 03 — Análisis de las listas de precios de muestra

> Muestras reales (ya desactualizadas, sin datos confidenciales) en [`muestras/`](muestras/).
> Sirven como **casos de prueba** para los primeros parsers: cada parser deberá tener un test
> automático que lea su muestra y verifique cantidades y valores conocidos (ver tabla de control).

## 1. Resumen

| Muestra | Hojas | Fila de encabezado | Productos | Código de barras | IVA | Particularidades |
|---|---|---|---|---|---|---|
| `Lista 3GE 26-08-26.xlsx` | 1 (`Lista`) | 1 | 2.167 | No | **No lo indica** | Filas de "grupo" por marca; precio unitario y precio por bulto |
| `Lista ERPA.xlsx` | 1 (`Principal`) | 1 | 729 | Sí (723 de 729) | **No lo indica** | Trae precio sugerido de venta; textos con espacios de relleno |
| `lista_precios_ixnova_14-8-2026.xlsx` | 3 | 8 | 4.109 | No | **Sí**: "Precios netos, SIN IVA" + alícuota por producto | Encabezado institucional; grupos; descuentos por cantidad en la descripción; hojas de cambios y ofertas |

## 2. Detalle por formato

### 2.1 3GE (`Lista 3GE 26-08-26.xlsx`)

- Columnas: `Código`, `Descripción`, `Precio Unitario`, `Bulto`, `Precio Bulto`.
- **Filas de grupo:** 44 filas con solo el nombre de la marca en `Código` (ej. `3M`, `Doble A`,
  `Bayer`). El parser debe tomarlas como **marca** de los productos siguientes.
- Filas vacías intercaladas (43).
- `Bulto` = unidades por bulto; `Precio Bulto` = precio **unitario** si se compra el bulto completo
  (en 1.244 productos es menor que el unitario → descuento por cantidad).
- Ítems no vendibles con precio simbólico `0,01` (exhibidores, muestrarios).
- La fecha de la lista solo aparece en el **nombre del archivo** (`26-08-26`).

### 2.2 ERPA (`Lista ERPA.xlsx`)

- 13 columnas: `ListaPrecio_Id`, `DescripcionLista`, `Producto_id`, `Marca_Id`, `CantidadCaja`,
  `Envase`, `Presentacion`, `DescripcionGrupo`, `Descripcion`, `ListaPrecio`, `PrecioSugerido`,
  `PRECIO_SUGERIDO_ONLINE`, `CodigoBarra`.
- Distribuidora multimarca (BULIT 501, SUPRABOND 218, SOMERSET 10).
- **Código de barras EAN** en el 99% de los productos → permite vincular automáticamente el mismo
  producto entre proveedores y buscar escaneando.
- `PrecioSugerido` ≈ `ListaPrecio` × 1,609 (precio de venta al público sugerido por el proveedor).
- `CantidadCaja` es texto libre e inconsistente (`12`, `24 blisters`, `10 tiras x 5 unidades`, vacío).
- Textos con espacios de relleno a la derecha (hay que recortarlos).
- Sin fecha de vigencia.

### 2.3 IXNOVA (`lista_precios_ixnova_14-8-2026.xlsx`)

- **Hoja `Lista de precios`:** 7 filas de encabezado institucional (razón social, fecha
  "LISTA DE PRECIOS — 14/8/2026", contacto, y la leyenda **"Precios netos, SIN IVA"**), encabezado
  de columnas en la fila 8: `Marca`, `Cod Articulo`, `Descripción`, `Precio IXNOVA`,
  `Precio Unitario`, `IVA`.
  - Filas de grupo `Grupo : 01- FIXNOVA ADH. Y SELLADORES` (rubro).
  - `IVA` por producto: 21% (4.076) o 10,5% (33).
  - `Precio IXNOVA` es el precio de la **presentación** (ej. pack x10) y `Precio Unitario` el de la
    unidad; coinciden en 1.610 productos.
  - Descuentos por cantidad escritos **dentro de la descripción**: `(Dcto. 10 x 6 Unds.)`, `(DCTO X 12-24U)`.
- **Hoja `Cambios de precios`:** resumen por marca y detalle de productos con precio anterior,
  nuevo y variación respecto de la lista anterior.
- **Hoja `Ofertas vigentes`:** precio de lista, oferta como texto (`"24 a 9999999 u.: $ 2.349,00 c/u"`)
  y fecha "Vigente hasta".

## 3. Conclusiones para la especificación

1. **Cada formato necesita su propio parser**, y un parser debe poder:
   ubicar la fila de encabezado, saltear filas institucionales, vacías y de grupo, heredar
   marca/rubro de las filas de grupo, limpiar textos y leer metadatos (fecha, IVA) del contenido
   **o del nombre del archivo**.
2. **El IVA no siempre está en la planilla** (3GE y ERPA no lo dicen). El parser de esos formatos
   tendrá que fijarlo como dato conocido del proveedor → pregunta R2-09.
3. Hay que distinguir **precio de la presentación** y **precio unitario**, y **precio por bulto**
   (descuento por cantidad).
4. El **código de barras** existe en algunos proveedores: sirve como clave para unificar productos.
5. Algunos proveedores mandan **precio sugerido de venta**: puede mostrarse como referencia.
6. Hay datos aprovechables más allá de la lista: **ofertas con vencimiento** y **cambios de precio**.
7. El modelo común (salida de todo parser) debe tener como mínimo: código del proveedor,
   descripción, precio de costo, indicación de IVA incluido o no y alícuota; y como opcionales:
   marca, rubro, código de barras, unidades por bulto, precio por bulto, precio unitario,
   precio sugerido, fecha de vigencia.

## 4. Tabla de control para tests de parsers

| Muestra | Productos esperados | Ejemplo verificable |
|---|---|---|
| 3GE | 2.167 | `3MADDFSA3904` · marca `3M` · unitario 33.421,00 · bulto 12 · precio bulto 31.749,95 |
| ERPA | 729 | `SBD TR PR 100 E` · SUPRABOND · lista 7.399,9021 · EAN `7793300708860` |
| IXNOVA | 4.109 | `0020250/1` · FIXNOVA ADHESIVOS · 2.759,44 · sin IVA · alícuota 21% |

## 5. Archivo descartado

El zip traía también una página de Gmail guardada como HTML
(`Comodo 11_08 - …@gmail.com - Gmail.html`). **No se subió al repositorio**: no contiene la lista
(solo el enlace al adjunto `LISTA GENERAL AGOSTO 11-8.xlsx`) y sí contiene datos personales
(bandeja de entrada, nombres, correos de terceros). Ver pregunta R2-17.
