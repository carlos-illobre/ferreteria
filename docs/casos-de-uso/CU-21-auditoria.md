# CU-21 — Auditoría: quién hizo qué

**Objetivo:** que cada acción que hace una persona en la aplicación quede registrada con quién, qué, cuándo, dónde y
por qué, sin que nadie la pueda cambiar desde la aplicación. El responsable la busca y la lee en palabras.
**Actores:** cualquiera que usa la aplicación (lo que hace queda registrado sin que haga nada distinto); quien tiene el
permiso exclusivo «Actividad» (`audit.manage`, del SuperAdministrador), para verlo.
**Requisitos:** RF-AU-01 a RF-AU-22; diseño en [ADR-0050](../adr/0050-auditoria.md).
**Dependencias:**
- CU-19 (dura): permisos, roles y confirmación.
- CU-20 (dura): la cabeza de la cadena en las copias.
- CU-02 (blanda): parámetros.
- CU-03 (blanda): las anomalías de RF-AU-11.

## Flujo principal — una acción queda registrada (sin pantalla)
1. Un usuario cambia el teléfono de un cliente y guarda.
2. El servidor guarda el cambio y, al terminar, la entrada:
   - quién: la cuenta;
   - qué: «Cambió un cliente», el cliente y su teléfono antes → después;
   - cuándo: la hora del servidor;
   - dónde: celular o compu, la sesión, la IP, la pantalla Clientes;
   - por qué: el permiso «Clientes» y los roles que lo daban.
3. El usuario no ve nada distinto ni espera más (RF-AU-21).

- **Lo que la acción hace cambiar al sistema:** al importar una lista, la entrada dice «Importó una lista — Lista de
  Proveedor X: 3.000 precios cambiados, 12 productos nuevos», no cada precio. El detalle está en el historial de precios
  (RF-LP-07).
- **Cobro que esperó la conexión** (RF-GE-03): la entrada guarda la hora en que llegó y, aparte, «según el
  dispositivo», la hora en que se tocó «Cobrar».
- **Cambio de poder** (RF-US-29): la entrada dice además cómo confirmó (huella o Google) y a qué hora.
- **No se hizo** (RF-AU-10): una confirmación que falla o se cancela, una regla del negocio que rechaza («No hay stock
  suficiente») o un guardado que choca con el de otra persona quedan como «No se hizo», con el motivo. No se guarda lo
  que se mandó.
- **Sin permiso** (RF-AU-11): no va al registro; abre una anomalía para el SuperAdministrador, una por cuenta, tipo y
  día.
- **Lo que no se registra:** lo que la persona solo mira y lo que el sistema hace solo (copias, tareas del día, tareas
  al arrancar), y lo hecho por la terminal del servidor (RF-AU-02, RF-AU-03).

## Flujo — buscar en el registro (pantalla Actividad, permiso «Actividad»)
1. El usuario abre **Actividad** (en «Más»). Ve lo último que se hizo: quién, qué, cuándo y si se hizo.
2. Filtra por persona, fechas, pantalla, resultado («Hecho», «No se hizo») o un registro (un producto, un cliente, una
   cuenta).
3. Abre una entrada y ve:
   - **Quién:** el nombre y el correo de la cuenta.
   - **Qué:** la acción en palabras y lo que cambió a mano: campo, antes → después, con montos y cantidades como en
     el resto de la aplicación; el resumen de lo que hizo cambiar al sistema. Un secreto dice «Se cambió; no se
     muestra».
   - **Cuándo:** la hora del servidor; la del dispositivo si es otra.
   - **Dónde:** celular o compu, la sesión, la IP, la pantalla.
   - **Por qué:** «Con el permiso «Clientes», que le daba el rol «Mostrador»», y la confirmación, si la hubo.
4. En el celular es lo mismo; los filtros se abren en una hoja.

- **Sin resultados:** «No hay actividad con esos filtros.»

## Flujo — revisar que nadie cambió el registro
1. En Actividad, el usuario toca «Revisar el registro».
2. El sistema recorre la cadena de entradas (RF-AU-13) y dice: «El registro está completo: se revisaron 12.345
   entradas desde el 3 de enero.»
- **Alguien lo cambió por fuera:** «Alguien cambió el registro por fuera de la aplicación: la entrada del 5 de marzo a
  las 10:02 no coincide.» El responsable lo compara con una copia de seguridad anterior.
- **Revisión sola:** cada N días (RF-AU-16) la tarea del día la revisa entera; si no coincide, abre una anomalía para el
  SuperAdministrador.

## Flujo — cambiar cuánto se guarda (Administración, permiso «Actividad»)
1. En Administración, el usuario cambia «Años que se guarda la actividad» (entre 2 y 10).
2. El sistema pide confirmar que es él (RF-US-29).
3. Si lo baja: «Se borrará la actividad de más de 3 años a partir del 27 de diciembre.» Arriba de Administración queda
   un aviso para quien tiene «Actividad» (ADR-0047 §9). Hasta esa fecha se puede volver atrás sin perder nada. Si lo
   sube, rige enseguida.

## Privacidad: texto propuesto (a aprobar cuando se construya)
Se suma a la página de Privacidad (RF-US-13):

> **Registro de actividad.** Guardamos lo que hace cada persona que usa la aplicación: qué hizo, cuándo, desde qué
> dispositivo y dirección IP, y con qué permiso. Sirve para saber quién hizo cada cambio y para detectar usos indebidos.
> Solo lo ve quien administra el sistema. Se guarda hasta 10 años (lo que se elija en Administración) y después se borra
> solo. Si pedís que borremos tus datos, lo que hiciste en la aplicación se conserva en este registro hasta que vence,
> porque protege derechos de otras personas (Ley 25.326, art. 16, inc. 5).

## Reglas
- Nadie cambia ni borra una entrada desde la aplicación; las vencidas se borran solas.
- Los secretos nunca se guardan.
- El registro está en la base y entra en las copias; al restaurar, vuelve al momento de la copia (RF-AU-17).
- Quien es administrador del servidor puede cambiar el registro. La cadena lo muestra si no la rehízo; comparar con una
  copia anterior lo muestra igual.
- Los cinco casos que ya guardan quién (ADR-0023 §6) y la lista de operaciones de copia siguen en sus pantallas.

## Anomalías que genera
- **Pedido sin permiso:** una por cuenta, tipo y día, con cuántas veces pasó.
- **Registro cambiado por fuera.**

Las dos son para el SuperAdministrador (RF-AU-11).

## Parámetros
- Años que se guarda: 10, entre 2 y 10.
- Cada cuántos días se revisa la cadena: 7, entre 1 y 30.

Los dos son de seguridad (RF-AU-16).
