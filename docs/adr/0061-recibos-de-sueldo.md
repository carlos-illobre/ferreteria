# ADR-0061 — Recibos de sueldo: módulo reutilizable `src/modules/payslip/`, valores con fecha y PDF hecho en el servidor

- **Estado:** Aceptado (diseño)
- **Fecha:** 2026-12-28
- **Requerimientos relacionados:** RF-RS-01 a RF-RS-74, CU-26; RF-CF-05, RF-CF-07, RF-US-29, RF-US-32, RF-AU-03, RF-AU-14;
  RNF-06, RNF-07, RNF-12, RNF-26, RNF-30; ADR-0022, ADR-0023, ADR-0028, ADR-0046, ADR-0047, ADR-0050, ADR-0055, ADR-0062

## Contexto
La aplicación calcula el recibo de cada mes con el convenio de Empleados de Comercio; el contador completa una vez lo que
hace falta, corrige y aprueba; el responsable emite. El recibo sigue un modelo oficial, no cambia una vez emitido y se
guarda al menos 10 años. Los valores cambian por acuerdo o por ley varias veces por año, y en 2026 cambió también el
modelo. Normas, cuentas y fuentes: [analisis/recibos-de-sueldo.md](../analisis/recibos-de-sueldo.md).

## Alternativas consideradas

| Tema | Alternativa | A favor | En contra |
|---|---|---|---|
| Dónde se calcula | **Función pura en `shared/`, que corre en los dos lados** | El borrador cambia al instante; el servidor vuelve a calcular y manda el suyo | Llega al dispositivo de quien ve sueldos |
| | Solo en el servidor | Un lugar | Un viaje por cada toque |
| Las cuentas | **Conceptos como datos, con pocas formas de cuenta** | Un porcentaje o un importe nuevo no pide versión; se prueba cada forma | Una cuenta de otra forma sí la pide |
| | Fórmulas escritas por la persona | Todo se cambia | Un lenguaje para aprender y para romper; hay que protegerlo |
| | Código por mes | Directo | Una versión por acuerdo; mezcla regla y valor |
| Los valores | **Filas con desde qué mes valen** | Un mes viejo se calcula con los suyos; se ve qué valía | Hay que elegir la fila vigente |
| | Un valor por dato, que se pisa | Una fila | Cambia lo pasado |
| Lo emitido | **Una foto completa: datos, renglones y PDF** | No depende de nada que cambie | Repite datos |
| | Referencias a los datos vigentes | Sin repetir | Un cambio altera un recibo firmado |
| El PDF | **`pdfkit` en el servidor** | Igual siempre; el que se guarda es el que se manda; MIT, mantenida, con clave AES-256 | Se ubica por coordenadas; no lee WebP |
| | En el dispositivo | Sin servidor | Cambia con el dispositivo; el servidor no lo puede mandar |
| | Chromium sin pantalla | Se diseña en HTML | Cientos de MB en la VPS compartida |
| Dónde se guarda | **En la base** | Entra en las copias (RF-CF-07 deja afuera los archivos) | La base crece, se estima, hasta 130 KB por recibo |
| | En archivos | Como las fotos | Se pierde al restaurar |
| Que esté aprobado | **Un estado por recibo, con versión** | Lo mismo que los roles (ADR-0047) | — |
| | Una firma del contador | Más prueba | Nadie la pidió |

## Decisión

### 1. El módulo
```
src/modules/payslip/
  README.md            for an agent of another project
  shared/              types, concept kinds, calculate(), netToGross(), totals, amountInWords(), check digits, states
                       commerce*.ts: the agreement (CCT 130/75) as data: categories with their tasks, concepts and
                       proposals, each with source
  server/              tables, operations (one per action), renderPayslip(), logo checks, fonts (TTF)
  migrations/
```
- **No sabe** de Ferrebress, permisos, Actividad, correo ni pantallas. Recibe la transacción, quién actúa y la hora.
- Las pantallas quedan en `src/frontend/features/payslips/`; las rutas, en `src/backend/payslips/`, con `allow(...)` y
  `audit(...)`.
- `pdfkit` es de `server/`, y queda en `TERCEROS.md`. **Nada** de esto entra en la primera carga (RNF-12): la pantalla se
  baja aparte.

