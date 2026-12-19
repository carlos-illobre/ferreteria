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
  | Copias que se guardan de cada tipo (iniciales: 7 diarias, 4 semanales, 12 mensuales, 3 manuales; diarias, como mínimo 1) | Administración, con el permiso «Copias de seguridad» | RF-CF-10 |

## Copias de seguridad (ampliación, CU-20)

Marcas propuestas, a confirmar por el responsable ([README](README.md)). Diseño técnico:
[ADR-0048](../adr/0048-copias-de-seguridad-en-google-drive.md).

- **RF-CF-05** `[SI?]` **Copia fuera del servidor:** el sistema hace copias de seguridad en el Google Drive del
  responsable. Drive es solo la copia: la aplicación trabaja siempre con sus datos en el servidor y ninguna pantalla
  depende de Google para funcionar.
- **RF-CF-06** `[OK?]` **Qué lleva una copia**, en un solo archivo: la base; las fotos de documentos (facturas,
  remitos, comprobantes, hojas del cuaderno); las planillas de proveedores, procesadas y pendientes; las capturas
  de Sugerencias; las fotos de productos y los logos de clientes.
- **RF-CF-07** `[SI?]` **Qué no lleva:** las fotos de ejemplo de la prueba de IA (nunca salen del servidor, salvo
  hacia los proveedores de IA que se prueban); los secretos y la configuración del servidor, incluido el acceso a
  Drive (los rearma la instalación); el código y los parsers (están en GitHub); los reportes (salen de la base);
  los registros del servidor.
- **RF-CF-08** `[SI?]` **Solo la cuenta del responsable:** se conecta únicamente la cuenta de Google del ancla del
  SuperAdministrador (RF-US-30); cualquier otra se rechaza sin decir cuál es la correcta, y ninguna pantalla muestra
  ese correo. Nadie ve ni escribe el acceso a Drive: lo recibe el servidor directo de Google.
- **RF-CF-09** `[OK?]` **Cuándo:** una copia cada noche, fuera de la ventana de servicio (RNF-16), y una cuando se
  toca «Hacer una copia ahora». Una sola copia a la vez.
- **RF-CF-10** `[OK?]` **Retención:** se guardan las últimas 7 copias diarias, 4 semanales, 12 mensuales y 3 hechas
  a mano (parámetros de RF-CF-04); las más viejas se borran solas. El ambiente de pruebas también hace copias,
  con su retención corta.
- **RF-CF-11** `[SI?]` **Sin mezclar:** las copias de cada aplicación y de cada ambiente quedan en su propia carpeta
  y no las puede ver ni tocar otra aplicación ni otro ambiente. Antes de subir, el sistema comprueba que la carpeta
  es la suya; si no, no sube y avisa. El nombre de cada copia dice aplicación, ambiente, fecha y tipo.
- **RF-CF-12** `[OK?]` **Estado en Administración:** la cuenta conectada (sin el correo), la última copia (cuándo,
  tamaño, si salió bien y, si no, por qué en palabras simples), cuántas se guardan de cada tipo, «Hacer una copia
  ahora» y «Desconectar». Avisa si la última copia buena tiene más de 2 días.
- **RF-CF-13** `[SI?]` **Avisos al teléfono del responsable:** al conectar y al desconectar Google Drive (también si
  el acceso lo corta Google) y cuando una copia falla. Los avisos no llevan datos del negocio.
- **RF-CF-14** `[SI?]` **Restaurar solo por la terminal:** una copia se restaura solo por SSH, con un script y la
  guía de operación. Ninguna pantalla ofrece restaurar.
- **RF-CF-15** `[OK?]` **Sin cifrar en el MVP** (decisión del responsable): quien entre a la cuenta de Google ve los
  datos del negocio. Mitigaciones: verificación en dos pasos en la cuenta, la carpeta sin compartir y el aviso en
  Privacidad (RF-US-13). El cifrado con la passkey del responsable queda para una versión futura (ADR-0048).
