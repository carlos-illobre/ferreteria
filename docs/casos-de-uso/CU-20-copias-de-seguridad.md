# CU-20 — Copias de seguridad

**Objetivo:** que los datos del negocio no se pierdan si se pierde el servidor: copias en el Google Drive del
responsable, a la hora y con la frecuencia que se eligen, que se configuran y se miran desde Administración.
**Actores:** quien tiene el permiso exclusivo «Copias de seguridad» (`backups.manage`, del SuperAdministrador); el
sistema, cada noche; el responsable, por SSH, para restaurar.
**Requisitos:** RF-CF-05, RF-CF-06, RF-CF-07, RF-CF-08, RF-CF-09, RF-CF-10, RF-CF-11, RF-CF-12, RF-CF-13, RF-CF-14,
RF-CF-15; los parámetros de retención en RF-CF-04; diseño en [ADR-0048](../adr/0048-copias-de-seguridad-en-google-drive.md).
**Dependencias:** CU-19 (dura: permiso exclusivo y confirmación, RF-US-29); CU-02 (blanda: parámetros).

## Antes, una sola vez (el responsable, fuera de la aplicación)
1. En su Google Drive crea `copias-de-seguridad/` y, adentro, `ferrebress/`. No las comparte con nadie.
2. El cliente de Google del ambiente (el del ingreso, uno por ambiente y en su propio proyecto de Google Cloud)
   suma el alcance `drive.file` (paso a paso en la guía de operación del servidor).

## Flujo principal — conectar Google Drive (Administración)
1. El usuario abre **Administración** y ve la parte «Copias de seguridad»: «Las copias no están conectadas».
2. Toca «Conectar Google Drive». El sistema pide confirmar que es él (RF-US-29): huella en el celular, Google en la
   compu.
3. Se abre la pantalla de Google, que pide permiso para que Ferrebress guarde archivos en su Drive. Elige la cuenta
   del responsable y acepta.
4. Vuelve a Administración: «Listo: Google Drive conectado.» El teléfono del responsable recibe «Ferrebress
   `<ambiente>`: se conectó Google Drive».
5. La primera vez, el sistema crea en su Drive la carpeta del ambiente (`produccion` o `pruebas`) y muestra «Mové
   la carpeta `<ambiente>` a copias-de-seguridad/ferrebress/ en tu Drive», con un enlace que la abre. El aviso queda
   hasta que la primera copia sale bien.
- **Otra cuenta de Google:** «Esa cuenta de Google no es la del responsable. Entrá con la cuenta del responsable.»
  No se conecta nada y no se dice cuál es la cuenta correcta (RF-CF-08).
- **Cancela en Google o no acepta:** «No se conectó Google Drive.» Todo queda como estaba.
- **El servidor no tiene configuradas las copias** (falta el ambiente o el ancla): «Las copias no están
  configuradas en el servidor. Hay que hacerlo por la terminal.», sin el botón.

## Flujo — ver el estado
1. En Administración, la parte «Copias de seguridad» muestra:
   - «Conectado a la cuenta de Google del responsable» (sin el correo, RF-CF-08);
   - la última copia: cuándo, cuánto pesa y si salió bien; si falló, por qué en palabras simples («No se pudo
     llegar a Google Drive», «La carpeta de Drive no es la de este sistema», «No hay lugar en el servidor para
     armar la copia»);
   - cuántas copias se guardan de cada tipo (frecuentes, diarias, semanales, mensuales, hechas a mano) y cuánto
     ocupan en Drive;
   - cuándo es la próxima copia;
   - «Hacer una copia ahora» y «Desconectar».
2. Si la última copia buena es más vieja que el umbral: «La última copia buena es de hace N horas.»

## Flujo — hacer una copia ahora
1. Toca «Hacer una copia ahora» y confirma que es él (RF-US-29).
2. «Haciendo la copia…»; puede seguir usando la aplicación. Al terminar, el estado muestra la copia nueva.
- Si ya se está haciendo una: «Ya se está haciendo una copia.»
- Si falla, el estado dice por qué y el teléfono del responsable recibe el aviso (RF-CF-13).

## Flujo — cambiar los ajustes
1. En los ajustes de la parte «Copias de seguridad» cambia la hora de la primera copia del día, cada cuántas horas
   se hace una, cuántas se guardan de cada tipo, el espacio libre mínimo del servidor y los umbrales de los avisos,
   y confirma que es él. Cada valor tiene su mínimo y su máximo («Entre 1 y 60»); las diarias son como mínimo 1.
2. «Listo: se guardó el cambio.» La próxima copia se muestra con la hora nueva; desde la copia siguiente, las que
   sobran se borran solas. El teléfono del responsable recibe el aviso del cambio.

## Flujo — desconectar
1. Toca «Desconectar», confirma la pregunta («Se dejan de hacer copias. Las que están en Drive quedan.») y confirma
   que es él.
2. «Google Drive desconectado.» El teléfono del responsable recibe el aviso.
- Si el responsable saca el acceso de Ferrebress desde su cuenta de Google, el sistema se da cuenta en la copia
  siguiente, queda desconectado y avisa igual.

## Flujo — la copia programada (el sistema)
1. A la hora que toca (al principio, las 3 de la mañana de Argentina), comprueba que la carpeta de Drive es la de
   esta aplicación y este ambiente.
2. Sube los archivos (fotos, planillas, capturas) que todavía no están en Drive y, después, la base con la lista de
   los archivos que nombra; comprueba que todo llegó entero. La primera vez sube todos los archivos y puede tardar
   horas.
3. Borra las copias que sobran según la retención, y los archivos que ya no nombra ninguna copia guardada.
4. Si algo falla, no borra nada, lo registra y avisa al teléfono del responsable.
- Si el servidor estaba caído a la hora de la copia, la hace al volver.

## Restaurar (fuera de la aplicación, por SSH)
No es un flujo de pantalla: ninguna pantalla ofrece restaurar (RF-CF-14). En una máquina nueva, el responsable
instala con el cliente de Google del mismo ambiente, conecta Google Drive desde Administración y, por la terminal,
elige la copia y la restaura con el script de la guía de operación del servidor, que baja la copia y sus archivos y
comprueba que estén enteros. Si la aplicación no puede llegar a Drive, baja la copia y la carpeta de archivos a su
compu y se las pasa al mismo script.

## Texto propuesto para Privacidad (RF-US-13)
Para sumar a la página `/privacidad` en la construcción (el texto vive en el código):

> «El sistema guarda copias de seguridad de sus datos (clientes, ventas, precios y las fotos y planillas cargadas)
> en el Google Drive del responsable del negocio. Cada copia se guarda un tiempo (con los valores iniciales, hasta
> 12 meses) y después se borra sola.»

## Reglas
- Drive es solo la copia: ninguna pantalla espera a Google (RF-CF-05).
- Todas las acciones de esta parte piden el permiso exclusivo y confirmar justo antes; ver el estado pide el
  permiso, sin confirmar.
