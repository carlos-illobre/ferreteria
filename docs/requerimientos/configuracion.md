# CF — Configuración y Administración

- **RF-CF-01** `[SI]` **Configuración**: preferencias que afectan solo al usuario logueado.
  `[SI]` Activar o desactivar las **animaciones** (modo de ahorro de batería en el celular).
  `[OK]` Elegir la **paleta de colores**. El modo claro u oscuro se cambia con el sol y la luna de la
  cabecera y también es una preferencia. `[OK]` Las preferencias (animaciones, paleta y modo) se guardan **por usuario**, en el servidor: son las mismas en la
  laptop y en el celular.
- **RF-CF-02** `[SI]` **Administración**: parámetros que afectan a todos los usuarios.
- **RF-CF-03** `[SI]` **Ningún valor fijo en el código:** todo número con significado (precios,
  porcentajes, umbrales, límites de rendimiento, memoria, disco, uso de IA…) se modifica desde
  Administración. Solo se exponen los que sean útiles.
- **RF-CF-04** Parámetros:
  | Parámetro | Pantalla | Origen |
  |---|---|---|
  | Animaciones activadas | Configuración | RF-CF-01 |
  | Paleta de colores | Configuración | RF-CF-01 |
  | Múltiplo de redondeo | Administración | RF-PR-07 |
  | Opciones de % de ganancia | Administración | RF-PR-02 |
  | Umbral de diferencia del precio manual | Administración | RF-PR-10 |
  | Recargos y descuentos por medio de pago | Administración | RF-PR-11 |
  | Días máximos para cargar ventas diferidas | Administración | RF-VE-05 |
  | Paso de venta por defecto de cada unidad | Administración | RF-VE-07 |
  | Días considerados en el avance del inventario | Administración | RF-IN-10 |
  | Umbrales de anomalías | Administración | RF-AN-03 |
  | Categorías de costos fijos | Administración | RF-RE-03 |
  | Usuarios autorizados | Administración | RF-US-01 |
  | Tope de gasto mensual en IA (inicial: USD 10) | Administración | RNF-23 |
