# CU-19 — Roles y permisos

**Objetivo:** que cada persona vea y haga solo lo que le toca, y que quien maneja el sistema lo decida desde la
aplicación, sin programar.
**Actores:** quien tiene el permiso de cada acción (RF-US-19); cualquier usuario, para lo que no pide permiso.
**Requisitos:** RF-US-03, RF-US-15, RF-US-16, RF-US-17, RF-US-18, RF-US-19, RF-US-20, RF-US-21, RF-US-22,
RF-US-23, RF-US-24, RF-US-25, RF-US-26, RF-US-27, RF-US-28, RF-US-29, RF-US-30, RF-US-32, RF-US-33, RF-US-36, RF-US-37, RF-US-38; catálogo en [permisos.md](../requerimientos/permisos.md).
**Dependencias:** CU-01 (dura: usuarios autorizados y sesión).

## Flujo principal — crear un rol (pantalla Roles, permiso «Roles»)
1. El usuario abre **Roles** (una pestaña de Administración). Ve los roles con cuántas personas tiene cada uno; primero los dos protegidos:
   SuperAdministrador, sin acciones, y Administrador, que solo cambia quien tiene «Cambiar el rol Administrador»
   (RF-US-17).
2. Toca «Nuevo rol», escribe el nombre (hasta 40 letras) y, si quiere, una descripción (hasta 200), y marca los
   permisos, agrupados por pantalla, cada uno con su explicación. Los permisos exclusivos del SuperAdministrador no
   se ofrecen. Quien no tiene «Dar roles» y «Darse roles» marca solo los que tiene (RF-US-32), y los de administrar personas y roles, solo un
   SuperAdministrador (RF-US-17). Lo que no se puede marcar dice por qué.
   Al marcar uno, se marcan solos los que necesita; esos no se pueden desmarcar mientras el que los necesita siga
   marcado («Lo necesita «Cambiar productos»»).
3. Lo guarda. El rol aparece en la lista y ya se puede dar a las personas, ahí mismo o en Usuarios.

## Flujo — cambiar un rol
1. En Roles, abre un rol que no sea fijo (o Administrador, con «Cambiar el rol Administrador»). Uno que administra personas o
   roles lo cambia solo un SuperAdministrador; a los demás se les muestra para leer.
2. Cambia el nombre, la descripción o marca y desmarca permisos (con los que se necesitan, como al crear), y
   guarda. Sumarle permisos de sueldos a un rol que alguien tiene pide la huella (RF-US-29).
   - Si otra persona cambió o borró el rol mientras lo editaba: «Alguien cambió este rol mientras lo editabas. Mirá
     cómo quedó y volvé a hacer tu cambio.», con el rol como quedó (RF-US-27).
3. Quienes tienen ese rol ganan o pierden esos permisos desde su siguiente acción; sus pantallas abiertas se
   actualizan solas (RF-US-24).

## Flujo — borrar un rol
1. En Roles, toca «Borrar» en un rol que no sea fijo.
2. Si alguien lo tiene, la ventana dice quiénes lo pierden y qué deja de poder hacer cada uno; confirma. Si alguien lo recibió
   mientras tanto, no se borra y se ve cómo quedó.
3. El rol desaparece y quienes lo tenían pierden sus permisos (RF-US-25).

## Flujo — dar o quitar roles a una persona (Usuarios, una pestaña de Administración; permiso «Dar roles»)
1. En Usuarios, cada renglón muestra los roles de esa persona.
2. El usuario toca los roles de una persona (también los suyos), marca o desmarca roles y confirma. Solo puede
   marcar o desmarcar lo que su permiso alcanza (RF-US-18):
   - los de otra persona: «Dar roles»;
   - los propios: «Darse roles»;
   - Administrador (y los que administran personas o roles) y SuperAdministrador: «Dar o quitar Administrador» y «Dar o quitar SuperAdministrador» (exclusivos).

   Puede dar un rol con permisos que no tiene (RF-US-32); uno con sueldos, con la huella.
