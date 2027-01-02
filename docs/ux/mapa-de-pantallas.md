# Mapa de pantallas

> Qué pantallas hay, qué muestran, qué se puede hacer en cada una y en qué estados pueden estar. La
> aplicación aprobada (`src/frontend`) es la referencia visual (Constitución 2.1.2).
> Todas las pantallas existen en celular y laptop (RNF-06); cambia la disposición, no la función.

## Principios de diseño (derivados de la Constitución y los requisitos)
1. **Más fácil que el papel** (art. 7): la acción principal de cada pantalla, a un toque y destacada.
2. **Mínima escritura** (art. 6): escanear, elegir y confirmar antes que tipear.
3. **Sin sorpresas** (RNF-02): diseño estable; lo que se aprende no cambia.
4. **Todo explicado**: precios y montos calculados muestran su cálculo (RF-PR-04, RF-CC-04).
5. **Ahorro de batería**: las animaciones se pueden apagar (RF-CF-01).

## Navegación
| Celular: barra inferior | Laptop: menú lateral |
|---|---|
| **Listas** · **Vender** · **Mercadería** · **Caja** · **Más** | Las mismas secciones, con los ítems de "Listas de precios", "Mercadería" y "Más" desplegados |

- **Listas de precios:** Productos · Planillas · Historial, `[SI]` en ese orden. [OK: se juntan en una sección; en la barra del celular dice «Listas»]
- **Mercadería:** Inventario · Recepción · Pedidos · Facturas. [SI: nombres y contenido de Mercadería y Más; el nombre «Mercadería» de la sección, OK]
- **Más** (por cuánto se usa): Clientes · Costos · RRHH · Reportes · Procesos · Sugerencias ·
  Administración · Configuración.
- **Costos:** los costos fijos, sin pestañas. Lo que se pagó de sueldos se sigue anotando ahí.
- **RRHH:** Recibos · Empleados · Comercio · Escala.
- **Administración:** Anomalías (con cuántas hay abiertas, también en el menú) · Parámetros · Usuarios · Roles · Actividad · Copias de seguridad · Claves de servicios, cada pestaña con
  sus permisos. Se abre en la primera que la persona puede ver; con una sola, sin pestañas. La dirección de Parámetros
  (`/admin`) lleva a Usuarios, a Copias de seguridad o a Actividad a quien solo puede ver esas; `/shop-hours`, al Horario del local abierto en Parámetros.
- Siempre visibles: indicador de **anomalías abiertas** (con cantidad) y, en la laptop, indicador de
  **celular conectado como lector** (RF-US-06).

- **Permisos** (RF-US-22): el menú muestra solo las pantallas que la persona puede abrir (con al menos uno de sus
  permisos, [permisos.md](../requerimientos/permisos.md)) y cada pantalla, solo las acciones que puede hacer. Sin
  roles, la primera pantalla es el aviso «Todavía no tenés permisos…» (RF-US-23).

- **Demo pública** (RF-US-14): en la versión de GitHub Pages, cada pantalla lleva arriba la banda «Demo con datos
  inventados: lo que hagas no se guarda.» (celular: «Demo: no se guarda nada») con «Empezar de nuevo» (vuelve a P-01
  de la demo, sin nada guardado).

## Componentes comunes
| Componente | Dónde se usa | Qué hace |
|---|---|---|
| **Buscador** | Productos, Vender, Inventario, Pedido | Texto + botón de escanear (cámara) a la izquierda y micrófono a la derecha, adentro de la caja (RF-VE-21). En la laptop recibe también lo escaneado desde el celular. Contextos venta/compra (CU-06). Orden de lo que muestra: RF-VE-14. |
| **Tarjeta de producto** | Resultados de búsqueda | Nombre, marca, presentación, proveedor, precio sugerido, stock o "sin contar", discontinuado (RF-VE-01). |
| **Asociar código** | Al escanear un código desconocido | "No conozco este código: buscá el producto" → elegir → queda asociado (RF-VE-10). |
| **Fórmula explicada** | Vender, Detalle de producto, Cliente | Base (y su origen) → % ganancia → IVA, sumado o ya incluido en la lista, con valores (CU-07, RF-PR-15); el recargo y el redondeo van sobre el total de la venta. |
| **Selector de %** | Vender, Productos, Producto | Las 5 opciones (300/200/100/50/25) y «Otro», con el último elegido marcado; en el renglón de Vender en la computadora, el botón «Ganancia 100 %», que las abre (RF-PR-02). |
| **Unidad de venta** | Vender, Producto | «Unidades ▾», chico, debajo de la cantidad; en el celular, en la hoja del renglón. Abre Unidades, Metros, Kilos y Litros, y pregunta cuánto trae (RF-VE-18). |
| **Teclado numérico grande** | Cantidades, montos, precio manual | Respeta el paso de venta de los productos fraccionables (RF-VE-07). |
| **Aviso de anomalía** | Tras una operación que la genera | Mensaje breve no bloqueante ("Quedó registrado en Anomalías"). |

## Pantallas

| ID | Pantalla | Sección | CU |
|---|---|---|---|
| P-01 | Ingreso | — | CU-01 |
| P-02 | Productos | Listas de precios | CU-06 |
| P-03 | Detalle de producto | Listas de precios | CU-06, CU-07, CU-08, CU-11 |
| P-04 | Vender (inicio) | Vender | CU-09, CU-07, CU-14 |
| P-05 | Ventas del día y caja | Ventas del día y caja | CU-10 |
| P-06 | Inventario | Mercadería | CU-11 |
| P-07 | Recepción | Mercadería | CU-13 |
| P-08 | Pedidos | Mercadería | CU-12 |
| P-09 | Pedido | Mercadería | CU-12 |
| P-10 | Clientes | Más | CU-14 |
| P-11 | Cliente | Más | CU-14 |
| P-12 | Planillas | Listas de precios | CU-04 |
| P-12b | Historial de precios | Listas de precios | CU-04 (RF-LP-07) |
| P-13 | Costos fijos | Costos | CU-15 |
| P-13b | Facturas de proveedores | Mercadería | CU-15 |
| P-14 | Reportes | Más | CU-16 |
| P-15 | Anomalías | Administración | CU-03 |
| P-16 | Parámetros, con el Horario del local | Administración | CU-02 |
| P-16c | Usuarios | Administración | CU-01, CU-19 |
| P-17 | Configuración | Más | CU-02 |
| P-18 | Sugerencias | Más | CU-17 |
| P-19 | Privacidad | — (pública, desde P-01) | CU-01 |
| P-20 | Roles | Administración | CU-19 |
| P-21 | Actividad | Administración | CU-21 |
| P-23 | Claves de servicios | Administración | — (RF-CF-16, RF-CF-29) |
| P-24 | Procesos | Más | CU-22 |
| P-25 | Atajos de teclado (solo computadora) | Configuración | CU-24 |
| P-26 | Planilla de un proveedor | Listas de precios | CU-27 |
| P-27 | Recibos de sueldo (historial) y lo que falta completar | RRHH | CU-26 |
| P-28 | Recibo de sueldo | Costos | CU-26, CU-28 |
| P-29 | Empleados, Comercio y Escala | Costos | CU-26 |
| P-30 | Mi recibo de sueldo (la abre el empleado en su celular) | — (pública, desde el correo o el QR) | CU-26 |
| P-31 | Copias de seguridad | Administración | CU-20 |
| P-32 | Una planilla sin terminar: sus preguntas y cómo terminó | Listas de precios | CU-04 |

