# AN — Anomalías

Una **anomalía** es un reporte automático de incidencias, errores y ataques: lo que no debería haber pasado según lo
previsto, lo sospechoso, lo que funcionó rompiendo una regla y lo que no funcionó cuando debería. Lo que hizo cada
persona (también sus intentos fallidos del flujo normal) va a la auditoría (RF-AU-01 a RF-AU-22). Lo solo
informativo va a los avisos por permiso (ADR-0047 §9). Diseño: [ADR-0052](../adr/0052-anomalias-por-permiso.md).

- **RF-AN-01** `[SI]` Pantalla de anomalías donde se listan los eventos extraños. Una anomalía
  nunca bloquea la operación que la origina.
- **RF-AN-02** `[SI]` Una anomalía se marca como **revisada** con un comentario.
  `[OK]` Según su tipo, la anomalía ofrece además **resolver el caso con un toque**, y resolverlo la
  marca como revisada:
  - precio facturado distinto: «Usar el precio de la factura» lo guarda como costo del producto: es la base
    del precio de venta y del margen de las ventas siguientes (RF-PR-08) hasta que cambie su precio de lista o
    se envíe otro pedido con él. «Dejar el del pedido» no cambia nada;
  - planilla sin receta: pedir el lector nuevo (RF-LP-02; después muestra «Pedido» con la fecha) o
    descartar la planilla;
  - diferencia de conteo: «Quedarse con lo contado» deja el stock contado. «Volver a contar» pone el producto
    primero entre las sugerencias de Inventario (RF-IN-13) hasta que se lo vuelva a contar;
  - producto provisorio: «Vincular con el sugerido», o «Elegir otro», que abre el mismo buscador de productos
    de Vender y Pedidos para elegir el producto de la lista. Al vincularlo, el producto elegido recibe el stock
    del provisorio (RF-CO-08).
  Los botones que solo llevan a la operación («Ver el pedido», «Ver la venta») andan sin comentario; solo
  «Marcar revisada» lo pide.