3. En su propio renglón, SuperAdministrador se ve pero no se puede desmarcar (RF-US-20).

## Flujo — ver quiénes tienen un rol, dárselo o quitárselo a alguien (pantalla Roles, RF-US-36)
1. En Roles, el usuario abre un rol y ve «Quiénes lo tienen»: la dirección de cada persona y la última vez que entró.
   Quien no ve la lista de correos de Usuarios ve solo cuántas son.
2. Para darlo, toca «Dárselo a alguien» y después a la persona, entre las que no lo tienen. Para quitarlo, toca a la
   persona y confirma en la ventana, que dice qué permisos pierde. Los permisos que hacen falta son los del flujo anterior.
   - Si es Administrador, SuperAdministrador u otro que administra personas o roles, o si se da uno con sueldos, después pide confirmar que es uno (RF-US-29).
   - Si otra persona cambió algo mientras tanto y ya no se puede: «No se hizo: alguien cambió algo mientras tanto. Mirá
     cómo quedó.», con todo como está ahora.
3. Con cambios del rol sin guardar, primero los guarda o los descarta.

## Flujo — ver qué puede hacer una persona (Usuarios, RF-US-38; solo SuperAdministrador)
1. En Usuarios, el usuario toca a una persona (también a sí mismo). En la compu se abre «Qué puede hacer» al lado de la lista, que
   queda a mano para pasar a otra persona; en el celular, en su página.
2. Ve quién es, sus roles, y dos listas agrupadas por pantalla: «Puede», cada permiso con qué deja hacer y qué rol se lo da
   («Puede · Se lo dan Encargado y Mostrador»), y «No puede». Elige ver todos, solo los que puede o solo los que no, o busca uno.
   - Sin roles: «Ninguno todavía», y en «Puede», «Solo lo que puede cualquiera que entra…».
3. Para cambiar algo, toca «Cambiar sus roles» (el flujo de dar o quitar roles) o uno de sus roles, que se abre en Roles.
4. Si algo cambia mientras mira, lo ve al momento. Si a esa persona le quitan el acceso, lo dice; si al que mira le quitan
   SuperAdministrador, se cierra.

## Flujo — confirmar un cambio de poder (RF-US-29)
1. El usuario hace algo que pide un permiso exclusivo: da o quita Administrador o SuperAdministrador, cambia el rol Administrador o quita la cuenta de alguien con un rol fijo; lo
   mismo con un rol que administra personas o roles; o da permisos de sueldos.
2. Antes de guardar, el sistema pide confirmar: «Para este cambio confirmá que sos vos.». En el celular pide la
   huella; en la compu muestra un código que la persona lee con su celular, donde confirma que lo pidió y pone la
   huella. La pantalla de la compu queda como estaba.
3. Con la confirmación hecha, se guardan todos los pasos del cambio (por ejemplo, varios roles en un mismo
   guardado), y recién entonces se ve «Listo: se guardó el cambio». Durante unos minutos, otros cambios de poder en
   ese dispositivo no la vuelven a pedir.
- Si cancela o la huella no coincide, no cambia nada.
- Un celular con otra cuenta no confirma: lo dice en el celular y en la compu.
- «No, cancelar» en el celular, o no poner la huella a tiempo: la compu lo dice y ofrece pedir otro código.
- Sin huella registrada, la compu y el celular dicen cómo registrarla; una instalación nueva, usada solo desde la
  compu, empieza así.
- Registrar una huella nueva pide prueba reciente (RF-US-33): con una sesión robada no se registra una huella para
  confirmar.
- La hoja de roles avisa antes de guardar que se va a pedir confirmar.

## Flujo — recuperar el SuperAdministrador (RF-US-30)
El ancla es la cuenta de `OWNER_EMAIL`, que al arrancar el servidor siempre vuelve a tener SuperAdministrador. No se
muestra en ninguna pantalla; el correo de Privacidad es otro y no da ningún rol.
- **Roban otra cuenta con SuperAdministrador:** el responsable reinicia el servidor desde su terminal; el ancla
  recupera el rol si se lo habían quitado. Entra con el ancla y quita los roles y la cuenta robada.