### P-01 Ingreso
- **Dirección:** `/`, la del sitio. En la compu, con sesión, pasa a Vender (RF-US-07); en el celular se queda.
- **Laptop:** QR de un solo uso con cuenta regresiva y los pasos "apuntá la cámara del celular / poné la huella"; "Continuar con Google" como alternativa. Referencia: [`referencias/login-laptop.webp`](referencias/login-laptop.webp).
- **Celular:** "Continuar con Google"; después, huella. El QR de la laptop se lee con cualquier cámara, o con «Escanear código QR» (ingreso y «Más»): para entrar pide la huella en el momento, sobre qué compu lo pidió; para confirmar un cambio pregunta antes (RF-US-29). Con esa huella entra también el celular, a su primera pantalla. No hace falta sesión en el celular; sin huella, en el camino: entrar con Google, registrarla, «Poner la huella», código vencido.
- **«Salir» con algo sin guardar** (desde cualquier pantalla, RF-GE-05): «Guardando antes de salir», si tarda; «Falta guardar algo antes de salir», con cada cosa (no se guardó · no se sabe · esperando), «Reintentar» y «Descartar»; «Quedarme» y «Salir igual».
- **Estados:** QR vencido (se renueva solo) · correo no autorizado · sin conexión (en la compu, con cómo entrar con los datos del celular, RF-SC-32) · ventas de ayer sin mandar (RF-SC-34) · primera vez (ofrecer registrar huella).
- **Privacidad:** enlace discreto a P-19 (compu: pie de la tarjeta; celular: final de «Conocer más»).
- **Probar la demo:** enlace discreto junto a «Privacidad» a la demo pública, solo si su dirección está fijada; no
  aparece dentro de la demo (RF-US-14).
- **En la demo pública:** «Continuar con Google» (o la huella en el celular) entra de un toque a Vender, sin
  pedir cuenta (RF-US-14).

### P-19 Privacidad
- **Muestra:** sin sesión y sin marco: qué datos se guardan, con quién se comparten, dónde y por cuánto tiempo,
  cookies, a quién pedir ver o borrar los datos (el correo del servidor o «consultá en persona en el local») y la
  fecha del último cambio (RF-US-13).
- **Acciones:** «Volver al ingreso» · sol y luna.

### P-02 Productos
- **Muestra:** buscador con foco listo, que busca y ordena como el de Vender (RF-VE-14); resultados con la foto de cada producto y el **precio de lista
  del proveedor** (RF-LP-17); al elegir uno, su ficha con el precio de venta y la fórmula (en la
  computadora, al lado; sin uno elegido, la lista ocupa todo el ancho).
- **Acciones:** **Agregar a la venta** (abre P-04 con el producto) · ver detalle (P-03) · escanear.
- **Estados:** sin listas importadas (invita a ir a P-12) · sin resultados · código desconocido (asociar).

### P-03 Detalle de producto
- **Muestra:** datos de la lista (todo lo que la identifica, fotos si hay), precio sugerido con
  fórmula explicada, precio sugerido del proveedor, último precio manual, stock y estado
  (inventariado o no), ubicación, stock mínimo, historial de precios, códigos de barras asociados.
- **Acciones:** agregar a la venta · contar · dar de baja (motivo) · agregar a pedido · editar ubicación y stock mínimo.
- **Estados:** discontinuado · no vendible · provisorio (pendiente de vincular a una lista).

### P-04 Vender (inicio)
- **Muestra:** buscador; renglones (producto, cantidad, precio sugerido con fórmula desplegable,
  selector de %); total (redondeado al final).
- **Acciones:** agregar/quitar renglón · cambiar cantidad · elegir % · precio manual · aplicar descuento
  sugerido del proveedor (un toque) · **Cobrar**.
- **Cobrar (paso final, en la misma pantalla)** [SI]**:** Factura B (consumidor final, por defecto) o A (empresa con CUIT; se marca sola si el cliente es responsable inscripto) · cliente opcional (por defecto «Sin cliente»), sin opción "sin factura" · un medio de pago, de una lista que muestra cuánto se cobra con cada uno (ya con su recargo)
  (con su recargo) · si es cuenta corriente, elegir cliente · confirmar.
- **Estados:** venta vacía · producto sin stock o sin contar (se vende igual) · precio manual fuera
  del umbral (aviso de anomalía) · venta confirmada · en la compu, sin internet: se vende con lo guardado en el
  dispositivo, con la lista de ventas que esperan (CU-25).

### P-05 Ventas del día y caja [OK: ventas y caja en una sola pantalla]
- **Muestra:** ventas del día (hora, total, medio, comprobante, marca de diferida/anulada; quién vendió, si fue más de uno, RF-VE-20); totales por medio de pago.
- **Acciones:** ver las de un vendedor · anular · devolver productos (motivo) · **cargar venta diferida** (fecha real sin hora, cantidad y precio del papel) · **cerrar caja** (lo esperado por medio vs. lo contado).
- **Estados:** sin ventas · caja que se abrió sola (se corrige su cambio) · caja cerrada · cerrada sola, sin contar («Contar y cerrar la caja») · diferencia en el cierre (aviso de anomalía).

### P-06 Inventario
- **Muestra:** buscador/escáner con foco listo; producto encontrado con su stock actual; avance del
  inventario (% de lo vendido en los últimos N días ya inventariado, productos inventariados, valor).
- **Acciones:** ingresar cantidad contada · corregir la recién guardada · siguiente producto (flujo continuo) · dar de baja.
- **Estados:** primer conteo (pasa a inventariado) · guardado (el producto sigue a la vista) · diferencia en producto ya inventariado (aviso de anomalía).

### P-07 Recepción
- **Paso 1:** sacar foto del remito o factura (cámara).
- **Paso 2:** verificación: proveedor, número, fecha y renglones leídos, vinculados a productos y al
  pedido abierto; cualquier cantidad se corrige antes de confirmar.
- **Paso 3:** confirmar → suma stock; el pedido cambia de estado.
- **Estados:** leyendo, renglón por renglón · cortado (no se confirma sin contestarlo) · renglón sin producto en listas (se crea provisorio) ·
  diferencias con el pedido · precio facturado distinto (avisos de anomalía) · sin pedido.

### P-08 Pedidos
- **Muestra:** pedidos agrupados por estado (borrador, enviado, recibido parcial, recibido,
  cancelado), con proveedor y fecha esperada; atrasados destacados.
- **Acciones:** abrir (P-09) · nuevo pedido (se elige el proveedor y se abre P-09; si tiene borrador, ese) ·
  armar con los sugeridos de un proveedor · cancelar.

### P-09 Pedido
- **Muestra:** proveedor; renglones (producto, cantidad, precio de lista, descuentos); descuentos del pedido, precargados y
  con la cuenta paso a paso; fecha esperada; sugeridos por stock mínimo; buscador en contexto compra (con ofertas).
- **Acciones:** agregar/quitar · cambiar, sumar o sacar descuentos del pedido o de un renglón · fijar fecha · marcar enviado ·
  corregir los descuentos de uno enviado.

### P-10 Clientes
- **Muestra:** buscador por nombre; lista con deuda actual de cada cliente; bloqueados marcados.
- **Acciones:** nuevo cliente (nombre + descripción + factura B/A y CUIT si es A + «puede llevar a cuenta») · abrir (P-11).