### 2. Cuentas
- **Centavos enteros** y porcentajes en centésimos: cada renglón es `redondear(base × parte ÷ total)`, con enteros. Los
  productos no pasan de 2^53 con los topes de RNF-30; un valor que lo pasaría se rechaza.
- **Formas:** importe del mes (en proporción a las horas y los días), importe fijo por empleado, porcentaje de una base,
  porcentaje por año, por unidades y parte de una base (÷ 12). Cada concepto declara grupo, rubro del gráfico y qué conceptos
  forman su base; el porcentaje, además, lo que se le saca antes a la base, su mínimo y su tope.
- **Cada renglón sale con su explicación:** la forma, sus números y la fuente. La pantalla y el PDF la escriben; no la
  arman de nuevo.
- **Lo que no se paga todos los meses** (aguinaldo, vacaciones, liquidación final) es un concepto de importe escrito que existe solo en el mes en
  que puede ir (`commerceOnce.ts`). Ni el sueldo acordado ni el costo de un mes común lo cuentan. El aguinaldo sale aparte en cada base,
  con la mitad de sus límites por los días del semestre (RF-RS-15).
- **Lo que falta es un resultado, no un cero:** `calculate` devuelve los renglones o la lista de lo que falta. Un neto con
  algo pendiente no existe en el tipo.
- **Corregir** reemplaza el importe de un renglón y sigue: lo que depende de él se calcula con lo corregido. Se guardan los
  dos importes y el motivo.
- **De en mano a bruto:** búsqueda por mitades sobre `calculate`, y después los centavos vecinos.

### 3. Lo que completa el contador
- Una tabla de datos (`payslip_setting`): de quién es (convenio, comercio o empleado), qué es, desde y hasta qué mes, el valor, la
  fuente, quién y cuándo. **Solo guarda lo confirmado, y solo se agregan filas:** un cambio no toca lo que leyó un mes anterior.
- **Las propuestas no se guardan:** se calculan con el paquete del convenio y lo que ya se sabe. Confirmar guarda lo que la persona
  vio. Así una propuesta nunca queda vieja.
- **«Lo que falta completar» se calcula** de esa tabla, de las propuestas y de lo que pide cada caso. No se guarda: no puede quedar
  distinta. Con un solo dato sin confirmar, `requireSettled` rechaza aprobar y emitir; también si falta
  un importe del mes, si hay un dato imposible o si el neto es negativo.
- Un mes lee el dato que empieza más cerca de él, no el último escrito. Si ese terminó, falta: no vuelve uno más viejo. Vale también
  para la escala.
- **Lo confirmado para otra cosa se vuelve a preguntar:** el reparto de las contribuciones, si cambia el certificado MiPyME; el
  adicional voluntario, si cambia el sueldo acordado o se corrige con qué se calculó; la antigüedad, si se corrige el ingreso; cuántas
  personas emplea, si alguien entra o se va. El servidor guarda junto a la fila para qué se confirmó (`payslip_setting.basis`) y lo compara al leer.
  La cantidad de personas no se compara en un mes que ya tiene un recibo emitido de alguien: nadie podría contestarla. El importe del voluntario se guarda: ni otra escala ni otro mes lo mueven. Al
  guardarlo, el servidor lo vuelve a calcular, con todo lo que lo mueve ya confirmado, y rechaza otro número.
- **El aguinaldo, las vacaciones y la liquidación final** se guardan con para qué se escribieron: el ingreso, la salida y lo que se cobra en un
  mes común, antes de los descuentos (`writtenFor.ts`). El impuesto a las Ganancias,
  además, con lo que se cobra en ese mes. Si algo de eso cambia, el servidor no toma el importe y lo vuelve a pedir; una
  pantalla abierta de antes no lo puede mandar junto con otro (409).
- **Hasta el último mes emitido no cambia nada** de lo que leyó un recibo: ni un dato, ni la escala, ni el ingreso o el comercio del
  empleado. Para un dato del comercio o del convenio cuentan los recibos de todos.
- **La escala** es del convenio, con todos sus meses, y se confirma entera (`payslip_scale`). Sin escala para el mes, falta (RF-RS-22).
- **La hoja se escribe desde los renglones calculados** (`sheetOf`): nadie vuelve a tipear una base ni un importe.

