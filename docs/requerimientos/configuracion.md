# CF — Configuración y Administración

- **RF-CF-01** `[SI]` **Configuración**: preferencias que afectan solo al usuario logueado.
  `[SI]` Activar o desactivar las **animaciones** (modo de ahorro de batería en el celular).
  `[OK]` Elegir la **paleta de colores**. El modo claro u oscuro se cambia con el sol y la luna de la
  cabecera y también es una preferencia. `[OK]` Las preferencias (animaciones, paleta y modo) se guardan **por usuario**, en el servidor: son las mismas en la
  laptop y en el celular.
- **RF-CF-02** `[SI]` **Administración**: parámetros que afectan a todos los usuarios.
- **RF-CF-03** `[SI]` **Ningún valor fijo en el código:** todo número que afecta a la aplicación (precios,
  porcentajes, umbrales, límites de rendimiento, memoria, disco, uso de IA, horarios y frecuencias…) se modifica
  desde Administración. `[SI?]` Los números de seguridad tienen mínimo y máximo fijos en el código y cambian solo con
  los resguardos de RF-CF-17 (ADR-0049).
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
  | Hora y frecuencia de las copias de seguridad, copias que se guardan de cada tipo y umbrales de espacio y tamaño (valores y límites en ADR-0048 §8) | Administración, con el permiso «Copias de seguridad» | RF-CF-09, RF-CF-10 |

## Copias de seguridad (ampliación, CU-20)

Marcas propuestas, a confirmar por el responsable ([README](README.md)). Diseño técnico:
[ADR-0048](../adr/0048-copias-de-seguridad-en-google-drive.md).

- **RF-CF-05** `[SI?]` **Copia fuera del servidor:** el sistema hace copias de seguridad en el Google Drive del
  responsable. Drive es solo la copia: la aplicación trabaja siempre con sus datos en el servidor y ninguna pantalla
  depende de Google para funcionar.
- **RF-CF-06** `[OK?]` **Qué lleva una copia:** la base; las fotos de documentos (facturas,
  remitos, comprobantes, hojas del cuaderno); las planillas de proveedores, procesadas y pendientes; las capturas
  de Sugerencias; las fotos de productos y los logos de clientes. Cada archivo se sube una sola vez y lo comparten
  todas las copias que lo nombran: cada copia sube solo la base y los archivos nuevos, y está completa.
- **RF-CF-07** `[SI?]` **Qué no lleva:** las fotos de ejemplo de la prueba de IA (nunca salen del servidor, salvo
  hacia los proveedores de IA que se prueban); los secretos y la configuración del servidor, incluido el acceso a
  Drive (los rearma la instalación); el código y los parsers (están en GitHub); los reportes (salen de la base);
  los registros del servidor.
- **RF-CF-08** `[SI?]` **Solo la cuenta del responsable:** se conecta únicamente la cuenta de Google del ancla del
  SuperAdministrador (RF-US-30); cualquier otra se rechaza sin decir cuál es la correcta, y ninguna pantalla muestra
  ese correo. Nadie ve ni escribe el acceso a Drive: lo recibe el servidor directo de Google.
- **RF-CF-09** `[OK?]` **Cuándo:** a la hora y con la frecuencia que se eligen en Administración (al principio, una
  por noche, fuera de la ventana de servicio, RNF-16), y cuando se toca «Hacer una copia ahora». Una sola copia a la
  vez. Si el servidor estaba caído a la hora de una copia, la hace al volver.
- **RF-CF-10** `[OK?]` **Retención:** se guardan las últimas N copias de cada tipo (frecuentes, diarias, semanales,
  mensuales, hechas a mano), con N en Administración (RF-CF-04), dentro de límites; las más viejas se borran solas,
  y nunca quedan menos de una diaria. El ambiente de pruebas también hace copias, con su retención corta.
- **RF-CF-11** `[SI?]` **Sin mezclar:** las copias de cada aplicación y de cada ambiente quedan en su propia carpeta
  y no las puede ver ni tocar otra aplicación ni otro ambiente. Antes de subir, el sistema comprueba que la carpeta
  es la suya; si no, no sube y avisa. El nombre de cada copia dice aplicación, ambiente, fecha y tipo.
- **RF-CF-12** `[OK?]` **Estado en Administración:** la cuenta conectada (sin el correo), la última copia (cuándo,
  tamaño, si salió bien y, si no, por qué en palabras simples), cuántas se guardan de cada tipo, cuánto ocupan en
  Drive, la próxima copia, «Hacer una copia ahora» y «Desconectar». Avisa si la última copia buena es más vieja que
  el umbral de Administración.
- **RF-CF-13** `[SI?]` **Avisos al teléfono del responsable:** al conectar y al desconectar Google Drive (también si
  el acceso lo corta Google), al cambiar un ajuste de las copias, cuando una copia falla, cuando pesa más que su
  umbral y cuando la última buena es más vieja que el suyo. Los avisos no llevan datos del negocio.
- **RF-CF-14** `[SI?]` **Restaurar solo por la terminal:** una copia se restaura solo por SSH, con un script y la
  guía de operación. Ninguna pantalla ofrece restaurar.
- **RF-CF-15** `[OK?]` **Sin cifrar en el MVP** (decisión del responsable): quien entre a la cuenta de Google ve los
  datos del negocio. Mitigaciones: verificación en dos pasos en la cuenta, la carpeta sin compartir y el aviso en
  Privacidad (RF-US-13). El cifrado con la passkey del responsable queda para una versión futura (ADR-0048).

## Secretos y números de seguridad (ADR-0049)

- **RF-CF-16** `[SI?]` **Secretos desde Administración:** los secretos que usa la aplicación (el acceso a Google Drive,
  las claves de IA, el token de GitHub, el cliente de Google del ingreso) se cargan desde Administración, con estos
  resguardos: nunca se muestran de vuelta (solo «Cargada el `<fecha>`», «Reemplazar» y «Borrar»); se guardan fuera
  de la base, así nunca entran en una copia; piden un permiso exclusivo y confirmar justo antes (RF-US-29); cada
  cambio avisa al teléfono del responsable; donde se puede, se prueban antes de guardarlos para que un error no deje
  a todos afuera.
  - Lo que hace falta para arrancar o para que entre la primera persona (el cliente de Google del ingreso y el correo
    del responsable) se carga por la terminal al instalar; el cliente se puede reemplazar después desde
    Administración. **El correo del responsable (el ancla, RF-US-30) solo se cambia por la terminal**: una sesión
    robada no puede mover el ancla.
  - Lo que la aplicación nunca usa (el aviso del despliegue, los secretos de GitHub Actions, la configuración de
    HTTPS) queda fuera de la aplicación.
- **RF-CF-17** `[SI?]` **Números de seguridad:** los que protegen el acceso o los datos (la ventana de la
  confirmación, la de la prueba reciente para registrar una huella, los límites de los códigos de ingreso, los
  mínimos de las copias de seguridad) tienen mínimo y máximo fijos en el código, así Administración no los puede
  llevar más allá de un límite seguro, y cambian solo con un permiso exclusivo, confirmación y aviso al teléfono.