### P-11 Cliente
- **Muestra:** deuda a precio actual con su cálculo explícito; compras pendientes (fecha, productos, cantidades); pagos.
- **Acciones:** **cobrar** (total o parcial) · bloquear/desbloquear · editar.

### P-12 Planillas
- **Muestra:** listas vigentes por proveedor (fecha, cantidad de productos, si incluyen IVA, cuántas celdas coinciden); «Sin terminar», con cada planilla que todavía no
  se importó, qué espera, quién puede seguir y su botón (RF-LP-21); mientras se procesa una, «Recibida, la estamos procesando», con lo que sigue (RF-LP-02).
- **Acciones:** **importar archivo** · ver una planilla tocando su nombre (P-26) · descargarla · ver resumen de la última importación (nuevos, cambios de precio,
  discontinuados, filas no leídas) · «Contestar» lo que pregunta una planilla sin terminar (P-32), cargar la clave que le falta o quitarla (RF-LP-21) · corregir el IVA de una lista, en una ventana (RF-LP-06).
- **Estados:** importando · importada · pendiente (sin lector) · procesando · falta una respuesta · se importa enseguida · falta la clave de la IA · no se pudo leer · más vieja que la vigente (ventana: «Dejar la de ahora» o «Importar la vieja») · ya importada (ventana) · rechazada (dos la leen) · solo para ver (con
  «Ver las planillas» y nada más: las listas, que se abren).

### P-26 Planilla de un proveedor
- **Muestra:** la última planilla del proveedor como él la mandó, con sus hojas, columnas y filas; que son los precios del
  proveedor y no los de venta; la fecha y el nombre del archivo.
- **Acciones:** buscar y pasar de una coincidencia a otra · ver solo esas filas · cambiar de hoja · tocar una fila: nuestro
  producto con precio de venta y stock, y la fila completa · agregarlo a la venta · abrir su ficha · descargar ·
  «Rehacer la receta», que pregunta antes (RF-LP-02).
- **Se llega:** tocando el nombre de la planilla, en Planillas; o con «Ver en la planilla», desde la ficha de un producto, ya en su fila (RF-LP-23). Vuelve con «‹ Planillas».
- **Estados:** con encabezado conocido · sin lector (letras A, B, C) · ninguna fila coincide, acá o en otra hoja · la fila no
  es un producto · no se pudo abrir · ya no está.

### P-32 Una planilla sin terminar
- **Muestra:** una pregunta por vez (RF-LP-21): qué se pregunta, el producto, las opciones con los valores de su fila, para cuántas filas vale, quién dijo «No sé» y el pedazo de
  la planilla con la fila y las columnas en duda marcadas. Los precios se ven aunque el ojo esté cerrado. Después de la última respuesta espera unos segundos, con la cuenta a la vista y que todavía no cambió ningún precio, y se importa sola, sin otra confirmación. Muestra
  cómo terminó: cuántos productos, nuevos, subieron, bajaron, siguen igual y ya no están; las filas sin leer, por qué y dónde; «Coinciden N celdas de datos»; y los que
  siguen con su precio de antes.
- **Acciones:** contestar con un toque · «Deshacer» la última respuesta, solo quien la dio y hasta que se importa: en la pregunta siguiente y durante la espera · «Ninguno de estos», con una línea · tocar la celda correcta de la fila y confirmarla · «No sé» · «Ver otro producto» · ver la
  planilla · quitarla · «Probar otra vez» · «Importar con el lector de antes» · cargar la clave · ver los precios que cambiaron.
- **Se llega:** sola, al subir una planilla que pregunta algo; con «Contestar», en Planillas; o desde el aviso que aparece en cualquier pantalla. «Listas de precios» lleva en
  el menú cuántas esperan una respuesta.
- **Estados:** procesando · pregunta · la misma pregunta otra vez, con otro producto · por importarse · sin la clave de la IA · no se pudo leer · importada · ya no está.

### P-12b Historial de precios `[OK: a confirmar si entra en el MVP]`
- **Muestra:** las importaciones de cada proveedor (fecha, archivo, cuánto subieron en promedio). De la
  elegida: cuántos productos subieron, bajaron, son nuevos y ya no están, y cada producto con el precio
  anterior, el nuevo y el cambio. Se compara con la importación anterior del mismo proveedor (RF-LP-07).
- **Acciones:** filtrar por proveedor · elegir una importación · ver subieron / bajaron / nuevos / ya no
  están · buscar un producto · abrir su ficha.
- **Se llega:** desde la pestaña «Historial» de Listas de precios, o tocando una importación anterior en Planillas.
- **Estados:** con importaciones · primera lista del proveedor (nada para comparar) · ninguna importación.

### P-13 Costos fijos
- **Muestra:** costos fijos e impuestos pagados del mes, filtrables por categoría; total por categoría;
  los que se repiten, para confirmar.
- **Acciones:** anotar un costo fijo (categoría, qué fue, día del pago, monto, si se repite) · confirmar uno que
  se repite (un toque).
- **Estados:** con costos del mes · mes recién empezado (solo los que se repiten, para confirmar).

### P-27 Recibos de sueldo
- **Muestra:** los recibos de todos los meses, con período, número, envío, lo que se cobra en mano y su estado; arriba, cuántos
  datos faltan completar.
- **Acciones:** hacer los del mes · buscar por empleado o mes · filtrar por estado · abrir uno · abrir lo que falta: confirmar lo
  propuesto, cambiarlo o completarlo.
- **Estados:** importes ocultos (así se abre) · sin recibos · con datos por completar · sin permiso para prepararlos (el
  contador).

### P-28 Recibo de sueldo
- **Muestra:** cada concepto con su cuenta, los totales y el costo; emitido, su hoja y sus envíos.
- **Acciones:** anotar qué pasó en el mes · pasar a revisar · corregir con motivo · aprobar · emitir · mandar por correo ·
  imprimir · descargar · marcar firmado · anular con motivo · vincular el celular del empleado, si falta.
- **Estados:** borrador · para revisar · aprobado · emitido, falta la firma · firmado · anulado · no se puede aprobar (falta
  algo).

### P-29 Empleados, Comercio y Escala
- **Muestra:** cada empleado con su categoría, lo que cobra y lo que cuesta; el comercio como sale en el recibo; la escala, con
  su acuerdo y hasta qué mes llega; en los dos primeros, lo que completa el contador.
- **Acciones:** agregar y cambiar empleados y comercios · poner el logo · elegir la categoría por la tarea · cargar una escala
  nueva y confirmarla · vincular el celular de un empleado, con un QR, y desvincularlo.
- **Estados:** propuesto, sin confirmar · confirmado · la escala no llega al mes · celular sin vincular · código a la vista · leído · vinculado.

### P-30 Mi recibo de sueldo
- **Muestra:** fuera de la aplicación, sin menú ni cuenta. Desde el QR: a nombre de quién queda el celular y para qué sirve. Desde el correo: nada de nadie hasta poner la huella; después, la hoja y
  hasta qué día sirve el enlace.
- **Acciones:** vincular este celular · ver mi recibo · descargar · imprimir · ver la hoja en pantalla completa.
- **Estados:** por vincular · vinculado · código que ya no sirve · cerrado · abierto · no se pudo abrir, con qué hacer.

### P-13b Facturas de proveedores (Mercadería › Facturas)
- **Muestra:** a pagar, vencido y pagado este mes; facturas para pagar, vencidas y pagadas; lo que se debe a
  cada proveedor.
