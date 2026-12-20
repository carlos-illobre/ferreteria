# CU-21 — Auditoría: quién hizo qué

**Objetivo:** que toda acción hecha en la aplicación quede registrada con quién, qué, cuándo, dónde y por qué, sin que
nadie la pueda cambiar desde la aplicación, y que el responsable la pueda buscar y leer en palabras.
**Actores:** cualquiera que usa la aplicación (lo que hace queda registrado sin que haga nada distinto); el sistema;
el responsable por la terminal del servidor; quien tiene el permiso exclusivo «Actividad» (`audit.manage`, del
SuperAdministrador), para verlo.
**Requisitos:** RF-AU-01 a RF-AU-23; diseño en [ADR-0050](../adr/0050-auditoria.md).
**Dependencias:** CU-19 (dura: permisos, roles y confirmación); CU-20 (dura: la cabeza de la cadena en las copias y
el registro de supresiones); CU-02 (blanda: parámetros).

## Flujo principal — una acción queda registrada (sin pantalla)
1. Un usuario cobra una venta en Vender.
2. El servidor la guarda y, en la misma transacción, guarda la entrada: quién (la cuenta), qué («Cobró una venta», la
   venta nueva, qué renglones y movimientos se agregaron, cuánto cambió el stock de cada producto), cuándo (la hora
   del servidor), dónde (celular o compu, la sesión, la IP, la pantalla Vender) y por qué (el permiso «Vender» y los
   roles que lo daban). Si no se pudo guardar la venta, no queda la entrada de una venta hecha, sino la de un cobro que
   falló, con el motivo (RF-AU-07).
3. El usuario no ve nada distinto ni espera más (RF-AU-22).

- **Cobro que esperó la conexión** (RF-GE-03): la entrada guarda la hora en que llegó y, aparte, «según el
  dispositivo», la hora en que se tocó «Cobrar».
- **Cambio de poder** (RF-US-29): la entrada dice además cómo confirmó (huella o Google) y a qué hora.
- **Sin permiso:** la entrada dice «No se hizo: sin permiso», con el permiso que faltaba. No guarda lo que se mandó.
- **Importar una lista:** la entrada dice cuántos productos cambiaron, no cada uno; el detalle está en el historial
  de precios (RF-LP-07).
- **El sistema** (tareas al arrancar y del día, copias): la entrada dice «El sistema», qué tarea y por qué corrió.
- **Por la terminal:** lo que el responsable hace con `sql.sh` o al restaurar una copia queda registrado la próxima vez
  que la aplicación arranca o corren las tareas del día (RF-AU-11).

## Flujo — buscar en el registro (pantalla Actividad, permiso «Actividad»)
1. El usuario abre **Actividad** (en «Más»). Ve lo último que pasó: quién, qué, cuándo y si se hizo. Esta consulta
   también queda registrada (RF-AU-08).
2. Filtra por persona (o «El sistema»), fechas, pantalla, resultado («Hecho», «No se hizo», «Sin permiso») o un
   registro (un producto, un cliente, una cuenta).
3. Abre una entrada y ve:
   - **Quién:** el nombre y el correo de la cuenta, o «El sistema» con la tarea, o «Persona borrada».
   - **Qué:** la acción en palabras y cada registro que cambió: campo, antes → después, con montos y cantidades como en
     el resto de la aplicación. Un secreto dice «Se cambió; no se muestra».
   - **Cuándo:** la hora del servidor; la del dispositivo si es otra.
   - **Dónde:** celular o compu, la sesión, la IP, la pantalla.
   - **Por qué:** «Con el permiso «Vender», que le daba el rol «Mostrador»», y la confirmación, si la hubo.
4. En el celular es lo mismo; los filtros se abren en una hoja.

- **Sin resultados:** «No hay actividad con esos filtros.»

## Flujo — revisar que nadie cambió el registro
1. En Actividad, el usuario toca «Revisar el registro».
2. El sistema recorre la cadena de entradas (RF-AU-13) y dice: «El registro está completo: se revisaron 12.345
   entradas desde el 3 de enero.»
- **Alguien lo cambió por fuera:** «Alguien cambió el registro por fuera de la aplicación: la entrada del 5 de marzo
  a las 10:02 no coincide.» El responsable lo compara con una copia de seguridad anterior.
- **Revisión sola:** cada N días (RF-AU-17) las tareas del día lo revisan entero; si no coincide, dejan un aviso arriba de
  Administración para quien tiene «Actividad», que se va solo a los N días (ADR-0047 §9).

## Flujo — cambiar cuánto se guarda (Administración, permiso «Actividad»)
1. En Administración, el usuario cambia «Años que se guarda la actividad» (entre 2 y 10).
2. El sistema pide confirmar que es él (RF-US-29) y deja un aviso arriba de Administración para quien tiene
   «Actividad» (ADR-0047 §9).
3. Si lo baja: «Se borrará la actividad de más de 3 años a partir del 27 de diciembre.» Hasta esa fecha se puede volver
   atrás sin perder nada (RF-AU-16). Si lo sube, rige enseguida.

## Flujo — una persona pide que se borren sus datos (RF-AU-14)
1. Se suprime el dato como hoy (borrar un cliente, la supresión que pide el titular de un correo).
2. En la misma operación, sus datos personales del registro dejan de poder leerse: sus entradas muestran «Persona
   borrada» y siguen diciendo qué se hizo y cuándo.
3. Si después se restaura una copia anterior, el script vuelve a aplicar la supresión (RF-CF-19).

## Reglas
- Nadie cambia ni borra una entrada desde la aplicación; solo se borran las vencidas, y ese borrado queda registrado.
- Los secretos nunca se guardan; los correos no se copian en las entradas.
- El registro está en la base y entra en las copias; al restaurar, vuelve al momento de la copia (RF-AU-18).
- Quien es administrador del servidor puede cambiar el registro; la cadena lo muestra solo si no la rehízo, y
  comparar con una copia anterior lo muestra igual.
- Los cinco casos que ya guardan quién (ADR-0023 §6) y la lista de operaciones de copia siguen en sus pantallas.

## Anomalías que genera
Ninguna: lo que no coincide y los cambios de cuánto se guarda dejan un aviso arriba de Administración para quien
tiene «Actividad» (ADR-0047 §9).

## Parámetros
Años que se guarda (5; entre 2 y 10), desde cuántos registros un cambio es masivo (200; entre 50 y 1000) y cada
cuántos días se revisa la cadena (7; entre 1 y 30), todos de seguridad (RF-AU-17).
