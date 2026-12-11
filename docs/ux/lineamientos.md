# Lineamientos visuales de las maquetas

> Cómo se ven y se comportan las pantallas. Complementa `mapa-de-pantallas.md` (qué hay en cada una).
> La maqueta navegable está en `maqueta/` y se publica en GitHub Pages.

## Estilo
- **[SI]** Estilo PancakeSwap (kit `pancake-mockup`): tarjetas muy redondeadas, Kanit en títulos y números,
  Manrope en el texto, una sola acción fuerte (turquesa) por pantalla. Modo claro y oscuro.
- **[OK]** Paleta por defecto Lavanda; se elige en Configuración, aparte del modo claro/oscuro.
- **[SI]** Cada pantalla destaca sus botones, campos y grillas principales; lo complementario va más chico,
  en desplegables o detrás de una ayuda «?».

## Computadora y celular
- **[SI]** Las dos versiones existen para cada pantalla, con un selector para pasar de una a otra.
- **[SI]** Computadora: quien la usa está aprendiendo. Aprovecha todo el espacio (sin zonas vacías) y
  cada parte tiene su ayuda «?» que explica cómo funciona.
- **[SI]** Celular: quien lo usa ya conoce la aplicación. Minimalista, sin ayudas.

## Movimiento
- **[SI]** Animaciones abundantes y fluidas (entradas escalonadas, números que cuentan, barras que crecen,
  realce al pasar el mouse). Solo `transform` y `opacity`.
- **[SI]** Se apagan desde Configuración (ahorro de batería, RF-CF-01) y con `prefers-reduced-motion`.

## Ingreso en la computadora
- **[SI]** Es también una presentación (mini landing), sin afirmaciones falsas ni exageradas. Muestra las
  3 funcionalidades principales y las 3 características técnicas más notables del MVP, elegidas así:
  - **Funcionalidades [OK]:** listas de proveedores al día · precio sugerido y explicado · stock que se arma solo.
  - **Características técnicas [OK]:** entrar con QR y huella · celular y computadora juntos (el celular
    escanea para la computadora) · remitos con una foto.
- **[SI]** No se promete lo que el MVP no tiene (facturación electrónica, trabajo sin conexión).

## Datos de la maqueta
- **[SI]** Inventados y verosímiles; nunca datos personales reales. La persona es «Usuario de prueba».

## Logo
- **[SI]** El logo de Ferrebress está en `maqueta/marca/` (logo completo, isotipo, versiones para fondo
  oscuro y una tinta). Se usa tal cual, con sus colores: en el ingreso, el menú lateral, la galería
  y como ícono de la pestaña.
- **[SI]** Los colores de las maquetas no se adaptan al logo, ni los del logo a las maquetas.

## Scroll
- **[SI]** Nunca scroll horizontal: el contenido se ajusta al ancho (columnas que se achican, filtros que
  pasan a otra línea, pestañas que se reparten el ancho). `maqueta/_fuente/scroll_check.py` lo verifica
  en todas las pantallas, en anchos de 1280 a 1920 (computadora) y de 360 a 430 (celular).
- **[SI]** El scroll vertical está permitido, con barra fina y redondeada al estilo PancakeSwap.

## Cobrar
- **[SI]** La factura se elige con nombres que se entienden: «Factura B · Consumidor final» (por defecto)
  y «Factura A · Empresa con CUIT». No existe «sin factura».
- **[OK]** El medio de pago se elige de una lista con los 6 medios; cada uno muestra **cuánto se cobra**
  con él (ya con su recargo), y el botón dice el monto y el medio («Cobrar $ 107.800 · Crédito»).
- **[SI]** Redondeo por unidad o al total: se elige **en cada venta** (por unidad de entrada), no en
  Configuración ni en Administración. En Administración queda solo el múltiplo ($ 1.000, RF-PR-07).