- **Acciones:** sacarle una foto a una factura, revisar lo leído y guardarla para pagar (con vencimiento) o ya
  pagada (con el día del pago) · marcar pagada.
- **Estados:** con facturas · nada para pagar · varias vencidas.

### P-14 Reportes
- **Muestra:** selector de período (día/semana/mes/año); gráfico de ventas; indicadores de RF-RE-02; costos fijos y resultado.
- **Acciones:** cambiar período · tocar un indicador para ver el detalle.
- **Anomalías abiertas** (en «El negocio»): el recuadro está solo si la persona ve algún tipo de anomalía (RF-RE-02).

### P-15 Anomalías
- **Muestra:** lista (abiertas primero) con tipo, descripción, fecha, usuario; filtros por tipo y fecha.
- **Acciones:** abrir la operación de origen · marcar revisada con comentario.
- **En páginas:** la lista llega de a 50, las abiertas primero; al final, «Ver más antiguas» trae las siguientes. Los
  chips, «Todas», «N en la lista» y los filtros cuentan todas, no solo las cargadas. Un nombre o un detalle de otro
  se muestra tal cual es (sin marcas que inviertan el texto) y, si es muy largo, se corta dentro de la fila y de la
  tarjeta.
- **Por permiso** (RF-AN-04 a RF-AN-07): cada persona ve solo los tipos que sus permisos dejan ver, con un chip por
  tipo («Seguridad», «Copias», «Errores» se suman a los del negocio); el SuperAdministrador, solo los suyos
  (seguridad y copias), y «Todo en orden» si no hay ninguno. Los chips entran en una fila: con más de cinco tipos,
  los primeros cuatro, en su orden de siempre, tienen el suyo (lo que cuentan no los mueve) y el resto va en «Más» (con cuántas hay; abre la lista, en el celular
  una hoja), y el elegido siempre tiene su chip; debajo, cuántas hay en la lista y la fecha. Lo que se repite muestra «12 veces · la última, hoy 10:05» (en el renglón, «12 veces ·
  hoy 10:05») y su origen dice la primera vez y la última. Los errores y los de seguridad dicen qué pasó en palabras,
  sus datos y «Detalle para quien arregla la aplicación», cerrado. Un tipo que revisa un permiso exclusivo avisa «Te
  vamos a pedir que confirmes que sos vos.» y, al marcarla revisada, pide confirmar (RF-US-29). Quien ve un tipo y no
  lo revisa no tiene comentario ni «Marcar revisada»: «Podés verla. Marcarla revisada lo hace quien tiene «Resolver
  anomalías del negocio».».

### P-16 Parámetros
- **Muestra:** en una sola tarjeta, un buscador y una sección plegable por módulo (Precios, Ventas, Stock, Compras, Avisos, Costos fijos,
  Horario del local, Procesos y Datos públicos) que plegada resume sus valores de hoy y abierta tiene cada uno, con su inicial cuando es
  otro (las dos últimas con «Parámetros del sistema»; las demás, con «Parámetros del negocio»).
- **Acciones:** buscar un parámetro (también ofrece lo que está en otra pestaña de Administración, a quien puede abrirla); cambiar parámetros y guardarlos o descartarlos todos juntos, desde una barra siempre a la vista. Con algo
  inválido, «Guardar cambios» no guarda: dice qué valor es y en qué sección, la abre y lleva a él (RF-GE-14). `/admin?section=exp` llega con Costos fijos abierta. Irse con cambios
  sin guardar pregunta antes (RF-GE-13). Si una parte no se pudo guardar, el aviso dice cuál («Quedó sin guardar: los
  datos públicos. Lo demás se guardó.»).
- **Horario del local** (RF-CF-04): plegado dice «Lunes a viernes de 9 a 17»; abierto, cada día, si abre y de qué hora a qué hora. Se abre o
  se cierra un día, se corre una hora de a media hora y se vuelve al inicial. Un día que cierra antes de abrir no se guarda y lo dice. Se
  guardan solo los días que cambiaron. Se encuentra por «horario», «abre», «cierra», «feriado» o un día.
- **Fotos para la prueba de IA** (RF-GE-10, solo con «Parámetros del sistema», cuando están guardadas): su aviso («Ya
  están las fotos para la prueba de IA…») y una tarjeta arriba de los parámetros con cuántas hay de cada clase y «Revisar las fotos», que abre el panel con las 20, por
  clase, cada una con su foto y lo que se cargó, y «Borrar las fotos de ejemplo», que pregunta antes.
- **Procesos** (CU-22, RF-PN-07): «Versiones anteriores que se guardan», de cada diagrama, entre 0 y 50. El tamaño, los
  elementos y el lugar de los diagramas son números de seguridad: no se cambian acá.
- **Datos públicos** (RF-CF-16, ADR-0049 §4): el correo de Privacidad; sin cargar, dice qué pasa; un valor inválido dice
  cómo se escribe. Remite a «Claves de servicios», donde van las claves y el proyecto de GitHub de los pedidos.

### P-16c Usuarios
- **Muestra:** quién puede entrar, cada correo con la última vez que entró y sus roles; arriba, el aviso de los roles que
  dio el arranque (RF-US-21).
- **Acciones:** agregar o quitar correos autorizados (el de alguien con un rol
  fijo, solo con «Quitar cuentas con rol fijo») · dar o quitar roles a una persona, también a uno mismo, cada uno
  con su permiso (los fijos, con los exclusivos); en el renglón propio, SuperAdministrador no se desmarca (RF-US-20).
- **«Qué puede hacer»** (RF-US-38, solo con «Ver qué puede hacer cada persona»): tocar a una persona la abre al lado de la lista; en el
  celular, en su página. Muestra quién es, sus roles (cada uno abre el suyo en Roles), «Cambiar sus roles», y sus permisos en «Puede» (con el
  rol que se lo da) y «No puede», por pantalla, con cuántos hay, un filtro y un buscador.
- **Estados de «Qué puede hacer»:** uno mismo («Qué podés hacer») · sin roles · nada encontrado · ya no puede entrar.

### P-20 Roles
- **Muestra:** los roles, con su descripción y cuántas personas tiene cada uno; primero los dos protegidos: SuperAdministrador,
  sin acciones, y Administrador, que se cambia solo con «Cambiar el rol Administrador». Al abrir un rol, su nombre, «Quiénes lo tienen» (dirección y última vez que entró) y los permisos agrupados por pantalla, cada uno con su
  explicación ([permisos.md](../requerimientos/permisos.md)).
- **Acciones:** nuevo rol · cambiar el nombre o la descripción · marcar o desmarcar permisos (al marcar uno se marcan los que
  necesita; esos quedan fijos con «Lo necesita «…»») · borrar (dice quién lo pierde y qué deja de poder hacer, RF-US-25) ·
  dárselo a alguien o quitárselo, con pregunta antes de quitar (RF-US-36).
- **Estados:** solo los roles fijos (invita a crear el primer rol) · nombre repetido o vacío · rol fijo (sin
  acciones, o solo los permisos del Administrador) · rol sin permisos · rol que nadie tiene · cambios sin guardar (no se da ni se quita) · máximo
  de roles alcanzado (RF-US-26) · alguien cambió el rol mientras se editaba (RF-US-27).

