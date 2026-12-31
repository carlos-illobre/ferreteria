# RS — Recibos de sueldo

Ampliación pedida por el responsable: hacer los recibos de sueldo en Ferrebress, guardarlos y mandarlos por correo en
PDF. **La aplicación calcula, el contador verifica y corrige, y el responsable emite.** Convenio: Empleados de
Comercio (CCT 130/75). Caso de uso: [CU-26](../casos-de-uso/CU-26-recibos-de-sueldo.md). Fórmulas, fuentes, opciones y
etapas: [analisis/recibos-de-sueldo.md](../analisis/recibos-de-sueldo.md).

**Tipos:** `[SI]` es lo que pidió o decidió el responsable. `[OK]` es un detalle resuelto con la opción más simple.

**Palabras:** el **comercio** es quien paga el sueldo. Un **concepto** es un renglón del recibo. Un **remunerativo**
paga jubilación; un **no remunerativo**, no. Los **valores** son los números que cambian con cada acuerdo o resolución
(básicos, porcentajes, topes). El **período** es el mes que se paga.

## Alcance

- **RF-RS-01** `[SI]` **Sección propia, «RRHH»** (en «Más»), con sus pestañas Recibos, Empleados, Comercio y Escala, en la computadora y en el celular, con lo mismo en los
  dos.
- **RF-RS-02** `[SI]` **La aplicación calcula con las normas vigentes** y el contador verifica y, si hace falta,
  corrige.
- **RF-RS-03** `[SI]` **Es el mejor esfuerzo, sin garantía legal.** Lo dice una sola línea al lado de «Aprobar»: «La
  aplicación ayuda a calcular; lo que se aprueba lo responde quien lo revisa». Ningún otro texto promete validez.
- **RF-RS-04** `[OK]` **Lo que no calcula, lo dice; nunca pone cero.** El renglón queda «Lo pone el contador» y el
  recibo no se aprueba hasta que alguien escribe el importe o marca «No corresponde».
- **RF-RS-05** `[SI]` **La liquidación final y el impuesto a las Ganancias los hace el contador:** la aplicación dice que
  no los calcula y él pone el importe (RF-RS-04). `[OK]` Tampoco calcula indemnizaciones, embargos, comisiones ni sueldos
  por hora o por día.
- **RF-RS-06** `[OK]` **No reemplaza ningún trámite:** no registra al empleado, no presenta el F.931, no carga el
  Libro de Sueldos Digital y no paga.

## Datos

- **RF-RS-07** `[SI]` **Comercio:** nombre o razón social, CUIT, domicilio, **nombre de fantasía** y **logo**, que no
  tienen por qué ser los de Ferrebress. `[OK]` Puede haber más de uno. El recibo muestra siempre la razón social y el
  CUIT, también cuando lleva nombre de fantasía.
- **RF-RS-08** `[OK]` Del comercio se guarda también lo que cambia sus contribuciones: porcentaje patronal,
  certificado MiPyME (con vencimiento), ART, seguros y lo que pide el convenio. Lo completa el contador (RF-RS-60).
- **RF-RS-09** `[SI]` **Empleado:** nombre y apellido, CUIL, legajo, fecha de ingreso (la escribe la persona), categoría,
  horas por semana, correo, y comercio. `[OK]` Se carga una vez y se reutiliza. El CUIL y el CUIT se revisan con su
  dígito verificador y su prefijo. `[SI]` Una fecha se escribe con barras, guiones, puntos o sin nada («12122026»), y al
  salir de la caja se ve 12/12/2026; un mes, igual.
- **RF-RS-10** `[OK]` **Solo lo necesario:** no se guardan CBU, número de cuenta, estado civil, diagnósticos,
  certificados ni la afiliación al sindicato como dato del empleado. Un descuento sindical es un concepto del recibo.
- **RF-RS-11** `[OK]` **Deja de trabajar:** se anota la fecha. No aparece para meses posteriores y sus recibos quedan.
  **Si vuelve a entrar,** se carga de nuevo con el mismo CUIL, desde un mes posterior al que dejó: sus recibos de antes quedan
  donde estaban, y «Antigüedad desde» no propone ninguna fecha: dice cuándo trabajó antes con ese CUIL en el comercio y el contador escribe
  desde cuándo se cuenta.
