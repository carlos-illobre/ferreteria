# CU-19 — Roles y permisos

**Objetivo:** que cada persona vea y haga solo lo que le toca, y que quien maneja el sistema lo decida desde la
aplicación, sin programar.
**Actores:** quien tiene el permiso de cada acción (RF-US-19); cualquier usuario, para lo que no pide permiso.
**Requisitos:** RF-US-03, RF-US-15, RF-US-16, RF-US-17, RF-US-18, RF-US-19, RF-US-20, RF-US-21, RF-US-22,
RF-US-23, RF-US-24, RF-US-25, RF-US-26, RF-US-27, RF-US-28; catálogo en [permisos.md](../requerimientos/permisos.md).
**Dependencias:** CU-01 (dura: usuarios autorizados y sesión).

## Flujo principal — crear un rol (pantalla Roles, permiso «Roles»)
1. El usuario abre **Roles** (en «Más»). Ve los roles con cuántas personas tiene cada uno; SuperAdministrador
   primero, marcado «Tiene todos los permisos», sin acciones. Los roles que tiene el propio usuario se ven, sin
   acciones: «Tenés este rol: no lo podés cambiar» (RF-US-20).
2. Toca «Nuevo rol», escribe el nombre (hasta 40 letras) y, si quiere, una descripción (hasta 200), y marca los permisos, agrupados por pantalla, cada uno con su explicación.
   Al marcar uno, se marcan solos los que necesita; esos no se pueden desmarcar mientras el que los necesita siga
   marcado («Lo necesita «Cambiar productos»»).
3. Lo guarda. El rol aparece en la lista y ya se puede dar a las personas.

## Flujo — cambiar un rol
1. En Roles, abre un rol que no sea SuperAdministrador ni uno que tenga el propio usuario.
2. Cambia el nombre, la descripción o marca y desmarca permisos (con los que se necesitan, como al crear), y
   guarda.
   - Si otra persona cambió o borró el rol mientras lo editaba: «Alguien cambió este rol mientras lo editabas. Mirá
     cómo quedó y volvé a hacer tu cambio.», con el rol como quedó (RF-US-27).
3. Quienes tienen ese rol ganan o pierden esos permisos desde su siguiente acción; sus pantallas abiertas se
   actualizan solas (RF-US-24).

## Flujo — borrar un rol
1. En Roles, toca «Borrar» en un rol que no sea SuperAdministrador ni uno que tenga el propio usuario.
2. Si alguien lo tiene, el aviso dice cuántas personas lo pierden; confirma.
3. El rol desaparece y quienes lo tenían pierden sus permisos (RF-US-25).

## Flujo — dar o quitar roles a una persona (Administración, permiso «Dar roles»)
1. En la lista de correos de Administración, cada renglón muestra los roles de esa persona.
2. El usuario toca los roles de otra persona, marca o desmarca roles y confirma. SuperAdministrador solo aparece
   para marcar o desmarcar si tiene también el permiso «Dar o quitar SuperAdministrador».
3. En su propio renglón los roles se ven pero no se pueden cambiar (RF-US-20).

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
- SuperAdministrador no se renombra, no se cambia y no se borra; tiene todos los permisos, también los futuros.
- Los permisos de roles alcanzan solo a otros: «Dar roles» y «Dar o quitar SuperAdministrador», a los roles de
  otras personas; «Roles», a los roles que
  no tiene quien lo usa. Nadie quita su propio correo.
- Un permiso marcado lleva marcados los que necesita ([permisos.md](../requerimientos/permisos.md), «Necesita»).
- Como nadie se quita SuperAdministrador a sí mismo, quien se lo quita a otro lo sigue teniendo: siempre queda uno.
- Se recomienda tener al menos dos cuentas con SuperAdministrador, por si se pierde una; el sistema no lo exige.
- El nombre de un rol es obligatorio, no se repite (sin importar mayúsculas) y no puede ser «SuperAdministrador».
- Límites: 100 roles, 50 roles por persona, nombre de 40 letras y descripción de 200 (RF-US-26).
- Un cambio sobre un rol que otra persona acaba de cambiar no se guarda: se avisa (RF-US-27).
- Un correo nuevo se autoriza sin roles; quitar un correo le quita sus roles.
- El servidor decide: cada pedido verifica su permiso, y lo que una persona no puede ver no se le manda.
- Pendiente: quién cambió qué roles y permisos lo va a guardar el módulo de auditoría, un desarrollo aparte.

## Anomalías que genera
Ninguna.

## Parámetros
Ninguno.