### P-21 Actividad
- **Muestra:** lo que se hizo, lo más nuevo primero y agrupado por día, cada entrada con el ícono de su tipo, su
  frase, quién y la hora; en rojo lo que borra, anula o quita, y en amarillo, con «No se hizo», lo que se intentó y
  no se hizo. En la compu, la entrada abierta al costado; en el celular, en su página «Qué se hizo». La entrada
  dice: Quién (nombre y correo), Qué (cada campo antes → después, con montos y cantidades como en el resto; «Se
  cambió; no se muestra» para un secreto o un dato personal de un cliente; «Lo que cambió el sistema» con su
  resumen), A quién o a qué (con «(hoy: …)» si cambió de nombre y «Cliente borrado»), Cuándo (con «Según el
  dispositivo» si se hizo sin conexión), Dónde (dispositivo, pantalla, sesión e IP) y Por qué (el permiso y el rol
  que lo daba, y quién confirmó) (RF-AU-19). Las más viejas, con «Ver más antiguas». Solo con «Actividad».
- **Acciones:** filtrar por resultado (Todo · Hecho · No se hizo), fechas (Hoy, Desde ayer, Últimos 7 o 30 días o
  «Entre dos fechas»), «Hecho por», «Hecho a», grupo y tipo, cada lista con su búsqueda (en el celular, en la hoja
  «Filtros», con cuántos hay puestos) · «Quitar los filtros» · «Revisar el registro», que responde «El registro
  está completo: se revisaron 12.345 entradas desde el 3 de enero.» o «Alguien cambió el registro por fuera de la
  aplicación: la entrada del 5 de marzo a las 10:02 no coincide.», con compararla con una copia de seguridad.
- **Estados:** todavía sin actividad · «No hay actividad con esos filtros.» · revisando el registro · registro
  completo · registro cambiado por fuera · campo que no se muestra · destino que cambió de nombre o se borró ·
  resumen de lo que cambió el sistema · hora según el dispositivo · acción que no se hizo y por qué.
- **«Cuánto se guarda»** (botón de la cabecera): los años que se guarda la actividad y cada cuántos días se revisa el registro, cada uno con
  «Entre … y …» y su valor inicial. Bajar los años dice antes «Se borrará la actividad de más de 3 años a partir del…» y que
  hasta ese día se puede volver atrás; guardar pide confirmar que es uno (RF-US-29). Mientras no rige, la ventana
  dice «Rige desde el…» y el aviso de arriba de la lista lo cuenta a todos los que ven la actividad (RF-AU-15, RF-AU-16).

### P-31 Copias de seguridad
- **Muestra** (CU-20, con «Ver las copias»), de lo primero que importa a lo último:
  - lo que pide algo ahora: qué pasó al volver de Google, «Hay cambios sin copiar…»;
  - el estado: la última y la próxima copia, la última y la próxima prueba de restauración;
  - dónde se guardan: cada Google Drive con «Anda bien» o su problema, la última copia que le llegó, cuánto ocupan, cuánto queda libre y desde
    cuándo (nunca el correo), y «Mové la carpeta…» hasta su primera copia buena. Sin ninguno conectado, esta tarjeta va primera;
  - las copias guardadas de cada tipo y lo que ocupan, la próxima anual que se borra y la copia para resguardar;
  - «Qué se copia y cuánto ocupa» (con «Ajustes de las copias», RF-CF-32): a la izquierda lo que se elige, también si la base va «Completa» o «Incremental» (RF-CF-34), a la derecha lo que ocuparía, en vivo; abajo, «Más ajustes» plegados y la barra que guarda;
  - «Recuperar una copia» (RF-CF-33, solo el SuperAdministrador): elegir, preparar, qué se pierde y la palabra para seguir;
  - al costado (en el celular, los avisos arriba y lo demás abajo), los avisos de las copias y las últimas operaciones.
- **Acciones,** cada una con su permiso (RF-CF-30): «Hacer una copia ahora» · cambiar los ajustes de ADR-0048 §8, cada uno con «Entre … y …» y su valor inicial, y guardarlos juntos · «Volver a los valores recomendados» (RF-CF-34), que antes muestra qué cambiaría · «Conectar Google Drive» y
  «Conectar otro» (hasta tres, RF-CF-31) · «Desconectar» cada uno, que pregunta antes.
- **Estados:** sin configurar · sin copias (preproducción) · sin conectar · haciendo la copia · la última falló, con el motivo · un Drive con un problema, o que Google cortó · volver de Google.

### P-23 Claves de servicios
- **Muestra:** las claves de los servicios que usa la aplicación (ADR-0049 §3): «Pedidos de lectores» (la clave de
  GitHub, con el proyecto de GitHub de los pedidos donde se usa, tal cual, y «Cambiar»); y, en su tarjeta «La lectura de fotos», el
  modelo elegido con «Cambiar el modelo» y la clave de su proveedor («Termina en `ab12` · cargada el `<fecha>`»); sin modelo, solo «Elegir el
  modelo». De la clave de otro proveedor que quedó cargada, un renglón con «Borrar». Cada una con su estado:
  «Cargada el `<fecha>`», «Está en la configuración del servidor» o «Sin cargar» con lo que deja de andar, y el día en
  que vence («Vence el `<fecha>`», «Vencida el `<fecha>`»). Nunca el valor entero. Los avisos de cada cambio (lugar
  `secrets`) van a la derecha, en «Cambios de los últimos 7 días» (`noticeDays`); sin avisos no hay columna derecha. En
  el celular van arriba. Cómo se cuidan las claves lo dice la ayuda «?» de «Las claves» (en el celular, una tarjeta abajo).
  Con un modelo elegido, debajo va «Cómo anda la lectura» (RF-CF-29): fallas de los últimos 7 y 30 días, por qué, a qué
  hora, fotos sin leer y lecturas corregidas; con pocos intentos, lo dice. Solo con `secrets.manage`.
- **Acciones:** cargar · reemplazar (también la que está en el servidor) · borrar (pregunta antes) · cómo renovarla
  (los pasos en GitHub, desde su anomalía o la fila, RF-CF-27; al cargar la primera, «Cómo conseguirla en GitHub»). Cargar y
  reemplazar piden la clave en un campo oculto y la prueban antes de guardarla («Probar y guardar»); todo pide
  confirmar que sos vos (RF-US-29). Cargar o cambiar el proyecto de los pedidos (`dueño/nombre`, a la vista): si hay
  una clave, la prueba ahí antes de guardarlo; todos se enteran (ADR-0049 §4). Elegir o cambiar el modelo de IA:
  dice cuánto cuesta como mucho cada foto y, si es de Google, la advertencia de la cuenta gratis; si
  hay una clave y el modelo es otro, lo prueba antes. Al cargar la clave de Google, «Cómo conseguirla en…» su proveedor. Sin Deshacer.
- **Estados:** clave rechazada por el servicio (no se guarda y dice por qué) · no se pudo guardar (sin conexión o
  falla del servidor: lo dice la ventana, que queda con la clave, y «Probar y guardar» la manda otra vez; nunca un
  aviso con «Reintentar») · sin el proyecto de los pedidos (pide cargarlo antes, con «Cargar el proyecto») · proyecto
  rechazado por la prueba de la clave · sin modelo elegido («Elegir el modelo», sin claves) · clave de Google recién creada que todavía no anda (dice que espere un minuto) ·
  sin claves cargadas.
- **Al cerrar la ventana de carga** (Cancelar, ✕, Esc, al irse o esconderse la página) la clave
  escrita se va con ella (ADR-0049 §3).