### 4. Estados
- `draft` → `review` → `approved` → `issued` → `voided`. Cambiar algo desde `review` en adelante, antes de emitir, vuelve a
  `review`; el que prepara lo devuelve a borrador.
- Cada operación compara la versión con la que se abrió: 409 si otra persona lo cambió.
- **Aprobar y emitir vuelven a calcular en el servidor** y rechazan si no da lo mismo que se vio. Para eso el recibo guarda sus
  renglones y su encabezado (comercio, empleado, categoría, horas, fechas, lugar de pago y banco) como se vieron la última vez; si
  algo cambió, lo dice y se calcula de nuevo.
- **Lo que se decide mirando la pantalla** (pasar a revisar, aprobar, emitir, firmar, anular) va con la versión que se veía al tocar, aunque haya otra
  acción en camino. Mientras se guarda un cambio propio, esos botones esperan: el aviso queda para el cambio de otra persona.
- Las fechas de pago y del último depósito se escriben al emitir: no lo devuelven a revisar.
- **Emitir**, en una transacción: controla que no haya otro vigente del mismo empleado, período y tipo; toma el número
  siguiente del comercio; pone la fecha del servidor; hace el PDF; guarda la foto. Si el PDF falla, no se emite.
- Un índice único impide dos vigentes. Ninguna operación actualiza una fila emitida, salvo anular y marcar la firma.
- **Los meses abiertos** empiezan en el siguiente al último emitido. Un anulado no cierra su mes: guarda su foto, y el que lo reemplaza
  puede necesitar otros datos. La base mínima y el tope de un mes que nadie había confirmado se pueden cargar aunque otros ya
  tengan su recibo: ninguno los leyó.
- **Lo que se completa se lee y se escribe para el primer mes sin recibo,** no para el mes en curso: el de diciembre se hace en enero. Antes
  del primero, desde el primer mes del comercio, que con un recibo emitido ya no cambia. «Lo que falta completar» mira a cada
  empleado en su primer mes sin recibo: quien se fue o se cargó tarde no frena a los demás.
- **Un importe escrito a mano está en el recibo o se dice que no puede estar:** nunca desaparece solo. Los que se quedaron
  sin renglón se sacan de a uno; el recibo que reemplaza a un anulado no los trae.
- El anulado guarda también su PDF con «Anulado», hecho de su foto. El que lo reemplaza guarda cuál reemplaza.

### 5. PDF
- Una hoja A4 según el Anexo III del Decreto 407/2026, más el neto en letras y las dos firmas. **Imprimir** saca dos hojas con
  el mismo contenido: «Original, para firmar» y «Copia para el empleado».
- **El aspecto está aprobado por el responsable:** emitido (sus dos copias), borrador, anulado y con muchos renglones, en dos
  hojas. Las dos sumas no remunerativas van con sus nombres oficiales, en seis renglones, y el gráfico, con dos decimales. Está en
  [referencias/recibo-de-sueldo](../ux/referencias/recibo-de-sueldo/recibo-emitido.pdf), con datos inventados. La prueba
  compara con ellos trazo por trazo; un cambio se muestra antes.
- El modelo lleva versión. Un recibo viejo muestra **su** PDF guardado, no uno nuevo.
- **Letra Manrope en TTF** dentro del módulo (OFL). En WOFF2 el texto sale invisible en algunos lectores.
- **Nada se corta:** un texto largo se achica o sigue en otra línea. Con muchos renglones baja un poco su alto; con más, el
  recibo sigue en una segunda hoja con el mismo encabezado, y las dos llevan el lugar para las dos firmas. Si ni así entran, se rechaza.
- **Se revisa antes de dibujar:** los renglones suman los totales, los rubros y el neto dan el costo, el texto en letras es el del
  neto y el neto no es negativo. Si no, no hay PDF.
- **En la pantalla y en la impresora sale ese mismo PDF,** hecho imagen a 300 puntos por pulgada con `pdfjs-dist` (Apache 2.0): el navegador de un
  celular no muestra ni imprime un PDF dentro de una página, y volver a dibujar la hoja podría dar otra que la guardada. Se baja al
  abrir un recibo emitido, no en la primera carga, y no se guarda en el dispositivo con lo demás de la aplicación. Si no puede dibujarla,
  queda «Descargar».
