# CU-20 — Copias de seguridad

**Objetivo:** que los datos del negocio no se pierdan si se pierde el servidor: una copia por noche en el Google
Drive del responsable, que se configura y se mira desde Administración.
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
   - cuántas copias se guardan de cada tipo (diarias, semanales, mensuales, hechas a mano);
   - «Hacer una copia ahora» y «Desconectar».
2. Si la última copia buena tiene más de 2 días: «La última copia buena es de hace N días.»

## Flujo — hacer una copia ahora
1. Toca «Hacer una copia ahora» y confirma que es él (RF-US-29).
2. «Haciendo la copia…»; puede seguir usando la aplicación. Al terminar, el estado muestra la copia nueva.
- Si ya se está haciendo una: «Ya se está haciendo una copia.»
- Si falla, el estado dice por qué y el teléfono del responsable recibe el aviso (RF-CF-13).

## Flujo — cambiar cuántas se guardan
1. En los parámetros de la parte «Copias de seguridad», cambia cuántas diarias, semanales, mensuales y hechas a mano
   se guardan, y confirma que es él. Las diarias son como mínimo 1.
2. Desde la copia siguiente, las que sobran se borran solas.

## Flujo — desconectar
1. Toca «Desconectar», confirma la pregunta («Se dejan de hacer copias. Las que están en Drive quedan.») y confirma
   que es él.
2. «Google Drive desconectado.» El teléfono del responsable recibe el aviso.
- Si el responsable saca el acceso de Ferrebress desde su cuenta de Google, el sistema se da cuenta en la copia
  siguiente, queda desconectado y avisa igual.

## Flujo — la copia de cada noche (el sistema)
1. A las 3 de la mañana (hora de Argentina) arma la copia, comprueba que la carpeta de Drive es la de esta aplicación
   y este ambiente, la sube y comprueba que llegó entera.
2. Borra las copias que sobran según la retención.
3. Si algo falla, no borra nada, lo registra y avisa al teléfono del responsable.

## Restaurar (fuera de la aplicación, por SSH)
No es un flujo de pantalla: ninguna pantalla ofrece restaurar (RF-CF-14). El responsable baja la copia desde su
Drive, la pasa al servidor y la importa con el script de la guía de operación del servidor; después vuelve a
conectar Google Drive desde Administración.

## Texto propuesto para Privacidad (RF-US-13)
Para sumar a la página `/privacidad` en la construcción (el texto vive en el código):

> «Todas las noches se guarda una copia de seguridad de los datos del sistema (clientes, ventas, precios y las
> fotos y planillas cargadas) en el Google Drive del responsable del negocio. Las copias se guardan hasta 12 meses
> y después se borran solas.»

## Reglas
- Drive es solo la copia: ninguna pantalla espera a Google (RF-CF-05).
- Todas las acciones de esta parte piden el permiso exclusivo y confirmar justo antes; ver el estado pide el
  permiso, sin confirmar.