### P-24 Procesos
- **Muestra:** la lista de los diagramas BPMN de los procesos del negocio, el último cambiado primero, cada uno con
  nombre, descripción y «Cambiado por `<persona>`, `<cuándo>`». En la compu la lista va a la izquierda y el primero
  queda abierto al lado: nombre, descripción, quién lo cambió, sus botones y el dibujo entero sobre una hoja punteada,
  ajustado al lugar, para mover y acercar (con «Alejar», «Acercar» y «Ver el dibujo entero» abajo a la derecha). En el
  celular la lista, con «Nuevo diagrama» abajo; tocar uno abre su página con lo mismo y «Editar» abajo
  ([procesos.md](../requerimientos/procesos.md), CU-22).
- **Editor (con «Cambiar procesos»):** en la compu ocupa la pantalla, con el nombre del diagrama como título y al lado
  «Traer de un archivo», «Bajar» y el «?»; arriba del dibujo «Deshacer», «Rehacer», si está guardado o «Sin
  guardar», «Listo» y «Guardar»; a la izquierda «Agregar», con cada elemento dibujado con su forma del estándar, su
  nombre y para qué sirve (Tarea, Compuerta exclusiva, Compuerta paralela, Evento de inicio, Evento de fin, Anotación
  de texto y, aparte, «Agregar carril»): se elige uno y se toca dónde va, con un aviso arriba de lo que se está
  agregando. Junto al elemento elegido, sus botones: agregar el siguiente ya conectado (tarea, compuerta o fin),
  conectar con otro, cambiar el tipo, escribir el nombre y borrar. En el celular el editor tapa toda la pantalla:
  arriba «Listo», el nombre con si está guardado, «Deshacer» y «Guardar»; abajo «Agregar» (abre una hoja con los
  mismos elementos y se cierra al elegir), «Rehacer», «Ver todo» y «Archivo» (traer de un archivo y bajar).
- **Acciones:** nuevo diagrama (nombre de hasta 80 letras y descripción opcional; se abre en el editor con su evento de
  inicio) · editar · cambiar nombre (el dibujo no cambia) · «Versiones»: las anteriores, la más nueva primero, con
  cuándo y quién; en la compu la elegida se ve al lado, en el celular se abre en lugar de la lista; «Volver a esta
  versión» la guarda como una nueva · bajar como archivo BPMN, imagen PNG o imagen SVG · traer de un archivo (.bpmn o
  .xml; reemplaza el dibujo y se puede deshacer) · borrar, con Deshacer.
- **Estados:** sin diagramas (invitación «Todavía no hay diagramas» con «Nuevo diagrama») · nombre repetido (lo dice
  el formulario, que sigue abierto) · salir sin guardar («¿Salir sin guardar los cambios?», con «Seguir editando» y
  «Salir sin guardar») · otra persona guardó el diagrama (aviso sobre el dibujo; al guardar, «Otra persona guardó
  este diagrama mientras lo cambiabas.» con «Guardar el mío como copia» y «Ver cómo quedó»; nada se mezcla) · otra
  persona lo borró (aviso sobre el dibujo, que queda apagado; quien edita puede guardar lo suyo como copia) · archivo
  rechazado (por qué, con los elementos que no dibuja y cuántos, «Elegir otro archivo» y «Cerrar»; el dibujo queda
  como estaba) · tareas de otro tipo convertidas (lo dice el aviso) · límite (dibujo o archivo demasiado grande) o
  lugar lleno («Se llenó el lugar de los diagramas. Borrá diagramas que no uses.») · sin versiones anteriores · no se
  pudo guardar (el dibujo queda en pantalla, con «Reintentar»).

### P-17 Configuración
- **Muestra:** preferencias del usuario (MVP: animaciones activadas); para quien vende, «Al vender», con «Confirmar
  antes de cobrar» (RF-VE-15); en la computadora, la tarjeta «Teclado», que abre
  «Atajos de teclado» (P-25).
- **Acciones:** activar/desactivar.

### P-25 Atajos de teclado
Solo en la computadora (RF-TE-01). Se abre desde la tarjeta «Teclado» de Configuración y vuelve con «‹ Configuración».
- **Muestra:** a la izquierda, un buscador por acción o por tecla y la lista de pantallas, con «Toda la aplicación»
  primero y cuántas teclas cambió la persona en cada una («2 tuyas»); a la derecha, las acciones de la elegida con su
  tecla o «Sin tecla».
- **Acciones:** cambiar una tecla o ponerle una (se aprieta y queda) · «Cambiarlas de lugar» si ya es de otra · «Volver a
  como viene» en una o «Volver todo a como viene», con «Deshacer».
- **Estados:** esperando la tecla · la tecla ya es de otra acción · la usa el navegador · es para moverse · le falta Alt ·
  sin resultados · no se pudo guardar («Reintentar»).

### P-18 Sugerencias
- **Muestra:** lista de reportes (pendientes primero) con tipo (error o mejora), mensaje, quién, cuándo,
  pantalla de origen y capturas; filtros por tipo y estado. En la lista, cuántos comentarios tiene y «Nuevo» si hay algo de otra persona sin
  ver (RF-EM-08). En el reporte, quién lo editó y los comentarios. Sin el permiso «Sugerencias», solo los propios y sin cambiar el estado
  (RF-EM-07).
- **Acciones:** nuevo reporte (con el botón redondo de la cabecera, como en las demás) · ver un reporte con sus capturas en grande · marcar Pendiente, Hecho o Descartado ·
  editar el reporte y ver el original · comentar · corregir y borrar un comentario propio.
- **En todas las pantallas:** un botón chico de reportar abre el formulario con la captura de esa pantalla ya
  adjunta; al mandar, se vuelve a la pantalla igual que estaba.
- **Captura en grande, desde el reporte:** al tocarla se abre sobre toda la ventana como una foto impresa, con «Marcar», «Flecha», «Texto», «Deshacer», «Borrar todo»,
  «Cancelar» y «Listo» (en el celular, en dos renglones y con «Deshacer» y «Borrar todo» solo con su ícono); RF-EM-04.
- **Estados:** sin reportes · reporte sin capturas · mensaje vacío (no deja mandar) · captura sin marcas, marcada o con un texto a medio
  escribir · irse con marcas sin guardar (pregunta) · sin comentarios · comentario o edición que no se pudo guardar («Reintentar») · otra persona
  editó el reporte mientras tanto.

## Cobertura
Cada CU tiene al menos una pantalla: CU-01 (P-01, P-16c, P-19) · CU-02 (P-16, P-16b, P-17) · CU-03 (P-15) ·
CU-04 (P-12, P-32) · CU-05 (sin pantalla: código) · CU-06 (P-02, P-03) · CU-07 (P-03, P-04) · CU-08 (P-03) ·
CU-09 (P-04) · CU-10 (P-05) · CU-11 (P-06, P-03) · CU-12 (P-08, P-09) · CU-13 (P-07) · CU-14 (P-10,
P-11, P-04) · CU-15 (P-13, P-13b) · CU-16 (P-14) · CU-17 (P-18) · CU-19 (P-20, P-16c) · CU-20 (P-31) · CU-21 (P-21) · CU-22 (P-24, P-16) · CU-24 (P-25, y todas en la computadora) · CU-25 (P-04, P-01, P-15, P-17) · CU-26 (P-27, P-28, P-29, P-20) · CU-27 (P-26, P-12) · CU-28 (P-23, P-28).