- Con la hora fija, dos corridas dan el mismo archivo: así se compara en las pruebas.
- **Clave del PDF que va por correo:** se cifra al mandarlo, con AES-256 (`pdfVersion: "1.7ext3"`, revisión 5), y se abre con
  el DNI. No se guarda esa versión.
  - **Frena a un lector casual, no a alguien decidido:** ocho números se prueban todos en minutos
    ([medido](../analisis/recibos-de-sueldo.md#9-correo)). Ningún texto de la aplicación promete más.
  - La clave de dueño del archivo es un valor al azar de 32 bytes que no se guarda: una fija abriría todos los recibos.
- Corre en el proceso del servidor: menos de 0,1 s por hoja, medido en la máquina de desarrollo. Se vuelve a medir en la VPS;
  si pasa de 0,5 s, va a un proceso aparte.

### 6. Logo
El dispositivo lo redibuja a un PNG de hasta 600 px y 70 KB, y viaja dentro de un pedido común: así no cambia nada en Caddy. El
servidor mira la firma del archivo, su peso y las medidas declaradas antes de abrirlo. Se guarda en la base.

### 7. Permisos, huella y privacidad
- `payroll.review`, `payroll.manage` y `payroll.issue` (este con `confirm: true`), como en RF-RS-45. La migración **no** se los
  da a ningún rol.
- **Son `isReserved`** (módulo de accesos): los da solo quien tiene todos los exclusivos, aunque otro los tenga (`canDelegate`).
- **Roles no los ofrece mientras la sección no está en el menú** (`shared/roles/comingGroups.ts`); una prueba compara las dos cosas.
- **A dónde llega un recibo** lo decide quien puede emitir: cargar a alguien con correo, o cambiar el CUIL de quien tiene uno, también
  pide `payroll.issue` y confirmar.
- Una copia restaurada en preproducción llega sin las tablas de sueldos (`backup/dropPayroll.ts`), como con las llaves sin internet.
- **Cada paso con su permiso:** `review` escribe los importes del contador, corrige, calcula de nuevo y aprueba; `manage` hace los
  recibos, anota qué pasó en el mes, los pasa a revisar o los vuelve a borrador, los marca firmados y borra lo que nunca se
  emitió; `issue` emite y anula.
- Un PDF se sirve con `no-store` y `payroll.review`.
- **En Actividad**, las columnas de importes, CUIL, correo, nombre, motivo y PDF son `personal`: queda que cambiaron. El
  destino es el número del empleado.
- **El aspecto de las pantallas está aprobado** ([lineamientos](../ux/lineamientos.md#recibos-de-sueldo), con sus imágenes en
  [referencias](../ux/referencias/README.md)).
- **Los importes empiezan ocultos** al entrar a la sección, con el ojo de siempre. La hoja del recibo, que es una imagen, se
  difumina entera.
- En `backup/tableKinds` las tablas son del negocio: van en las copias. «Copias de seguridad» dice la condición de RF-RS-50.

## Justificación
- **Correcto:** una sola función calcula para la pantalla, el servidor y el PDF; lo que falta no puede parecer cero.
- **Mantenible:** un acuerdo nuevo es una carga del contador; una ley que cambia un porcentaje, también.
- **Reutilizable:** otro proyecto toma la carpeta; otro convenio es otro paquete de datos.
- **KISS:** sin lenguaje de fórmulas, sin otro servicio, una librería para hacer el PDF y otra para mostrarlo.

## Lo que se pierde
- Otro modelo oficial o una cuenta de otra forma piden una versión nueva.
- La base crece con los PDF.
- La aplicación no se entera sola de un acuerdo nuevo.
- Un recibo mandado a una dirección equivocada lo puede abrir alguien con conocimientos y ganas.
- Quien roba las copias ve los sueldos (aceptado, RF-RS-50).

## Se revisa si
- El Anexo III cambia o ARCA pide otro formato.
- Hay más de 20 empleados, otro convenio, o sueldos por hora.
- La tabla de recibos pasa de 200 MB.