- **Roban la cuenta del ancla:** desde su terminal, el responsable quita la cuenta robada con sus roles, sesiones y
  huellas, cambia `OWNER_EMAIL` por otra cuenta de Google suya y reinicia; esa cuenta queda autorizada y con
  SuperAdministrador.
- Cuando el ancla le da un rol fijo a una cuenta que no lo tenía, el registro del servidor dice qué cuenta, sin
  mostrar el correo, y cada SuperAdministrador ve un aviso por permiso en Usuarios, arriba de «Quién puede
  entrar», también sin el correo, que se deja de mostrar solo a los pocos días (ADR-0047 §9). Sin ancla, el
  servidor no le da los roles fijos a ninguna otra cuenta.

## Flujo — entrar sin roles
1. Una persona con su correo autorizado y sin roles entra como siempre (CU-01).
2. Ve «Todavía no tenés permisos.», con el nombre de quienes pueden darle un rol (RF-US-28), y en el menú solo lo
   que puede cualquiera (RF-US-22, RF-US-23).
3. Cuando le dan un rol, la pantalla se actualiza sola y aparece lo que ahora puede hacer.

## Flujo alternativo — pantalla sin permiso
Si alguien llega a una pantalla que no puede abrir (dirección guardada, permiso quitado mientras la miraba), ve «No
tenés permiso para ver esta pantalla.», qué roles tienen ese permiso y el nombre de quienes pueden dárselo
(RF-US-28), y el menú con lo que sí puede abrir. Lo cargado en una venta en curso no se
pierde: queda guardado en el dispositivo como al actualizar la versión (RF-GE-04).

## Reglas
- Una persona puede hacer exactamente la suma de los permisos de sus roles (RF-US-18, RF-US-19).
- Dos roles protegidos: SuperAdministrador (lo de Administrador y los permisos exclusivos; nadie lo cambia ni lo borra) y Administrador
  (no se borra; sus permisos solo los cambia quien tiene «Cambiar el rol Administrador»). Ningún otro rol tiene un
  permiso exclusivo.
- Las reglas de roles son permisos: «Roles» alcanza a todos menos esos dos y los que administran personas o roles; «Dar roles», a los de otras
  personas; «Darse roles», a los propios; cada uno de esos dos tiene su permiso exclusivo para darlo y quitarlo. Quitar la cuenta de alguien con un rol fijo pide «Quitar
  cuentas con rol fijo».
- Un permiso marcado lleva marcados los que necesita ([permisos.md](../requerimientos/permisos.md), «Necesita»).
- Nadie se quita SuperAdministrador a sí mismo ni quita su propio correo, y solo un SuperAdministrador se lo quita
  a otro: siempre queda uno (RF-US-20).
- Se recomienda tener al menos dos cuentas con SuperAdministrador, por si se pierde el acceso a una; el sistema no
  lo exige.
- La instalación trae Encargado, Gerente, Contador y RRHH; se cambian y se borran como cualquiera (RF-US-37).
- El nombre de un rol es obligatorio, no se repite (sin importar mayúsculas) y no puede ser el de un rol fijo.
- Límites: 100 roles, 50 roles por persona, nombre de 40 letras y descripción de 200 (RF-US-26).
- Un cambio sobre un rol que otra persona acaba de cambiar no se guarda: se avisa (RF-US-27).
- Lo que pide un permiso exclusivo pide confirmar en el dispositivo justo antes (RF-US-29).
- Un correo nuevo se autoriza sin roles; quitar un correo le quita sus roles.
- El servidor decide: cada pedido verifica su permiso, y lo que una persona no puede ver no se le manda; tampoco
  sus archivos. El dispositivo borra lo que guardaba y la persona ya no puede ver (RF-US-24).
- Quién cambió qué roles y permisos, cuándo y con qué confirmación queda en el registro de actividad (RF-AU-12,
  [CU-21](CU-21-auditoria.md)).

## Anomalías que genera
Ninguna.

## Parámetros
Ninguno.