## Trazabilidad (requisito → pantalla y acción) [OK]
Dónde se ve cada requisito en la aplicación. «Sin pantalla» quiere decir que se cumple en el sistema, no en una pantalla.

| Requisito | Pantalla | Dónde o cómo |
|---|---|---|
| RF-US-01 | P-01 | «Continuar con Google»; caso «Cuenta no autorizada» |
| RF-US-02 | P-01 | Celular: huella; compu: QR que se renueva; al escanearlo, el celular pide la huella; primera vez: «Registrar la huella» |
| RF-US-03, RF-US-15 a RF-US-17, RF-US-25 | P-20 | Roles con sus permisos y los que necesitan; los dos roles fijos; aviso al borrar |
| RF-US-18, RF-US-20 | P-16c | Roles de cada persona en la lista de correos, cada uno con su permiso; SuperAdministrador propio no se desmarca |
| RF-US-19, RF-US-24 | Todas · sin pantalla | El servidor verifica cada pedido; las pantallas abiertas se actualizan solas |
| RF-US-21 | Sin pantalla | El correo de la instalación tiene SuperAdministrador y Administrador |
| RF-US-22, RF-US-23, RF-US-28 | Todas | Menú y acciones según permisos; avisos «No tenés permiso…» y «Todavía no tenés permisos…», con los roles y las personas que lo dan |
| RF-US-26, RF-US-27 | P-20, P-16c | Límites; «Alguien cambió este rol mientras lo editabas…» |
| RF-US-29 | P-16c, P-20 | «Para este cambio confirmá que sos vos.»: la huella en el celular; en la compu, un código para el celular: esperando, aprobado, rechazado, otra cuenta, vencido y sin huella |
| RF-US-30 | Sin pantalla | El ancla `OWNER_EMAIL` vuelve a ser SuperAdministrador al arrancar; no se muestra en ninguna pantalla |
| RF-US-32 | P-20, P-16c | Roles dice por qué un permiso no se puede marcar; la hoja de roles ofrece los que la persona puede dar |
| RF-US-33 | P-01 | «Registrar la huella» justo después de entrar con Google |
| RF-US-34 | P-16c | «@gmail.com» ya puesto en el campo; «Se va a autorizar a…» y «¿Quisiste decir…?» debajo |
| RF-US-35 | P-16c | «¿Quitar el acceso?», con la dirección entera, «Volver» y «Quitar el acceso» |
| RF-US-38 | P-16c | «Qué puede hacer», al tocar a una persona: sus roles, «Puede» y «No puede» |
| RF-US-36 | P-20 | «Quiénes lo tienen» en el rol abierto, «Dárselo a alguien» y «Quitar», que pregunta antes |
| RF-AU-01 a RF-AU-17, RF-AU-20 a RF-AU-22 | Sin pantalla | Cada acción de una persona queda registrada en el servidor |
| RF-AU-15, RF-AU-16, RF-AU-18, RF-AU-19 | P-21 | Lista con filtros, detalle con Quién, Qué, Cuándo, Dónde y Por qué, «Revisar el registro»; cuánto se guarda |
| RF-RS-01 a RF-RS-74 | P-27, P-28, P-29, P-30, P-20, P-31 | Historial, recibo, datos y escala; los tres permisos; el aviso de las copias |
| RF-CR-01 a RF-CR-14 | P-23, P-28 | El Gmail del negocio; «Mandar por correo» y sus estados |
| RF-PN-01 a RF-PN-12, RF-PN-16 a RF-PN-18 | P-24 | Lista, visor y editor de diagramas; versiones, bajar y traer; en el celular, con gestos |
| RF-PN-13 | P-16 | Números de los diagramas en los parámetros |
| RF-PN-14, RF-PN-15, RF-PN-19 a RF-PN-21 | Sin pantalla | Registro, copias, revisión del XML en el servidor y módulo aparte |
| RF-US-04, RF-US-06 | P-02, P-04, P-06, P-07, P-09 | Escanear con la cámara o el celular conectado; toda foto, también con el celular (RF-GE-19) |
| RF-US-05 | Sin pantalla | Sesión de la compu hasta cerrar Chrome (como mucho 7 días) |
| RF-US-07 | P-01 → P-04 | Al entrar se abre Vender |
| RF-US-08 | P-01 | El ingreso no ofrece manual |
| RF-US-13 | P-01 → P-19 | «Privacidad» en el ingreso; la página pública con el contacto del servidor |
| RF-US-14 | P-01 y todas (demo) | «Probar la demo» en el ingreso real; en la demo, entrar de un toque y la banda con «Empezar de nuevo» |
| RF-LP-01, RF-LP-08 | P-12, P-02 | Subir una lista; buscar en el catálogo |
| RF-LP-02 a RF-LP-07, RF-LP-09 a RF-LP-12 | P-12 (estados) · sin pantalla | Parsers, IVA, reemplazo de listas, formatos, pesos |
| RF-LP-02, RF-LP-06, RF-LP-20 a RF-LP-22 | P-12, P-32, P-26 | «Sin terminar», las preguntas y cómo terminó; «más vieja», «ya importada» y el IVA en ventanas; «Rehacer la receta» |
| RF-LP-23, RF-LP-24 | P-02, P-03, P-04 | «En la planilla de ERPA · fila 214», plegada en la ficha; «Está mal» y «Precio en duda» |
| RF-LP-13 | P-02, P-03 | «Por cantidad», tal cual lo dice la lista |
| RF-LP-14 | P-03 | Caso «No vendible»; no aparece al vender |
| RF-LP-15 | P-02 | «Al pedido de PROVEEDOR» |
| RF-LP-16 | P-09 | Oferta con precio y vencimiento en el buscador (primero) y en el renglón |
| RF-LP-17 | P-02 | «Precio de lista» en la tabla del catálogo |
| RF-PR-01, RF-PR-04 | P-02, P-03, P-04 | «Cómo sale el precio», abierto, con el origen de la base |
| RF-PR-02, RF-PR-03 | P-04, P-02, P-03 | Botones de % y «Otro»; «Elegí el %» si nunca se vendió |
| RF-PR-05, RF-PR-10 | P-04, P-03 | «Precio a mano»; último a mano con fecha y quién |
| RF-PR-06, RF-PR-07 | P-04, P-16 | Redondeo al final del total; múltiplo en Precios |
| RF-PR-08 | P-03, P-04 | «− X % del último pedido»; en Vender, «Aplicar − X %» de un toque |
| RF-PR-09 | P-02, P-04 | «Sugerido por PROVEEDOR» debajo de la fórmula |
| RF-PR-11 | P-04, P-16 | Recargo en «Cómo paga»; recargo o descuento por medio en Ventas |
| RF-PR-12 | Todas | Ojo en la cabecera |
| RF-PR-15, RF-PR-17 | P-04 | «Costo … con IVA» en otro color; «Precio por unidad», «Precio total»; «IVA 21 % incluido» en «Cómo sale el total» |
| RF-PR-16 | P-16 | «IVA», en Precios |
| RF-VE-01 | P-02, P-04, P-06 | Buscador con marca, presentación, proveedor, stock, «Discontinuado»; escanear con la cámara |
| RF-VE-21 | P-02, P-04, P-06, P-07, P-09, P-15 | Micrófono en la caja; «Te escucho…»; «El micrófono está bloqueado» |
| RF-VE-02 | P-04 | Renglón «Sin stock» que se cobra igual |
| RF-VE-03, RF-VE-04 | P-04, P-05 | Factura A o B; un medio de pago por venta |
| RF-VE-05 | P-05 | «Cargar ventas en papel»: todas las del día en una planilla, desde la foto del cuaderno o a mano |
| RF-VE-16, RF-VE-17 | P-05 | Debajo de cada renglón: «En el cuaderno: …», «Para revisar» con «Está bien», «Como la vez pasada», o los parecidos para elegir |
| RF-VE-06 | P-04 | El buscador solo trae productos de listas o provisorios |
| RF-VE-07 | P-04, P-16 | Cantidades por metro; paso por unidad en Ventas |
| RF-VE-18 | P-03, P-04, P-07 | «Kilos ▾» y «¿Cuánto trae lo que dice la lista?»; «÷ 25 kg» en la fórmula; «2 × 25 kg = 50 kg al stock» |
| RF-VE-08 | P-05 | «Anular» y «Devolver productos», con motivo |
| RF-VE-09 | P-05, P-15 | «Cerrar la caja»; «Cerrada sola…, sin contar» con «Contar y cerrar la caja»; «Ir a contarla», desde la anomalía |
| RF-VE-10 | P-02, P-04, P-06 | Caso «Código desconocido»; «Asociar uno» en «Productos» |
| RF-VE-12, RF-VE-13 | P-05 | Filtros; botón del día («Ver otro día») y «Volver a hoy»; «Abrir la caja» con hora y cambio; «Se abrió sola con la primera venta» con «Corregir el cambio» |
| RF-VE-19, RF-VE-20 | P-05 | «Vendió Ana Pérez» o «Cargó Ana Pérez» en la venta; «Todos los vendedores ▾» si vendió más de uno |
| RF-IN-01 a RF-IN-03 | P-03, P-06 · sin pantalla | Stock, inventariado, valor contado |
| RF-IN-04, RF-IN-05 | P-06 | Inventario; caso «Diferencia» |
| RF-IN-06, RF-IN-07 | P-03, P-06, P-09 | «Ubicación y mínimo»; sugeridos por stock en el pedido |
| RF-IN-08, RF-IN-12 | P-03, P-06 | «Dar de baja unidades», con «Otro» escrito |
| RF-IN-09 | P-07 | Renglón «2 cajas = 200 un. al stock» (presentación «caja x 100») |
| RF-IN-10 | P-06, P-14 | Avance del inventario |
| RF-IN-11 | Todas las listas de productos | Foto o cámara para sacarla; en la computadora, también con el celular conectado |
| RF-IN-13 | P-06 | «Sugeridos para contar» |
| RF-IN-14 | P-02 | Filtros «Sin contar» y «Sin stock» |
| RF-CO-01, RF-CO-05, RF-CO-06 | P-08, P-09 | Pedidos con fecha esperada, descuentos uno sobre otro, precargados y corregibles, y estados (con «Cancelado») |
| RF-CO-02, RF-CO-07, RF-CO-08, RF-CO-09 | P-07 | Foto del remito, lectura, diferencias, provisorio |
| RF-CO-03 | Sin pantalla | Costo de la lectura de fotos |
| RF-CO-04 | P-13b | Facturas con vencimiento, «Marcar pagada» |
| RF-CC-01 | P-10, P-11 | «Agregar un cliente» y «Editar los datos» |
| RF-CC-02, RF-CC-03, RF-CC-05 | P-11 | Deuda, cobrar, imputación de lo más viejo a lo más nuevo |
| RF-CC-04 | P-11 | Cuenta de cada renglón: precio de hoy, o precio a mano más lo que subió el costo |
| RF-CC-06 | P-11 | «Bloquear» / «Desbloquear» |
| RF-CC-07 | P-10 | Filtros «Deben» y «Bloqueados» |
| RF-RE-06 | P-14 | «Por quién vendió», en «El negocio» |
| RF-RE-01, RF-RE-05 | P-14, P-05, P-10 | Gráfico de ventas; ventas por hora; cobrado por mes |
| RF-RE-02 | P-14 | Vista «El negocio» |
| RF-RE-03 | P-13, P-16 | «Anotar un costo fijo»; recurrentes; categorías en el grupo Costos fijos |
| RF-RE-04 | Sin pantalla | Montos nominales |
| RF-AN-01 a RF-AN-03 | P-15, P-16 | Lista con filtros por tipo y fecha; revisar con comentario; umbrales en Avisos |
| RF-AN-04 a RF-AN-07 | P-15, P-14 | Cada uno ve sus tipos; «12 veces · la última…»; revisar con confirmación; sin «Marcar revisada» si solo la ve |
| RF-GE-10 | P-16 | «Fotos para la prueba de IA» con «Parámetros del sistema» y su aviso |
| RF-CF-01 | P-17 | Animaciones y colores, por usuario |
| RF-TE-03 a RF-TE-19 | Todas, en la computadora | La marca de las flechas; las letras del menú con Alt + 0; «Otras cosas» con Alt + . |
| RF-TE-44 | Todas, en la computadora | El cursor en la caja principal al abrir la pantalla, si tiene |
| RF-TE-20 a RF-TE-25 | Todas, en la computadora | Alt y una letra; las letras sobre los botones con Alt apretado |
| RF-TE-26 | P-25, P-17 | Lista de atajos: cambiar, cambiar de lugar y volver a como viene; su tarjeta en Configuración |
| RF-CF-28 | P-17 | «Letra grande», por usuario; solo en la computadora |
| RF-CF-02 a RF-CF-04, RF-AN-10 | P-16 | Parámetros por sección; el horario del local |
| RF-CF-29 | P-23 | El modelo de IA, la clave de su proveedor y cada cuánto falla la lectura |
| RF-CF-16 | P-23, P-16 | Claves de servicios: cargar, reemplazar y borrar, nunca mostradas, y el proyecto de los pedidos; «Datos públicos» en los parámetros |
| RF-CF-08 a RF-CF-10, RF-CF-12, RF-CF-13, RF-CF-18, RF-CF-20, RF-CF-30 a RF-CF-34 | P-31 | Conexión, estado, avisos, registro y ajustes de las copias; cada cosa con su permiso |
| RF-EM-01 a RF-EM-08 | P-18 y el botón de la cabecera | Reportar error o mejora, con la captura marcada; lista de reportes, sus comentarios y su edición |
| RNF-06 | Todas | Mismas funciones en la compu y el celular |
| RNF-07 | Todas | Nada se imprime |
| RNF-08 | Varias | «Deshacer» en el aviso de las acciones que no se revierten con el mismo control |

## Cambios pendientes de diseño
Requisitos que cambian pantallas aprobadas. Cada uno se diseña y se muestra al responsable con capturas
de cómo está y cómo quedaría antes de construirlo (RNF-02).


- **Roles y permisos** (CU-19, ampliación del MVP): la pantalla nueva Roles (P-20); los roles de cada persona en
  la lista de correos de Usuarios (P-16c), con su ayuda «?» sin «Todos pueden hacer todo»; el aviso «Todavía
  no tenés permisos…» (RF-US-23); el aviso «No tenés permiso para ver esta pantalla.» (RF-US-22), los dos con quién
  lo da (RF-US-28); el pedido de confirmar un cambio de poder con la huella del celular (RF-US-29); y cómo queda
  cada pantalla sin las acciones que la persona no puede hacer.
