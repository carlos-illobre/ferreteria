# CU-26 — Recibos de sueldo

**Objetivo:** hacer el recibo de cada mes, que el contador lo revise, y dárselo al empleado.
**Actores:** el responsable (o quien tenga «Recibos de sueldo» y «Emitir recibos de sueldo») y el contador («Revisar sueldos»).
**Requisitos:** RF-RS-01 a RF-RS-74 ([recibos-de-sueldo.md](../requerimientos/recibos-de-sueldo.md)).
**Dependencias:**
- **Dura:** CU-19 (permisos y huella), CU-21 (Actividad).
- **Blandas:** CU-15 (el gasto se anota ahí), CU-18, CU-20 (copias), CU-28 (mandar por correo).

## Antes, una sola vez
1. El responsable autoriza el correo del contador y le da el rol «Contador», armado en Roles con «Revisar sueldos».
2. Carga lo que sabe: del comercio, razón social, CUIT, domicilio, nombre de fantasía, logo, lugar de pago y primer mes; del empleado,
   nombre, CUIL, fecha de ingreso y correo.
3. El contador abre «Lo que falta completar». Cada punto dice de quién es y para qué hace falta. Confirma lo propuesto
   («Vendedor B») o lo cambia, y completa el resto: horas, sueldo acordado, ART, seguros. Al escribir el sueldo acordado
   ve el mínimo del convenio, la diferencia y cuánto le cuesta al comercio. **No se le vuelve a preguntar.**
4. **Con cada empleado adelante, vincula su celular:** en Empleado toca «Vincular su celular» y confirma con la huella. El empleado escanea el QR con la
   cámara, ve su nombre y para qué es, y pone la huella. Las dos pantallas dicen que quedó.
5. **Prueba previa:** el contador aprueba los casos de referencia y un mes de prueba con datos inventados. Recién
   después se hace el primer recibo verdadero.

## Flujo principal — el recibo del mes
1. El responsable abre Recibos de sueldo y toca «Hacer los de diciembre». Aparece un borrador por empleado, calculado.
2. Contesta qué pasó en el mes: «¿Faltó? ¿Hizo horas extra? ¿Trabajó un feriado? ¿Tomó vacaciones? ¿Tuvo licencia?». Lo
   normal es «Nada de esto».
3. Toca «Pasar a revisar» y le avisa al contador.
4. El contador entra con su cuenta y ve los recibos para revisar. No falta nada por completar y la escala cubre el mes.
5. Abre el recibo. Cada renglón muestra su cuenta. Está bien: toca «Aprobar».
6. El responsable paga por el banco, escribe la fecha de pago y la del último depósito de aportes, y toca «Emitir».
   Confirma con la huella. El recibo queda numerado y cerrado.
7. Toca «Mandar»: «Mandar el recibo de diciembre a Empleado de Prueba, empleado1@ejemplo.com». Confirma y queda
   «Mandado el 04/01/2027 10:32 a empleado1@ejemplo.com. Vence el 03/02/2027.»
8. El empleado abre el enlace del correo en ese celular, toca «Ver mi recibo» y pone la huella. Ve la hoja, la descarga o la imprime. El recibo de Ferrebress dice «Lo abrió
   el 04/01/2027 a las 11:05».
9. El recibo dice «Falta la firma». El empleado lo imprime, lo firma y lo devuelve; el responsable toca «Firmado», con
   la fecha, y guarda el papel.
- **O lo imprime:** en vez del paso 7, toca «Imprimir». Salen dos hojas: el empleado firma una, que queda en el comercio,
  y se lleva la otra.

## Variantes
- **El contador corrige:** cambia un importe, escribe el motivo («La categoría es otra desde este mes») y ve lo calculado
  al lado de lo corregido. Los descuentos se recalculan.
- **Algo que la aplicación no calcula:** el renglón dice «Lo pone el contador». «Aprobar» queda apagado y dice qué falta. En junio y en
  diciembre es el aguinaldo; con días de vacaciones, su pago. Escribe el importe bruto o marca «No corresponde».
  Si después cambia el sueldo, el ingreso o la salida, se lo vuelve a pedir; el impuesto a las Ganancias, también si cambia lo que pasó en el mes.
- **Falta algo por completar:** «Aprobar» queda apagado y lleva a la lista.
- **Cambia algo del empleado** (la categoría, las horas): el contador elige desde qué mes. Los emitidos no cambian.
- **Se terminó la escala cargada, o hay un acuerdo nuevo:** el contador carga la nueva y la confirma una vez, para todos
  sus meses.
- **Sube la escala:** si la diferencia es «a cuenta de futuros aumentos», baja sola y lo acordado queda igual. Si la escala
  la pasa, desaparece y rige el convenio.
- **Falta un valor** (no hay básico para esa categoría en el mes): el borrador dice cuál y no muestra un neto.
- **Los valores cambiaron después de calcular:** el borrador lo dice y ofrece «Calcular de nuevo»; lo corregido a mano
  se conserva.
- **Dos personas cambian el mismo borrador:** la segunda ve «Otra persona lo cambió antes».
- **Estaba mal y ya se emitió:** «Anular», con motivo y la huella; si ya se mandó, dice a quién avisarle. Se hace otro, que dice a cuál reemplaza, y pasa de nuevo por el
  contador.
- **El correo no salió:** dice por qué, con «Mandar otra vez» y «Descargar». Si no se sabe si salió, lo dice.
- **La dirección estaba mal:** el aviso llega a la casilla del comercio. Se corrige en el empleado, el enlace mandado deja de servir y se manda otra vez. Quien lo recibió por error no lo pudo abrir.
- **No tiene el celular vinculado:** «Primero hay que vincular su celular», con el botón para hacerlo ahí; mientras tanto, «Imprimir» o «Descargar».
- **No le llegó:** que mire en spam y marque «No es spam».
- **El enlace no abre** (venció, se mandó otro, es otro celular): la página dice que tiene que ser el celular vinculado y, si es ese, que pida que se lo manden de nuevo.
- **Cambió de celular o lo perdió:** se desvincula el viejo y se vincula el nuevo, en persona.
- **El QR venció o lo leyó otro:** «Mostrar otro código».
- **Sin correo configurado:** «Imprimir» o «Descargar».
- **Marcó «Firmado» por error:** toca otra vez y vuelve a «Falta la firma».
- **El empleado dejó de trabajar:** se anota la fecha. El último mes se calcula por los días trabajados y avisa: «La
  liquidación final no la calcula la aplicación». El contador pone sus dos importes: lo que paga aportes y lo que no.
- **Un mes anterior al primero del comercio:** no se ofrece.

## Qué ve el contador
Recibos de sueldo entera (recibos, comercios, empleados y valores), sin «Emitir», «Mandar» ni «Anular». Nada más del
negocio: ni ventas, ni clientes, ni reportes. Además, lo de cualquiera que entra: Configuración y el botón de reportar.

## Actividad
«Preparó un recibo de diciembre», «Corrigió 2 renglones», «Aprobó», «Emitió el N.º 12», «Lo mandó por correo», «Lo marcó firmado», «Completó
datos de un empleado», «Confirmó la escala», «Vinculó el celular de un
empleado», «Desvinculó el celular de un empleado». Con quién, cuándo y dónde; sin importes, CUIL ni correos.

## Anomalías que genera
- Un recibo aprobado que no se emitió y ya pasaron los días hábiles para pagar (no hay temporizador: se mira con las
  tareas del día). La ve y la revisa quien tiene «Recibos de sueldo».

## Parámetros
Ninguno en Administración: los valores viven en la sección, con su fecha y su fuente. La conexión del correo es
de CU-28.