- **RF-AN-03** `[SI]` Tipos de anomalía (cada umbral se configura en Administración). Cada tipo dice con qué permiso
  se ve y se revisa (RF-AN-04). **Del negocio**, con «Anomalías del negocio» y «Resolver anomalías del negocio». La acción que la abre
  queda también en la auditoría, en la misma entrada que la anomalía:
  | Anomalía | Origen | Acción que queda en la auditoría |
  |---|---|---|
  | Movimiento (venta, baja) que deja en negativo el stock de un producto inventariado | RF-IN-02 | La venta o la baja |
  | Planilla sin receta que la lea (se cierra sola al importarse) | RF-LP-02, RF-LP-04 | Importar la planilla |
  | Planilla que leen dos recetas (no se importa; se marca revisada con comentario) | RF-LP-02 | Importar la planilla |
  | Cambio en la respuesta del selector de IVA de un formato | RF-LP-06 | Guardar la respuesta |
  | Aumento de costo de un proveedor mayor al umbral (aumento fuera de lo previsto o lista mal leída) | RF-AN-03 | Importar la planilla |
  | Lista con muchas filas que no se pudieron leer | RF-AN-03 | Importar la planilla |
  | Precio en duda: alguien avisó que no es el de la planilla (se cierra sola al resolverse) | RF-LP-24 | El aviso |
  | Precio manual que difiere del sugerido más que el umbral | RF-PR-10 | El cobro |
  | Venta por debajo del costo (con el descuento habitual del proveedor), y siempre que el total sea $ 0 | RF-AN-03 | El cobro |
  | Descuento del proveedor lejos del habitual | RF-PR-14 | El cobro |
  | Precio que cambió mientras se cobraba (se cobró el que se mostró) | RF-PR-13 | El cobro |
  | Venta sin internet que no se pudo registrar sola | RF-SC-16 | Que quedó para revisar |
  | Ventas sin internet que entraron en otro día o con la caja cerrada (una por persona y día) | RF-SC-15, RF-SC-34 | El cobro |
  | Ventas sin internet con la hora sin confirmar (una por persona y día) | RF-SC-18 | El cobro |
  | Venta sin internet con otro total: cambió el recargo o el redondeo | RF-SC-15 | El cobro |
  | Faltan ventas hechas sin internet: el dispositivo las numeró y no llegaron | RF-SC-16 | — |
  | Diferencia en el cierre de caja | RF-VE-09 | Cerrar la caja |
  | La caja se abrió sola con la primera venta (una por día; se marca revisada) | RF-VE-13 | El cobro |
  | La caja se cerró sola, sin contar (una por día; muestra lo que tendría que haber ahora y lo que llegó después; se cierra sola cuando alguien la cuenta y la cierra) | RF-VE-09 | El cobro |
  | Diferencia en un conteo de producto inventariado | RF-IN-05 | Guardar el conteo |
  | Pedido atrasado | RF-CO-06 | — (lo abre la tarea del día) |
  | Diferencia entre pedido y recepción | RF-CO-07 | La recepción |
  | Producto provisorio (renglón de remito que no está en ninguna lista) | RF-CO-08 | La recepción |
  | Precio facturado distinto del pedido | RF-CO-09 | La recepción |
  | Lectura de foto corregida por el empleado (puede ocultar un faltante o mostrar que la IA lee mal) | RF-AN-03 | Confirmar lo leído, con el antes y el después |

  **No son anomalías:**
  - **Anulación o devolución de venta** (RF-VE-08): es una acción permitida, con su motivo; queda en la auditoría y
    en Ventas del día.
  - **Venta diferida** (RF-VE-05): es el flujo normal sin conexión; queda en la auditoría y marcada en Ventas del día.
  - **Ya están las fotos para la prueba de IA** (RF-GE-10): es informativa; es un aviso por permiso para quien tiene
    «Parámetros del sistema», arriba de Administración, que también muestra las 20 fotos con lo cargado mientras existan.

  **De las copias de seguridad** (CU-20, ADR-0048 §11.10), con «Copias de seguridad» (exclusivo): una copia que
  falló (también por la marca o por falta de espacio); cambios sin copiar hace más que el umbral; el tamaño de una
  copia saltó (sobre todo si achicó); una copia desapareció de Drive sin que la aplicación la sacara; Google desconectó
  Drive; la prueba de restauración falló o tardó. Lo informativo de las copias (una copia anual que se borra pronto,
  el recordatorio mensual, un ajuste cambiado, Drive conectado o desconectado por una persona, la restauración hecha
  por SSH) sigue en los avisos por permiso.

  **De los sueldos**, con «Recibos de sueldo» para ver y para revisar (RF-RS-45): un recibo aprobado que no se emitió y ya pasaron los cuatro días
  hábiles para pagar (CU-26; LCT, art. 128). Se mira con las tareas del día, contando de lunes a viernes, sin los feriados nacionales que caen en los
  primeros días de un mes (1/1, Carnaval, 2/4, Viernes Santo y 1/5; los puentes de cada año, no). Dice solo el mes, y se cierra
  sola cuando el recibo se emite, cambia o vuelve a borrador. Una por aprobación.

  **De las claves de servicios**, con «Claves de servicios» (exclusivo) para ver y para revisar (RF-CF-27): la clave de
  GitHub está por vencer (desde 30 días antes, y otra vez desde 7) o ya venció. Se mira al arrancar y con las tareas del
  día. Se cierra sola al cambiar la clave.

  **De seguridad**, con «Anomalías de seguridad» (exclusivo, RF-AN-04):
  | Anomalía | Cómo se agrupa |
  |---|---|
  | Registro cambiado por fuera de la aplicación (RF-AU-13) | Una por entrada desde la que no coincide |
  | Una acción no quedó en Actividad: no se pudo escribir su entrada (ADR-0050 §4) | Una por cuenta y día, con qué pidió y cuántas veces |
  | Demasiadas acciones que no cambiaron nada desde una cuenta (RF-AU-01) | Una por cuenta y día, con qué pidió de más y cuántas veces |
  | Pedido que la pantalla no ofrece: algo que los permisos de la persona no dejan, o armado como la pantalla nunca lo manda (RF-AU-11); un texto demasiado largo o un monto mal escrito, no | Una por cuenta y día, con cuántas veces y qué pedidos |
  | Demasiados reportes de errores desde una cuenta (RF-AN-07) | Una por cuenta y día, con cuántas veces |

  Van a la auditoría, no a las anomalías: las confirmaciones que fallan o se cancelan, los rechazos por una regla del
  negocio y los choques al guardar («Otra persona lo cambió antes»).

  **Errores inesperados** (RF-AN-05), con «Anomalías administrativas».