- **RF-RS-12** `[SI]` **Un recibo emitido no cambia** cuando cambian los datos del comercio, del empleado o los valores:
  guarda todo como estaba, con su PDF.

## Cálculo

- **RF-RS-13** `[OK]` **El mes empieza calculado:** la aplicación propone el recibo con los datos del mes anterior y
  pregunta solo lo que pasó en el mes: faltas, horas extra, feriados trabajados, vacaciones, licencias.
- **RF-RS-14** `[SI]` **Calcula en un mes común:** básico por categoría, antigüedad, asistencia y puntualidad, sumas no
  remunerativas, horas extra, feriado trabajado, faltas, licencias pagas, jornada parcial, ingreso o salida a mitad de
  mes, aportes del empleado, descuentos del convenio y contribuciones del comercio. Fórmulas en el
  [análisis](../analisis/recibos-de-sueldo.md#3-cómo-se-calcula-cada-concepto).
- **RF-RS-15** `[OK]` **Después:** vacaciones y aguinaldo, en su propia etapa. Hasta entonces rige RF-RS-04: «Aguinaldo» se pide en
  junio y en diciembre; «Vacaciones», cuando el mes dice que hubo días, y otra vez si los días cambian; la liquidación final, en el mes
  de la salida y en dos importes: lo que paga aportes y lo que no (Ley 24.241, arts. 6 y 7). Los tres se piden otra vez, también un
  «No corresponde», si cambia el ingreso, la salida o el sueldo de un mes común.
  - `[SI]` **El contador escribe el importe bruto y la aplicación calcula lo demás:** lo que paga aportes entra en las mismas bases que el
    sueldo, con sus descuentos y sus contribuciones, y cada renglón se corrige como cualquier otro.
  - `[OK]` **El aguinaldo tiene topes propios,** también el que va dentro de la liquidación final: la mitad de los del mes, en proporción
    a los días del semestre que trabajó (tope: [Decreto 433/94](https://www.argentina.gob.ar/normativa/nacional/decreto-433-1994-10844/actualizacion),
    reglamentación del art. 9, punto 2; los $ 7.003,68: [Ley 27.541](https://www.argentina.gob.ar/normativa/nacional/ley-27541-333564/actualizacion),
    art. 22). La base mínima va igual, por lo mismo; los $ 10.000 del art. 23 son del mes y no se repiten. Lo confirma el contador (RF-RS-60).
- **RF-RS-65** `[OK]` **Datos imposibles:** más faltas que días, cero horas, salida antes del ingreso, una fecha que no existe
  o una corrección con el signo cambiado no dan un recibo: dice cuál es el problema. Si los descuentos superan lo que cobra, lo avisa y no hay recibo.
- **RF-RS-16** `[OK]` **Cada renglón explica su cuenta** en palabras y muestra base, unidad y monto: «11 % de
  $ 1.505.016,01».
- **RF-RS-17** `[OK]` **Cuentas exactas:** en centavos enteros; cada renglón se redondea al centavo más cercano (el medio
  centavo, para arriba) y los totales suman los renglones ya redondeados.
- **RF-RS-18** `[OK]` **Aviso de Ganancias:** si el sueldo llega al importe que carga el contador, agrega el renglón
  «Impuesto a las Ganancias: lo pone el contador» (RF-RS-04). El importe se pide otra vez, aunque el sueldo quede por debajo, si cambia lo
  que cobra en el mes: el sueldo, las novedades, otro importe o un renglón corregido; o si cambian el ingreso o la salida.
- **RF-RS-19** `[OK]` **Aviso de descuentos altos:** si los descuentos que no son de ley pasan el 20 %, lo dice (LCT,
  art. 133).
- **RF-RS-56** `[SI]` **La categoría se elige de la lista del convenio,** nunca se escribe. `[OK]` Están todos los grupos
  (maestranza, administrativos, cajeros, auxiliares, auxiliares especializados y ventas), cada categoría con sus tareas en
  palabras simples y su básico del mes. La decide **la tarea, no el importe**: la aplicación no la deduce del sueldo. El contador la confirma (RF-RS-62).
- **RF-RS-57** `[SI]` **Sueldo acordado por encima del convenio:** en el empleado se escribe lo acordado, en mano o en
  bruto, para un mes sin novedades. La aplicación muestra el mínimo del convenio para su categoría y antigüedad y agrega
  la diferencia como un concepto aparte, remunerativo. Las faltas y las horas extra del mes se calculan después, sobre ese sueldo.
  - `[OK]` **Si es menos que el mínimo,** lo dice y usa el mínimo: «Lo acordado es menos que el convenio».
  - `[OK]` **Qué es la diferencia lo elige el contador:** «A cuenta de futuros aumentos» (cuando sube el convenio, la
    diferencia baja y lo acordado queda igual) o «Adicional voluntario» (no baja: el importe se confirma una vez y queda). Sin
    elegirlo no se aprueba. Si cambia lo acordado, se vuelve a preguntar.
- **RF-RS-58** `[OK]` **De en mano a bruto, exacto:** encuentra el importe que da ese neto al centavo. Cuando el redondeo
  no lo permite, da el neto más cercano sin quedar por debajo, y la pantalla muestra los centavos de más.
- **RF-RS-59** `[SI]` **El costo para el negocio va al lado del neto,** en el empleado y en el borrador: cuánto cobra en
  mano, cuánto es el bruto y cuánto le cuesta al comercio.

## Valores

- **RF-RS-20** `[OK]` **Cada valor lleva desde cuándo rige, hasta cuándo si se sabe, y de dónde sale** (acuerdo o
  resolución, con su enlace). Uno nuevo se agrega: no pisa al anterior, así un mes viejo se calcula con los suyos.
- **RF-RS-21** `[OK]` **Se cargan en «Valores»,** dentro de la sección, con el permiso de revisar. Los básicos se pueden
  pegar desde una planilla. Los que vienen de fábrica, con su fuente, son una propuesta a confirmar.
- **RF-RS-22** `[SI]` **Lo único que se vuelve a confirmar es la escala, cuando cambia.** `[OK]` Una escala confirmada vale
  para todos los meses que trae. **Nunca hace pasar por actual un valor viejo:** si ninguno cubre el mes, el borrador lo
  dice y no se puede aprobar. Cuando termina una escala nueva, no vuelve la anterior: falta. Al revisar se ve siempre de qué acuerdo es la escala, de qué fecha y hasta qué mes llega.
  El tope de jubilación, que cambia todos los meses, se pide solo si el sueldo llega al 90 % del último cargado.
- **RF-RS-23** `[OK]` **Qué cambia sin versión nueva:** básicos, porcentajes, topes, sumas fijas, qué conceptos suman a
  cada base, y un concepto nuevo que sea un importe fijo o un porcentaje. **Qué necesita una versión nueva:** una cuenta
  de otra forma, otro modelo de recibo, Ganancias.

## Lo que completa el contador

- **RF-RS-60** `[SI]` **Se completa una vez y queda guardado.** Todo lo que hay que saber de sueldos lo completa el
  contador, por empleado o por comercio, y se usa todos los meses sin volver a preguntarlo. El responsable no necesita saberlo.

  | De quién | Qué completa | Propuesta de fábrica |
  |---|---|---|
  | Empleado | Categoría | Vendedor B, para quien atiende el mostrador |
  | | Fecha desde la que cuenta la antigüedad | La de ingreso |
  | | Horas por semana | 48, jornada completa |
  | | Obra social: su nombre, opcional. Vacío, el recibo dice solo «Obra social» | Sin propuesta |
  | | Sueldo acordado, en mano o en bruto, y qué es la diferencia | Sin acordar: el del convenio. Qué es la diferencia, sin propuesta |
  | | Aportes al sindicato y a FAECYS | 2 % y 0,5 % |
  | Comercio | Contribuciones patronales, MiPyME y descuentos de la base | 18 %; $ 7.003,68 y, con hasta 25 empleados, $ 10.000 a repartir |
  | | Banco donde se depositan los aportes | Sin propuesta |
  | | ART, seguros, OSECAC, INACAP y La Estrella | Lo de fuente oficial o del acuerdo; ART, La Estrella y el seguro del convenio, sin propuesta |
  | | Hora extra y falta | Sueldo ÷ 200; sueldo ÷ 30 |
  | | Si la falta baja también lo no remunerativo y los $ 7.003,68 | Sí; sí |
  | | Horas extra y feriados sobre las sumas no remunerativas | En un renglón aparte, no remunerativo |
  | | Si la asistencia cuenta las extras, los feriados y la diferencia con el convenio | Sí |
  | | Si el faltante de caja suma a la asistencia | No |
  | | Si el faltante de caja y los kilómetros se pagan aparte del sueldo acordado | Sí |
  | | Feriado no trabajado | Se descuenta un día ÷ 30 y se paga uno ÷ 25 |
  | | Media jornada: las horas de más, hasta la jornada completa | Sin recargo, en un renglón aparte |
  | | Si «a cuenta de futuros aumentos» absorbe también los años nuevos de antigüedad | No |
  | | Si el aguinaldo tiene sus propios topes, la mitad de los del mes (RF-RS-15) | Sí |
  | | Mes incompleto: cómo se cuentan los días, y si el tope va en proporción | Sobre 30 (el 28 de febrero son 3 días); sí |
  | | En qué rubro del gráfico va OSECAC | Obra social |

  `[OK]` **Lo confirmado se vuelve a pedir si cambia aquello para lo que se confirmó:** la antigüedad, si se corrige la fecha de ingreso; el
  adicional voluntario, si se corrige la categoría, la antigüedad, las horas, los aportes o las tareas con que se calculó; cuántas personas
  emplea, desde el mes en que alguien entra o se va, con el número que quedaría.

- **RF-RS-61** `[SI]` **«Lo que falta completar»** es una lista para el contador: qué falta, de quién y para qué se
  necesita («ART de Comercio de Prueba: sin eso no se sabe cuánto paga el comercio»). `[OK]` Va arriba de la sección, con
  cuántas quedan; cada una se abre, se completa y sale de la lista. Quien no puede completarla la ve sin poder tocarla.
- **RF-RS-62** `[SI]` **Lo que viene de fábrica dice «Propuesto, sin confirmar»** hasta que el contador lo confirma o lo
  cambia. Con algo necesario sin confirmar, el borrador se calcula y **ningún recibo se aprueba**.
- **RF-RS-73** `[SI]` **Un sí o no se contesta en su renglón** (RF-GE-17) en «Lo que falta completar», el empleado y el comercio; también una de
  pocas opciones. Se guarda al tocar, con «Deshacer», y el renglón queda con la respuesta y «Vale desde diciembre de 2026»; tocar eso
  permite elegir otro mes (RF-RS-63). Si un «Sí» lleva otro dato, se abre debajo: hasta cuándo vale el certificado MiPyME. Lo propuesto
  se confirma ahí mismo. Lo que pide un importe, una fecha o varios datos sigue en su ventana.
- **RF-RS-64** `[OK]` **Tareas que el convenio paga aparte:** pregunta, por empleado, si cobra dinero a los clientes en
  forma habitual, si arma vidrieras y si hace viajes largos como chofer o ayudante. Todo cajero cobra dinero: no se pregunta. Sin
  la respuesta, falta un dato; con un sí, el recibo lleva su renglón (convenio, arts. 23, 30 y 36).
- **RF-RS-63** `[SI]` **Un cambio dice desde qué mes vale,** y uno cargado para más adelante no se pierde si después se carga otro
  anterior. `[OK]` Al principio propone el primer mes sin recibo emitido y no
  deja elegir uno anterior. Un mes anterior se completa igual si entre ese y el siguiente ya cargado no hay ningún recibo
  emitido: lo que emitió un comercio no traba los meses de otro que empezó antes. Los recibos emitidos quedan como estaban y se ve qué valía en cada mes. Si se pide cambiar un mes cerrado, dice
  qué hacer: anular el último recibo emitido o corregir el renglón en el que sigue.

- **RF-RS-66** `[SI]` **El lugar de pago y el banco del último depósito son datos del comercio:** se completan una vez y quedan guardados. El lugar es
  su domicilio mientras no se escriba otro. `[OK]` El banco lo completa el contador, y sin él falta un dato: el recibo tiene que
  decirlo (RF-RS-33). Cada recibo emitido guarda los que usó.

## Revisar, aprobar y emitir

- **RF-RS-24** `[SI]` **El contador entra con su cuenta de Google y su rol,** y ve solo las pantallas de sueldos.
- **RF-RS-25** `[SI]` **Estados:** borrador → para revisar → aprobado → emitido → anulado. El contador corrige y aprueba;
  emite el responsable o quien tenga el permiso.
- **RF-RS-26** `[OK]` **Corregir pide un motivo.** El renglón muestra lo calculado, lo corregido y el motivo. Lo que
  depende de él se recalcula. «Volver a lo calculado» lo deshace.
- **RF-RS-27** `[OK]` Cambiar algo de un recibo aprobado lo devuelve a «para revisar».
- **RF-RS-28** `[OK]` **Emitir** le pone número, la fecha del día y lo cierra. El número es correlativo por comercio y
  no se reutiliza.
- **RF-RS-29** `[SI]` **Nunca una fecha falsa:** la fecha de emisión la pone el servidor y no se edita; la fecha de pago
  la escribe la persona y no puede ser futura al emitir, ni anterior al mes del recibo. El último depósito de aportes puede ser de
  algunos meses antes, no de un año o más.
- **RF-RS-30** `[OK]` **Meses anteriores a empezar:** al cargar el comercio se elige su primer mes en Ferrebress y no se
  hacen recibos de meses anteriores. Un mes posterior que se emite tarde muestra su fecha de emisión verdadera.
- **RF-RS-31** `[SI]` **Corregir uno emitido:** se anula y se hace otro, que dice a cuál reemplaza. **Anular pide el motivo**
  y la huella; si ya se había mandado, dice a quién, para avisarle. `[OK]` El anulado queda en el historial, su número no
  se vuelve a usar y su PDF dice «Anulado». Un solo recibo vigente por empleado, período y tipo. A uno de otro
  comercio no lo reemplaza: la numeración es de cada comercio.
  - `[SI]` **El que lo reemplaza empieza con lo que pasó en el mes** en el anulado, para corregir solo lo que estaba mal. `[OK]` También con los
    importes que puso el contador; lo corregido a mano no pasa.
  - `[SI]` **Cuál reemplaza lo dice la pantalla,** no el PDF.

## El recibo

- **RF-RS-32** `[OK]` **Sigue el modelo oficial** (Decreto 407/2026, Anexo III): datos, lo que paga el comercio, sueldo
  bruto y descuentos, neto, detalle de la composición y gráfico.
- **RF-RS-33** `[OK]` **Suma lo que la ley pide y el modelo no muestra:** el neto en letras y el lugar para la firma del
  empleado («Recibí copia fiel de este recibo»). Más la fecha de pago y la del último depósito de aportes, con su
  período y banco.
- **RF-RS-34** `[SI]` **PDF en A4, igual siempre y en todos los dispositivos,** con logo, letra incluida y acentos. Una
  hoja por recibo, o dos si tiene muchos renglones, cada una con el encabezado y el lugar para las firmas; al imprimir salen dos copias (RF-RS-41). Los
  porcentajes del gráfico suman 100 exacto.
- **RF-RS-35** `[OK]` Un borrador en PDF dice «Borrador, sin valor» cruzado en la hoja.

## Mandarlo por correo

- **RF-RS-36** `[SI]` **Le manda al empleado un correo con un enlace a su recibo,** desde el recibo emitido. El PDF no va adjunto:
  Gmail marca un archivo cifrado como peligroso o lo manda a spam, y uno mandado no se puede retirar.
- **RF-RS-37** `[SI]` **Sale desde el Gmail del negocio** ([correo.md](correo.md), RF-CR-01 a RF-CR-14): los recibos son
  su primer uso.
- **RF-RS-38** `[OK]` **Antes de mandar muestra a quién:** nombre y correo completos, y el texto. El correo lleva el período y el
  nombre del comercio, sin importes, y **pide firmarlo y devolverlo** (`[SI]`).
- **RF-RS-39** `[SI]` **El recibo se abre solo con la huella del celular que el empleado vinculó** (RF-RS-67). `[OK]` El PDF no tiene clave.
- **RF-RS-67** `[SI]` **El celular se vincula una vez, en persona.** «Vincular su celular» muestra un QR que sirve una sola vez; el empleado lo escanea,
  lee para qué es, ve su nombre y pone la huella. Quien atiende ve el mismo nombre en su pantalla y cuándo terminó. Pide «Emitir recibos de sueldo» y
  confirmar. No le da ninguna entrada a Ferrebress. «Desvincular», en cualquier momento. Queda en Actividad y le llega un correo al empleado: «Se vinculó un celular».
  Sin celular vinculado no se manda: «Primero hay que vincular su celular. Mientras tanto, imprimilo o descargalo.» `[OK]` Hasta dos celulares por empleado, cada uno con el día y la hora en que se vinculó.
  `[OK]` Vale solo el último código de cada empleado: mostrar otro, cerrar la ventana del código, vincular un celular o desvincular uno termina los anteriores. También termina si quien lo mostró
  cerró su sesión o perdió el permiso.
- **RF-RS-68** `[SI]` **El enlace no se puede adivinar y vence a los 30 días.** Abre solo ese recibo, no un historial. El correo y la página dicen hasta qué día sirve.
- **RF-RS-69** `[SI]` **Deja de servir** si se anula el recibo, si se manda otra vez o si cambia el correo del empleado. `[OK]` También si cambia su CUIL: puede ser
  otra persona, y además hay que vincular el celular de nuevo. Si dejó de trabajar, sus enlaces siguen hasta que vencen y el celular queda hasta que alguien toque «Desvincular». Si
  el correo nuevo no salió, el enlace anterior sigue sirviendo.
- **RF-RS-70** `[SI]` **La página no dice nada antes de la huella:** ni de quién es, ni de qué mes, ni de qué comercio, ni si el enlace existe, venció o se anuló. La respuesta es la misma en todos los
  casos. No queda en buscadores, ni en copias del navegador, ni en registros. Que un programa de correo abra el enlace no cuenta como abierto. `[OK]` Hay un tope de pedidos por red.
- **RF-RS-71** `[SI]` **El correo no puede parecer un engaño:** dice quién lo manda y por qué, muestra la dirección entera y no pide contraseñas.
- **RF-RS-72** `[SI]` **Se entiende sin saber de computadoras:** un botón, «Ver mi recibo»; después la hoja, «Descargar», «Imprimir» y «Pantalla completa» (RF-RS-74). Si no abre, dice qué hacer. Mientras nadie lo
  abrió, la pantalla del recibo dice: «Si no le llegó, que mire en spam y marque «No es spam».»
- **RF-RS-40** `[OK]` **El recibo muestra cada envío** con su estado (RF-CR-08), cuándo se abrió por primera vez («Lo abrió el 30/12/2026 a las 10:15»), hasta cuándo sirve y «Mandar otra vez».
- **RF-RS-41** `[SI]` **«Mandar por correo» e «Imprimir» van juntos en el recibo emitido.** `[OK]` Imprimir abre la
  impresión del navegador con dos hojas iguales: una firmada queda en el comercio y la otra es del empleado. Sin
  impresora, «Descargar» da el mismo PDF para imprimirlo en otro lado. Sin correo configurado, todo lo demás anda igual.
- **RF-RS-74** `[SI]` **La hoja de un recibo emitido se ve en pantalla completa** con doble clic o doble toque (RF-GE-18). `[OK]` También con «Pantalla
  completa», arriba de la hoja, con su tecla y, con las flechas en la hoja, Enter. En la página del empleado (RF-RS-72), igual: dos toques o su botón.
  - **Se dibuja al tamaño en que se ve,** sin estirarse. Las dos copias van una debajo de la otra.
  - **Con los importes ocultos se abre tapada,** con el ojo a mano (RF-RS-47). Al cerrarla no queda nada en la memoria (RF-RS-49), y
    «Reportar un error» no la captura sola.
- **RF-RS-42** `[SI]` **En pruebas el recibo sale de verdad, al correo cargado del empleado,** y dice «Este es un recibo de prueba: no
  tiene validez.» `[OK]` En preproducción, la demo y el desarrollo no sale ninguno (RF-CR-12).

## Historial

- **RF-RS-43** `[SI]` **Todos los recibos generados,** con su estado y sus envíos. `[OK]` Se buscan por persona, período
  y comercio, y se descargan o se vuelven a mandar.
- **RF-RS-44** `[SI]` **El empleado firma en papel.** `[OK]` Un recibo emitido dice «Falta la firma» hasta que alguien con
  «Recibos de sueldo» toca «Firmado» y elige la fecha (entre la de emisión y hoy; al principio, hoy). Se puede sacar la
  marca. El historial se filtra por «Falta la firma». La marca no prueba nada por sí sola: la prueba es el papel, que se guarda 10
  años, y la pantalla lo recuerda al marcarlo.

## Quién lo ve y cómo se cuida

- **RF-RS-45** `[SI]` **Los sueldos los ve solo quien tiene un rol con sus permisos.** Son tres permisos propios. De
  fábrica los traen RRHH (los tres) y Contador (ver y aprobar); Administrador y SuperAdministrador, no. Quien administra puede dar
  esos roles, también a sí mismo (RF-US-32), confirmando con la huella justo antes (RF-US-29). Sin ellos, nada de sueldos llega por ningún lado: ni sus pantallas, ni sus
  anomalías o cuántas hay, ni un importe en Actividad. Cargar a alguien con su correo, o cambiarle el CUIL a quien tiene uno, también pide
  «Emitir recibos de sueldo» y confirmar: decide a dónde llega un recibo. En preproducción no hay datos de sueldos (RF-CF-23).

  | Id | Nombre | Qué deja hacer | Necesita |
  |---|---|---|---|
  | `payroll.review` | Revisar sueldos | Ver los recibos, los comercios y los empleados, completar lo que falta, cargar la escala, corregir y aprobar. | — |
  | `payroll.manage` | Recibos de sueldo | Cargar comercios y empleados y preparar los recibos y marcarlos firmados. | `payroll.review` |
  | `payroll.issue` | Emitir recibos de sueldo | Emitir, mandar y anular recibos, cambiar el correo de un empleado y vincular su celular. | `payroll.manage` |

- **RF-RS-46** `[OK]` **Lo que deja hacer «Emitir recibos de sueldo» pide confirmar con la huella** (RF-US-29). Ver, preparar,
  corregir y aprobar no.
- **RF-RS-47** `[SI]` **Los importes empiezan ocultos** cada vez que se abre la sección; el ojo de la cabecera los
  muestra. Tapan también el importe que ya trae el campo de una ventana, que tiene su propio ojo. Mostrarlos acá no cambia
  las demás pantallas.
- **RF-RS-48** `[OK]` **Actividad** guarda quién preparó, completó, corrigió, aprobó, emitió, anuló, mandó, marcó firmado o confirmó la escala,
  y de qué período; descargar e imprimir no, como toda lectura (RF-AU-03). Sin importes, CUIL, correo ni motivo: de esos campos dice solo que cambiaron. El empleado
  va por su número interno, como un cliente (RF-AU-14).
- **RF-RS-49** `[OK]` **Nada queda en el dispositivo,** salvo el PDF que alguien descarga; al descargarlo en la compu
  dice «Quedó en Descargas de esta compu».
- **RF-RS-50** `[SI]` **Van en las copias de seguridad** (RF-CF-05), con su PDF y su logo, aunque no estén cifradas:
  quien robe esa cuenta de Google ve los sueldos. **Condición:** la verificación en dos pasos en esa cuenta. `[OK]`
  «Copias de seguridad», en Administración, lo dice: «Las copias llevan los recibos de sueldo. Tené activada la
  verificación en dos pasos en esa cuenta de Google.»
- **RF-RS-51** `[OK]` **Se guardan al menos 10 años.** Ninguna pantalla borra un emitido. Un borrador y un empleado sin
  recibos emitidos se borran.
- **RF-RS-52** `[OK]` **Privacidad** (RF-US-13) lo cuenta: qué datos del empleado se guardan, para qué, quién los ve, que no se borran antes de los 10 años; que
  Google transporta el correo, que lleva un enlace y no el recibo, y que se guarda cuándo lo abrió por primera vez; y que del celular queda solo una llave pública, nunca la huella.
- **RF-RS-53** `[OK]` **Lo único que sale por Reportes o Costos fijos es lo que se anota ahí a mano:** Recibos no escribe
  en Costos fijos ni en Caja. Pagar el sueldo se anota en Costos fijos, categoría «Sueldos», como hoy.

## Módulos

- **RF-RS-54** `[SI]` **Módulo reutilizable de recibos** (`src/modules/payslip/`), que no sabe nada de Ferrebress:
  cálculo, valores, estados, número en letras y PDF.
- **RF-RS-55** `[OK]` **El correo es otro módulo** (`src/modules/mailer/`, RF-CR-02), que no sabe qué es un recibo.