- **RF-AN-04** `[SI]` **Cada tipo de anomalía declara en el código el permiso que la ve y el que la revisa.** La
  pantalla Anomalías, una pestaña de Administración, aparece para quien puede ver al menos un tipo, y cada persona ve solo los suyos: en la lista, en
  la cantidad del menú, en «anomalías abiertas» de Reportes (sin ningún tipo visible, ese dato no aparece) y en los
  botones «Ver» de otras pantallas. «Marcar revisada» y los arreglos de un toque piden el permiso de revisar del tipo;
  una anomalía de un tipo que la persona no ve no existe para ella. Permisos:
  - «Anomalías del negocio» y «Resolver anomalías del negocio»: las del negocio;
  - «Anomalías administrativas»: ver y revisar los errores inesperados. Se da por separado de las del negocio;
  - «Anomalías de seguridad» (nuevo, exclusivo del SuperAdministrador): ver y revisar las de seguridad. Revisarlas pide
    confirmar (RF-US-29);
  - «Copias de seguridad» (exclusivo): las de las copias; revisarlas pide confirmar;
  - «Claves de servicios» (exclusivo): las de sus claves; revisarlas pide confirmar.
- **RF-AN-05** `[SI]` **Dos tipos para lo inesperado**, que todo proyecto con el módulo recibe sin escribir nada:
  - «Error inesperado en el servidor»: toda falla sin manejar al atender un pedido, y las de las tareas al arrancar,
    las del día, la lectura de documentos, el canal de eventos y el reloj de las copias de seguridad;
  - «Error inesperado en la pantalla»: un error sin atrapar en el navegador de una persona que entró, que la página
    manda al servidor sin mostrar nada.

  Cada uno se agrupa por una **firma** (dónde falló: la ruta o la tarea, el tipo de error y dónde en el código; en la
  pantalla, la pantalla, el tipo y el mensaje): un error que se repite es una sola anomalía con **cuántas veces** y la
  última. Revisada, si vuelve a pasar se abre otra. Guarda el detalle técnico (la versión, el mensaje, dónde en el
  código) **sin datos personales ni secretos**: nunca lo que mandó la persona, la dirección con sus datos, la sesión ni
  el correo; los correos, direcciones, claves, números largos y textos entre comillas del mensaje se reemplazan por
  «…». Un nombre suelto no se puede distinguir: ningún mensaje propio de la aplicación lleva datos de personas.
- **RF-AN-06** `[SI]` Las anomalías que se repiten (los errores, las de seguridad por cuenta y día) muestran cuántas
  veces pasó y cuándo fue la última. Las demás se abren una sola vez por caso, como siempre.
- **RF-AN-07** `[SI]` **Topes de los reportes de la pantalla**, para que no sirvan para inundar: la página manda como
  mucho 5 por carga y una vez cada error; el servidor los acepta solo con una sesión y los controles de todo pedido, y
  con estos números de seguridad (RF-CF-17), que no se editan desde Administración:
  | Número | Valor |
  |---|---|
  | Reportes de errores de pantalla por cuenta y por hora | 20 |
  | Errores de pantalla distintos nuevos por día (los siguientes se suman a «Otros errores de pantalla») | 50 |
  | De esos, los de una misma cuenta | 10 |
  | Tamaño máximo de un reporte | 4 KB |

  Pasado el tope por hora, el reporte no se guarda. Pasado ese tope o el de errores nuevos de la cuenta, se abre
  «Demasiados reportes de errores desde una cuenta».
- **RF-AN-08** `[SI]` **Módulo reutilizable** `src/modules/anomalies/`, como el de roles (ADR-0047): no sabe nada de
  Ferrebress y otro proyecto lo copia leyendo solo su carpeta y su README. Trae el mecanismo (abrir, cerrar, contar,
  listar y revisar por permiso), los errores inesperados del servidor y de la pantalla con sus topes, y los pedidos
  sospechosos. Ferrebress declara en archivos propios sus tipos, textos, permisos y pantallas.
- **RF-AN-09** `[SI]` **Portable a PostgreSQL** (RNF-26): solo `text` e `integer`, sin disparadores ni SQL crudo.
- **RF-AN-10** `[SI]` **Los errores de la aplicación ya revisados se borran solos** al año de revisados; cuántos años se
  elige en Administración, en «Avisos» (de 1 a 10, inicial 1). Se borran «Error inesperado en el servidor», «Error
  inesperado en la pantalla» y «Otros errores de pantalla». Los que siguen abiertos no se borran, y las anomalías del
  negocio, de las copias y de seguridad, nunca.
