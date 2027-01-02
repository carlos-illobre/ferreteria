# Lineamientos visuales

> Cómo se ven y se comportan las pantallas. Complementa `mapa-de-pantallas.md` (qué hay en cada una).
> La referencia visual es la aplicación aprobada (`src/frontend`), publicada en GitHub Pages.

## Estilo
- **[SI]** Estilo de la aplicación aprobada: tarjetas muy redondeadas, Kanit en títulos y números,
  Manrope en el texto, una sola acción fuerte (turquesa) por pantalla. Modo claro y oscuro.
- **[OK]** El logo es uno solo: la F del ícono es la F de «Ferrebress» (`src/frontend/domain/Brand/logo.svg` y `logo-oscuro.svg`).
  Nunca el ícono al lado de la palabra entera. Donde solo entra el ícono (menú minimizado), va el ícono solo.
- **[OK]** Paleta por defecto Lavanda; se elige en Configuración, aparte del modo claro/oscuro.
- **[OK]** El sol y la luna van en la cabecera de cada pantalla, en la punta derecha, a la derecha del botón de
  reportar (en la computadora no van en el menú lateral).
- **[SI]** En la computadora, la aplicación se recorre con las flechas y tiene atajos de Alt y una letra (CU-24). Las
  letras se ven sobre los botones solo mientras Alt está apretado. Esc cierra la ventana o la hoja abierta y Enter
  confirma dentro de un campo, como en cualquier página.
- **[SI]** Cada pantalla destaca sus botones, campos y grillas principales; lo complementario va más chico,
  en desplegables o detrás de una ayuda «?».

- **[SI]** Entre el título de una tarjeta y lo que lleva abajo hay siempre 16 px, aunque el título ocupe dos renglones o tenga
  una pastilla o botones al lado. Una lista de datos lleva una línea entre renglón y renglón, y sus botones, el mismo ancho.
- **[SI]** Debajo de la última tarjeta de una pantalla queda un margen: así se ve que terminó. En la computadora, una pantalla
  más alta que la ventana se desplaza.

## Computadora y celular
- **[SI]** Las dos versiones existen para cada pantalla, con un selector para pasar de una a otra.
- **[SI]** Computadora: se diseña para quien está aprendiendo. Aprovecha todo el espacio (sin zonas vacías) y
  cada parte tiene su ayuda «?» que explica cómo funciona.
- **[SI]** Celular: tiene **todo lo que tiene la computadora** (los mismos datos, textos, íconos y
  funciones), adaptado a la pantalla del celular con las buenas prácticas de diseño para celular (una
  columna, hojas en lugar de ventanas, la acción a mano abajo). Solo cambian:
  - **las ayudas «?»**, que en el celular no van;
  - **la cámara**: el celular usa la suya directo; la computadora usa la suya y tiene un botón para
    usar la del celular conectado.

## Teclado (computadora)
- **[SI]** **La marca** de las flechas es un recuadro grueso de puntas redondeadas, con una punta de flecha adentro: a la
  izquierda en el menú y los renglones, arriba en las pestañas. Se desliza de un lugar a otro. Es del color de la letra
  de la paleta: oscura de día, clara de noche. El foco del navegador sigue siendo el borde fino del color de
  Ferrebress, y lo abierto, el fondo suave: las tres cosas se distinguen aunque estén juntas.
- **[SI]** **Las letras** son cuadraditos del mismo color, con un borde que los separa del fondo, en la esquina de arriba a
  la izquierda de su botón. Aparecen con Alt apretado y se van al soltarlo. En un botón que es solo texto van al costado,
  para no taparlo; en el menú (Alt + 0) ocupan el lugar del ícono; el punto de «Otras cosas» va en la esquina de arriba a
  la derecha del renglón.
- **[SI]** **«Otras cosas»** se abre al costado del renglón marcado, sin taparlo, con el estilo de los menús: cada opción con
  su letra a la derecha, lo elegido con «La de ahora» y lo que quita en rojo. El renglón sigue marcado.
- **[OK]** Una pantalla que sigue estos puntos no necesita capturas nuevas; lo que se vea distinto se muestra antes al
  responsable.

## Letra grande (computadora, RF-CF-28)
- **[SI]** Un modo para quien ve poco, que se prende en Configuración. No es un zoom: agranda lo que se lee para trabajar,
  nunca menos de 16 px, y los títulos, que ya son grandes, casi no crecen.
- **[SI]** El menú arranca minimizado (en una ventana ancha, abierto). Al pasar el mouse, o al llegar con el teclado, se abre encima de
  la pantalla con sus nombres, sin mover nada, y se cierra al salir; con su botón queda abierto.
- **[SI]** La cifra que se viene a buscar es lo más grande de la pantalla; en Reportes se distingue «Resultado».
- **[SI]** Cada pantalla resigna lo que menos importa: una
  columna va debajo del nombre en vez de cortarse, los íconos de las tarjetas dejan su lugar a la cifra y un gráfico
  de muchas barras rotula una de cada cinco.
- **[OK]** Con zoom del navegador, la pantalla se corre hacia abajo en vez de apretar sus tarjetas. En 150 % lo del costado
  pasa abajo si lo principal es una tabla, y cada renglón de la venta ocupa dos: el producto y, debajo, cantidad, precio e importe.
- **[SI]** La versión normal de la computadora y la del celular no cambian en nada.

## Poco lugar (computadora con zoom del navegador)
- **[OK]** Con zoom de 110, 125 o 150 % en una pantalla de 1366 px no se corta ningún texto ni aparece una barra horizontal.
- **[OK]** En una ventana de hasta 1200 px el menú arranca minimizado; con su botón queda abierto.
- **[OK]** La tarjeta del costado se angosta y cada pantalla resigna lo que menos importa, igual que con «Letra grande»: una columna va
  debajo del nombre en vez de cortarse. En una ventana baja, lo que no entra se corre hacia abajo y se avisa («Scroll»).

## Movimiento
- **[SI]** Animaciones abundantes y fluidas (entradas escalonadas, números que cuentan, barras que crecen,
  realce al pasar el mouse). Las animaciones son muy importantes: no se limitan a `transform` y `opacity`;
  se puede animar color, sombra, tamaño o lo que mejore la experiencia, en cualquier lugar donde sume.
- **[OK]** Al cambiar un valor (por ejemplo, el porcentaje de ganancia) la pantalla no se vuelve a armar ni
  repite las entradas: solo cambian, con un titileo corto (se agrandan apenas y se ponen del color de la marca), los números que
  dependen de ese valor.
- **[SI]** La acción por la que se entra a una pantalla lleva el botón principal (turquesa), en la computadora y en el
  celular. Puede haber más de uno si hay más de una acción importante (Ventas del día, con la caja sin abrir); en Roles es «Nuevo rol», y con cambios sin guardar pasa a ser «Guardar cambios».
- **[SI]** Los botones más importantes llevan el brillo animado que los recorre: todo botón principal (salvo
  deshabilitado) y el de escanear.
- **[OK]** Los globos de ayuda al pasar el mouse tienen este estilo: letra Kanit, fondo oscuro redondeado, sombra
  y una puntita hacia el botón. Nunca el tooltip del navegador.
- **[SI]** Se apagan desde Configuración (ahorro de batería, RF-CF-01) y con `prefers-reduced-motion`.

## Ingreso en la computadora
- **[SI]** Es la pantalla original que eligió el usuario, copiada tal cual (lienzo de 1536 × 1024 que se
  escala a la ventana) y con los colores de la paleta: escena oscura a la izquierda con la curva, la foto
  del local (`src/frontend/features/login/assets/local.jpg`) entre lo oscuro y lo claro, celular apoyado en la mesa y
  tarjeta «Entrá con tu celular» (QR, 2 pasos, «o», Google, aviso, pie). No se le agregan piezas. El pie
  termina con los enlaces discretos «Probar la demo» (solo si la dirección de la demo está fijada, RF-US-14) y
  «Privacidad» (RF-US-13); con los dos, el pie se ajusta para que todo entre en una línea.
- **[SI]** Los dos fondos llevan degradado en ángulo: lo oscuro va de abajo a la izquierda (más oscuro) a arriba a la
  derecha (más claro); lo claro, al revés: claro arriba a la izquierda y con más tinta abajo a la derecha.
- **[SI]** El lienzo ocupa todo el ancho: el sobrante se reparte entre el texto, la escena y la tarjeta,
  sin franjas vacías a los costados.
- **[SI]** Sin afirmaciones falsas ni exageradas: cada texto describe algo que el MVP hace (RF-VE, RF-PR,
  RF-US). No se prometen plazos inventados (p. ej. «cada 5 minutos»), seguridad genérica («tus datos
  están protegidos»), velocidad («en segundos») ni lo que el MVP no tiene (facturación electrónica,
  trabajo sin conexión).
- **[SI]** Sin «Ver el manual» ni «Ver tutorial» mientras no exista el manual (RF-US-08).
- **[SI]** El celular muestra la pantalla Vender real del celular (con `?demo=1`), vendiendo y
  cobrando sola en bucle; entra animado, flota y sigue el modo y la paleta del ingreso.
- **[SI]** El botón de Google usa los colores de Google, no la paleta (azul, blanco o negro, con la G de
  colores): azul en la computadora; blanco o negro en el celular.
- **[OK]** El QR lleva el isotipo en el centro. Con datos de prueba, tocarlo simula la lectura («Leído · Esperando
  la huella») y entra. El sol y la luna van arriba a la derecha. El lema y su flecha corta se acercan al celular: la punta queda a un centímetro. «Cuenta no autorizada» se muestra en rojo en el lugar del aviso, no como un aviso pasajero.
- **[OK]** Debajo del código QR, una cuenta regresiva muestra cuándo cambia: un anillo que se vacía y «El código
  cambia en 0:44 y sirve una sola vez». Al llegar a cero el código se renueva con un fundido y la cuenta vuelve a
  empezar (cada 60 segundos con datos de prueba). Mientras el celular lo está leyendo, la cuenta se detiene.

## Ingreso en el celular
- **[SI]** Escena oscura sobre la foto borrosa de góndolas: logo, «Iniciá sesión», Google, huella
  (la acción fuerte) y escanear QR para entrar en la compu; «Conocer más» abajo.
- **[SI]** La escena es oscura en los dos modos (la versión clara no se eligió). La foto real del local
  desenfocada (`src/frontend/features/login/assets/tienda.webp`) lleva un velo del tono hondo de cada paleta. El sol y la luna
  van arriba a la derecha, y las piezas entran de a una.
- **[OK]** «Conocer más» baja a tarjetas de vidrio sobre la foto: «Para el día a día» (vender, precios, stock) y
  «El celular y la compu» (lector de códigos, fotos de remitos, huella). Sin «?» y solo con lo que el MVP hace.
  Termina con los enlaces discretos «Probar la demo» (RF-US-14, como en la compu) y «Privacidad» (RF-US-13), uno al
  lado del otro.

## Privacidad
- **[OK]** Página de texto en una columna, sobre el fondo de la aplicación, en una tarjeta con el logo; «Volver al
  ingreso» y el sol y la luna arriba. Igual en la compu y en el celular, sin animaciones. Palabras simples y solo lo
  que el MVP hace (RF-US-13).

## Demo pública
- **[OK]** La banda de la demo (RF-US-14) es la misma pieza que las de «Sin conexión» y «Hay una versión nueva»
  (`Banner`, tono de la marca, ícono «i»), arriba de todo y sin taparle nada a la pantalla: en el celular la barra
  de abajo queda libre; en el ingreso y en Privacidad, que no tienen marco, la pantalla ocupa el lugar que queda
  debajo. El botón «Empezar de nuevo» es chico y común (no principal: no brilla). En la compu dice «Demo con datos
  inventados: lo que hagas no se guarda.»; en el celular, más corto para que entre en una o dos líneas: «Demo: no se
  guarda nada».
- **[OK]** En el ingreso de la demo no se agregan piezas: se entra con «Continuar con Google» como en el real, de
  un toque.

## Preproducción
- **[OK]** La franja de preproducción (RF-CF-21) es la misma pieza que la de la demo (`Banner`, tono de la marca),
  con el ícono de advertencia, arriba de todo en todas las pantallas y sin botón para cerrarla. En la compu dice
  «Preproducción: es una copia para probar; lo que hagas acá no cambia los datos del negocio.»; en el celular,
  «Preproducción: una copia para probar». También sin sesión: en el ingreso, en Privacidad y en toda pantalla
  sin entrar (el servidor dice sin sesión solo qué ambiente es, nada más).
- **[OK]** El dispositivo recuerda el último ambiente que dijo el servidor: sin conexión abre con su franja. Uno que
  nunca lo supo no muestra ninguna pantalla como la del negocio, tampoco el ingreso: en su lugar, «No se pudo cargar»
  con «Este dispositivo necesita conexión una vez para empezar.» y «Reintentar»; vuelve a preguntar solo al volver la
  conexión y al volver a la pestaña.
- **[OK]** Un servidor que no sabe su ambiente (falta o está mal escrito) tiene su propia franja, en tono urgente: en
  la compu «Atención: no se sabe si esta es la del negocio o una copia para probar. Avisale a un SuperAdministrador.»;
  en el celular, «Atención: no se sabe si es la del negocio».
- **[OK]** Las franjas quedan siempre a la vista: las fichas a pantalla completa del celular, el panel lateral de la
  compu y el aviso «Se cerró la sesión» empiezan debajo de ellas. Ese aviso dice además «Es la preproducción: una
  copia para probar.».
- **[OK]** En preproducción la pestaña se llama «Preproducción · Ferrebress», con su ícono (el de siempre sobre lila,
  con un círculo violeta de advertencia), y se instala como «Ferrebress Preproducción».
- **[OK]** «Copias de seguridad» en preproducción (RF-CF-23): «Este ambiente no hace copias:
  sus datos se descartan.» con «Se reemplazan con la próxima copia de producción, que se trae solo por la terminal del servidor.»
  debajo, sus avisos y ningún botón; una vuelta de Google en la dirección no muestra ningún cartel.

## Datos de prueba
- **[SI]** Inventados y verosímiles; nunca datos personales reales. La persona es «Usuario de prueba».

## Logo
- **[SI]** El logo de Ferrebress está en `src/frontend/domain/Brand/` (logo completo e isotipo, con
  versiones para fondo oscuro). Se usa tal cual, con sus colores: en el ingreso, el menú lateral, la galería
  y como ícono de la pestaña.
- **[SI]** Los colores de la aplicación no se adaptan al logo, ni los del logo a la aplicación.

## Coherencia entre pantallas
- **[SI]** La misma pieza va en el mismo lugar en todas las pantallas. En la barra de abajo del celular,
  «Escanear» va siempre a la izquierda; a la derecha, la acción principal o el buscador (Productos, Vender, Inventario).
- **[SI]** En Inventario del celular el producto se elige escaneando o buscándolo por nombre (CU-11): la lupa de la
  tarjeta del producto (o «Buscar por nombre» si todavía no hay ninguno) abre una hoja con buscador y lista.
- **[OK]** Un monto negativo (la ganancia o el resultado de Reportes) lleva signo menos y va en el color de
  error: «−$ 219.164». Una resta dentro de una cuenta («− $ 850.000») y una diferencia de caja dicha con palabras
  («faltan $ 2.000») no son montos negativos y siguen igual.

## Acciones y campos
- **[SI]** Sin menú «…»: las acciones secundarias se ven en pantalla, como botones chicos. En la computadora van
  en la cabecera, a la derecha del título, para no gastar un renglón; en el celular, en una fila debajo del título.
  Si una ya está como botón en la cabecera, no se repite.
- **[SI]** En la computadora se escanea con su cámara o con el celular conectado. Los buscadores dicen
  «Buscá…», porque también se escribe. Al tocar escanear se abre el visor de la cámara, con la línea que
  barre el código, y al leerlo se cierra solo. En la computadora abre directo la cámara de la computadora; en
  esa misma ventana, «Usar el celular» pasa al celular conectado (y «Usar la cámara de la computadora» vuelve).
  El botón de escanear va pegado a la izquierda
  del buscador, solo con el ícono: las cosas van cerca de donde se usan. Es un botón común (blanco, borde fino,
  ícono en el color de la marca), no uno de color lleno, y lleva el brillo con un reflejo lila suave.
- **[SI]** **El micrófono** va adentro de la caja del buscador de productos, a la derecha: uno solo, solo el ícono en el color de la marca, sin
  borde ni brillo. Mientras escucha es un círculo lleno de ese color que late, y la caja dice «Te escucho…» (RF-VE-21). `[OK]` Su lugar está desde
  el principio: la caja no se mueve cuando llega. Lo que no entra muestra el final, lo último que se dijo. En el celular, al terminar no se
  abre el teclado, que taparía lo encontrado.
- **[OK]** En los botones anchos, el ícono y el texto van centrados juntos. Sin indicaciones de teclado («Enter»)
  en botones ni buscadores.
- **[OK]** Una zona para soltar archivos no parece una tarjeta: borde punteado (los puntos avanzan muy despacio) y fondo en el color de la marca, ícono
  de subir que se mueve, «Arrastrá … acá» y un botón «Elegir archivo». Tocarla abre el selector de archivos; con un
  archivo encima, el borde se vuelve continuo y se resalta.
- **[SI]** Un campo editable se ve editable: en claro, fondo blanco con borde marcado; en oscuro, el tono hundido.
  Lo que es solo lectura va gris y plano, sin borde.
- **[OK]** Al cobrar se distingue de un vistazo si hay un cliente: sin uno, un renglón bajo de borde punteado, sin fondo ni
  avatar, «Sin cliente» y «Elegir» (para qué sirve, al pasar el mouse). Con un cliente elegido, recuadro lleno con sus
  iniciales, su nombre (hasta dos renglones) y un lápiz para cambiarlo.
- **[OK]** La columna de precio del catálogo muestra el **precio de lista del proveedor**, con «sin IVA» o «con
  IVA» debajo (RF-LP-17). El precio de venta está en la ficha de al lado, con su fórmula.
- **[OK]** El ícono de una tarjeta vacía que invita a algo es un botón y lo hace: en Inventario abre la cámara para escanear; en
  Facturas, para la foto.
- **[OK]** En Productos (computadora), la ficha de al lado está solo con un producto elegido: sin ninguno, o si la búsqueda
  o los filtros no dejan nada, la lista ocupa todo el ancho. Al aparecer, no cambia la búsqueda y el renglón elegido sigue a la vista.
- **[SI]** Al contar, **«Guardar» deja el producto a la vista**, para comprobar que se guardó y corregir un error. `[OK]` La tarjeta
  dice «Guardado: 12 un.», con el stock nuevo (destella) y «Último conteo» de hoy; el número sigue en el teclado, con «Guardado» debajo.
  - El botón se apaga hasta que se escriba algo («Ya está guardado. Para corregirlo, escribí otra cantidad.»): un número empieza otra
    cantidad, la tecla de borrar corrige la guardada, y se guarda de nuevo. Al empezar a corregir se va el aviso, que taparía «Guardar».
    Sin ningún producto dice «Primero buscá o escaneá un producto.»
  - Se pasa al próximo escaneándolo, buscándolo o tocando un sugerido, que reemplaza al que está. «Deshacer» trae de vuelta la
    tarjeta como estaba, con su cantidad.
- **[OK]** El buscador de productos es el mismo en Vender y en Inventario (computadora): mismo tamaño, sin
  etiquetas adentro, con hasta cinco sugerencias con foto y stock. En Vender muestran el precio; en Inventario, si
  todavía no se contó. Tocar una (o Enter) la suma a la venta o la elige para contar.
- **[OK]** Al contar, la **ubicación** se carga o se cambia tocando su recuadro (RF-IN-06, CU-11): texto
  libre y opcional. Sin ubicación, el recuadro dice «Agregar».
- **[OK]** «Dar de baja» es igual desde Inventario y desde la ficha: producto, cuántas y motivo (Rota, Vencida,
  Uso interno u **Otro**). Con «Otro» hay que escribir el motivo; sin motivo, el botón dice que falta (RF-GE-14).
- **[OK]** Las acciones secundarias de la cabecera (las que van al lado del título) terminan en un «?» que
  explica en una línea qué hace cada una. En el celular, como toda ayuda «?», no se muestra.
- **[OK]** Un control va pegado a lo que muestra: la cantidad se lee dentro del selector («− 4 un. +»), no lejos.
- **[OK]** Donde se suman productos (Vender) hay un buscador por nombre, marca o código al lado del botón de
  escanear, también en el celular. Mientras se escribe aparecen hasta cinco sugerencias con foto, stock y precio;
  tocar una la suma (si ya estaba, suma uno más). En la computadora se elige también con las flechas y Enter.
- **[SI]** Los productos se muestran con su foto, no con un ícono. Tocar la miniatura **agranda la foto** en una
  ventana, que tiene un botón para **actualizarla** sacando una foto nueva (o, en la computadora, eligiendo un
  archivo). Si todavía no tiene foto, se ve una cámara sobre un recuadro punteado, y tocarla abre la cámara.
- **[OK]** Un botón con un ojo, en la cabecera junto al de reportar, tapa con asteriscos lo interno: precios de
  lista, costos, IVA, porcentajes de ganancia, la fórmula y los importes de caja y reportes («$ ****», «** %»),
  como en las aplicaciones de los bancos. El **precio de venta** sigue a la vista: en la ficha del catálogo y del
  producto, en las sugerencias del buscador y en toda la venta en curso (precio y importe de cada renglón, total
  y lo que se cobra con cada medio de pago, con su recargo). Se recuerda y vale para todas las pantallas.
  Al tocarlo no aparece ningún aviso: alcanza con ver los asteriscos.
- **[OK]** El menú lateral de la computadora muestra lo más importante para vender, `[SI]` en este orden: Listas de precios
  (Productos, Planillas e Historial, juntas), Vender, Mercadería y Ventas del día y caja. Al entrar se sigue abriendo Vender (RF-US-07). El resto (Clientes, Costos, RRHH, Reportes, Procesos, Sugerencias,
  Administración, Configuración) va en «Más», que se abre ahí mismo y queda abierto en una
  pantalla secundaria. Con «Más» cerrado, el botón muestra la suma de los avisos de adentro (las anomalías
  abiertas), para que sigan a la vista.

## Sugerencias
- **[OK]** El botón de reportar (ícono de mensaje, redondo como el del sol y la luna) está en la cabecera de todas
  las pantallas menos el ingreso, también en Sugerencias (ahí no hay otro botón de «Nuevo reporte»: lo que se
  manda entra a la lista). Abre el formulario con la captura de esa
  pantalla ya adjunta: «Un error» o «Una mejora», el mensaje (obligatorio) y las capturas, que se quitan o se suman.
- **[OK]** Debajo de las capturas dice «Tocá una captura para agrandarla y marcarla.» (RF-EM-04). Lo que se dibuja es rojo con borde blanco, igual
  en todas las paletas y en los dos modos, porque queda en la imagen. Con «Texto» elegido, cada texto lleva un marco de puntos: se puede mover o
  corregir.
- **[SI]** Una captura abierta para marcar se distingue de la pantalla real de un vistazo: es una foto impresa, derecha, con papel claro, sombra
  y su nombre abajo, sobre una mesa lisa con puntos suaves y con lugar alrededor. `[OK]` El papel y la mesa son iguales en todas las paletas y en los
  dos modos; en el celular el papel es más fino. Entra creciendo desde la captura chica, salvo sin animaciones.
- **[OK]** La pantalla lista los reportes por estado (Pendientes, Hechos, Descartados) y por tipo; el detalle
  muestra el mensaje, las capturas (se agrandan al tocarlas), quién, cuándo y desde qué pantalla, con
  «Marcar hecho» como acción principal, siempre a la vista debajo de lo demás, que se corre.
- **[OK]** «Editar» está a la derecha del título del reporte. Los comentarios van al final, cada uno en su recuadro, y debajo la caja para
  escribir otro con «Comentar», un botón suave: el fuerte sigue siendo «Marcar hecho» (RF-EM-05, RF-EM-06). Sin comentarios no se dice nada:
  está solo la caja.

## Usuarios
- **[SI]** Roles y permisos (CU-19): los roles los crea quien maneja el sistema; los únicos que trae son
  «SuperAdministrador» y «Administrador». Lo que alguien no puede hacer no se muestra (RF-US-22): sin botones apagados ni candados.
  Los textos de los avisos dicen «quien maneja el sistema», no el nombre de un rol.
- **[OK]** Los grupos de parámetros (Precios, Ventas y cobro…) son fichas dentro de la tarjeta de parámetros,
  no una columna aparte que parezca un segundo menú.

## Cobrar la cuenta corriente
- **[SI]** El cliente paga lo que quiere: «Cuánto paga» es un campo con el total y se escribe el monto. Sin
  montos sugeridos («Todo», «La mitad», cifras fijas): no hay valores frecuentes.

## Scroll
- **[SI]** Nunca scroll horizontal: el contenido se ajusta al ancho (columnas que se achican, filtros que
  pasan a otra línea, pestañas que se reparten el ancho). Se revisa en todas
  las pantallas, en anchos de 1280 a 1920 (computadora) y de 360 a 430 (celular).
  **Única excepción:** la planilla de un proveedor (P-26, RF-VP-12) se corre de costado **solo dentro de su recuadro**; la
  pantalla que la rodea, nunca. Una planilla de trece columnas no entra en ningún ancho, y achicarla la haría ilegible.
- **[SI]** El scroll vertical está permitido, con barra fina y redondeada.
- **[SI]** Se ve si queda algo más abajo: mientras queda, el borde de abajo se desvanece y lleva una flechita que baja al tocarla,
  en la pantalla, las tarjetas, las listas y las ventanas, en la computadora y en el celular. Al llegar al final se va, y el margen
  debajo de lo último muestra que terminó. No la recorren el teclado ni el lector de pantalla.
  Nunca empeora lo que se ve ni lo que se toca: la flechita va solo donde no hay nada para tocar (el renglón de una lista
  sí la admite), al costado si hace falta, y si no hay lugar queda el desvanecido solo; este no llega a un botón que se ve
  entero y es más corto en un recuadro bajo. Si falta menos que lo que ocupa el aviso, no hay flechita.
- **[OK]** En «Claves de servicios», en la computadora, los avisos van a la derecha de las claves, y cómo se cuidan, en su «?».
- **[SI]** Lo que recibe el cursor queda a la vista, por encima del desvanecido y de la barra de guardar.
- **[SI]** En Vender, la factura, el cliente, cómo paga y «Cobrar» están siempre a la vista; lo que se corre es cómo sale
  el total. En el menú de la computadora, la sección abierta está siempre a la vista.

## Cobrar
- **[SI]** La factura se elige con nombres que se entienden: «Factura B · Consumidor final» (por defecto)
  y «Factura A · Empresa con CUIT». No existe «sin factura». El botón dice solo «Factura B» o «Factura A»;
  «Consumidor final» y «Empresa con CUIT» van en el globo de ayuda (tooltip) del botón.
- **[OK]** En cada renglón de la venta, debajo del precio, va el **costo con IVA** («Costo $ 10.258 con IVA»), para que
  el vendedor verifique el cálculo (costo × ganancia = precio). El ojito lo tapa como al resto del cálculo.
- **[SI]** El costo y el precio, en colores distintos y los dos legibles (RF-PR-17). `[OK]` El precio por unidad y el total, en el color del
  texto y en negrita; el costo, más fino y en `--cost-text`, un color solo para eso: azul, o violeta en las paletas cuya marca es
  azul (Acero, Arcilla), para que tampoco se confunda con un precio a mano, que va en el de la marca. Los títulos de la tabla son
  «Precio por unidad» y «Precio total»; donde no hay títulos (celular, letra grande con zoom), cada importe lo dice.
- **[SI]** La unidad en que se vende se dice y se elige con un botón igual, «Kilos ▾», debajo de la cantidad (RF-VE-18). Quien no puede cambiarla la lee sin
  botón.
- **[SI]** En la computadora, un renglón con ganancia la dice en un botón chico, «Ganancia 100 %», que abre las cinco
  opciones, con la de ahora marcada, y «Otro» con su caja de % (RF-PR-02). Enter o «Usar» aplica y cierra; Esc cierra.
  `[OK]` Con el ojo puesto, la caja no muestra el % guardado (RF-PR-12).
- **[SI]** Si el producto nunca se vendió, las opciones están a la vista, con «Otro» al final, que abre su caja al lado;
  elegida una, queda el botón. `[OK]` Llevan el rótulo «GANANCIA» **dentro de su misma píldora**, en letra chica de título
  de grupo; por debajo de 1500 px de ancho, arriba de los porcentajes.
- **[SI]** En el celular, en «Producto», en Productos y en la ficha, los botones quedan a la vista y se suma «Otro», que
  marcado dice cuál es («Otro 137%»). `[OK]` Donde los seis no entran en una fila, van de a tres; en el celular, su caja
  se abre en una hoja.
- **[OK]** «Cómo sale el total» es un desplegable abierto por defecto. Si se cierra, sigue cerrado durante esa
  venta y el panel se achica: no queda un hueco entre Cliente y «Cómo paga». Si el contenido no entra, el borde
  de abajo se esfuma (sin línea ni espacio de más) y «Cómo paga» con «Cobrar» quedan siempre a la vista.
- **[SI]** La factura sigue al cliente: con un cliente responsable inscripto se marca sola la A, con la
  nota «Elegida por el cliente». El alta del cliente pide su factura y, si es A, su CUIT. (Q-84)
- **[OK]** En Cobrar, arriba de la factura, «Sin cliente» se toca para elegir un cliente
  cargado (opcional) y se saca con la ✕. Cuenta corriente solo con un cliente que puede llevar a cuenta. (Q-85)
- **[OK]** El medio de pago se elige de una lista desplegable con los 6 medios; cada uno muestra **cuánto
  se cobra** con él (ya con su recargo), y el botón dice el monto y el medio («Cobrar $ 107.800 · Crédito»).
  En la computadora la lista se abre desde un solo renglón, para dejarle lugar a la fórmula.
- **[OK]** En la computadora, el panel de cobro muestra **«Cómo sale el precio»** del renglón elegido
  (se elige tocándolo): lista del proveedor, + porcentaje y + IVA, hasta el precio por unidad (sin redondear).
  Con un precio a mano, lo dice en lugar de la fórmula. El botón «Cobrar» queda siempre a la vista.
- **[OK]** Cómo se llegó al total (suma de renglones, recargo del medio y redondeo final) va en la ayuda «?» de
  «Total», no como texto debajo del importe.
- **[SI]** El redondeo es siempre **al final, sobre el total de la venta** (ya con el recargo del medio de
  pago); no hay redondeo por unidad ni selector. Los precios por unidad se muestran sin redondear en todas
  partes (Productos, ficha, sugerencias, renglones). En Administración queda solo el múltiplo ($ 1.000, RF-PR-07).

## Pedidos
- **[OK]** El pedido es de uso interno (CU-12): la aplicación no lo comparte ni lo manda al proveedor.
  «Marcar como enviado» solo registra que ya se le pidió por fuera.
- **[OK]** «Hacer un pedido» no abre una ventana intermedia: muestra los proveedores en un menú y con un toque se abre
  el pedido. Si ese proveedor ya tiene un borrador, se sigue ese (CU-12: se agrega al borrador de su proveedor).
  Los sugeridos por stock mínimo se suman adentro del pedido, con un toque o «Sumar todos», no con una casilla antes.
- **[OK]** «Armar» en «Para pedir» abre el pedido de ese proveedor con esos sugeridos ya sumados.
- **[OK]** Tocar un pedido de la lista lo abre directo, en su estado (borrador, enviado, recibido, cancelado), también
  en el celular; cancelarlo está adentro, en el «…».
- **[OK]** La fecha esperada tiene un solo atajo, «Mañana»; «Elegir…» abre el calendario. En el celular,
  el botón de la fecha abre directo el calendario con ese atajo.
- **[OK]** En el pedido, «Descuento del pedido» lleva un título del tamaño de los de las tarjetas: de él sale después el precio de venta.
- **[SI]** Los descuentos van en **una sola caja**, «10+5+3» (también con espacios, «10-5-3» o «10% + 5%»; la coma es decimal). Lo que tiene
  queda seleccionado al entrar; «+5» le suma uno, y «Sumar otro» pone el «+», que en el celular puede no estar.
  - Abajo, con más de uno, la cuenta: lista, lo que deja cada uno con su «✕», el descuento real y los totales. Si un producto
    tiene los suyos, cada paso muestra solo el %, sin importes que no cerrarían.
  - El renglón tiene la misma caja, con su % real abajo y «propio» si es suyo. En el celular, tocar el descuento abre una hoja
    con lo mismo.
  - Lo que no se entiende queda en la caja con el motivo («El IVA se suma solo al final»), no se guarda y no deja enviar.
  - Enviado, se leen; «Corregir» vuelve a abrir las cajas y avisa que cambia el precio sugerido, no lo vendido.
- **[OK]** «Cancelar el pedido» es un botón rojo suave, para que se note; no compite con el principal.

## Ventas del día
- **[OK]** (revisar) El **día** es un botón con marco al lado del título (en el celular, debajo): calendario, «Hoy · vie 11/12» y
  ▾. Abre el calendario de «Ver otro día». En otro día se pinta del color suave de la marca y tiene al lado «Volver a hoy». Es el
  único lugar que dice el día.
- **[OK]** (revisar) «Cargar ventas en papel» es el botón principal: en la cabecera, a la derecha; en el celular, en la barra de
  abajo. No se mueve al cambiar el filtro ni el día.
- **[SI]** «Abrir la caja» también es principal, mientras no se abrió. `[OK]` «Cerrar» y «Ver el cierre» van con marco; los tres, a lo
  ancho en la tarjeta de la caja; en el celular, en la del resumen. Para quien no puede cargar ventas en papel, «Abrir la caja» y «Cerrar la caja» son el principal, y en el celular el
  de la caja va en la barra.
- **[OK]** (revisar) La caja que se abrió sola lo dice en gris, debajo de «Caja abierta», con «Corregir el cambio» como enlace. La que se cerró sola
  va en un aviso neutro con un reloj: ni verde ni rojo, porque nadie contó la plata.
- **[OK]** (revisar) Los filtros van solos en su renglón, con su «?», pegados a la lista.
- **[OK]** (revisar) Quién vendió va en gris debajo de lo que llevó, sin columna propia, para no apretar la tabla; en el celular, al lado del medio de
  pago. Con un vendedor elegido, el primer número dice «Vendió Ana Pérez».
- **[OK]** «Cargar ventas en papel» pide el día (sin hora: la hora no se registra a mano) y, por cada venta,
  el producto, la cantidad y el precio anotado en el papel (RF-VE-05, CU-10).

## Lo que no se ofrece
- **[OK]** No se ofrece imprimir en ninguna pantalla (RNF-07).
- **[OK]** No se ofrece bajar resúmenes: lo que hay se ve en la propia pantalla. Las planillas sí se bajan: en Planillas, cada
  lista vigente y cada planilla pendiente tiene «Descargar» (RF-LP-18). Tampoco «Dejar en
  espera» una venta.
- **[OK]** El catálogo no tiene alta manual de productos provisorios: los crea la lectura del remito o la
  factura (RF-CO-08). Tampoco se baja el catálogo.

## Administración
- **[OK]** Parámetros es una sola pantalla: una tarjeta con un buscador arriba y una sección plegable por módulo (Precios, Ventas, Stock,
  Compras, Avisos, Costos fijos, Horario del local, Procesos, Datos públicos). Cada sección es un renglón con su ícono, su nombre y, plegada, **cuánto vale
  hoy** cada cosa: no hay que abrirla para saberlo. Las palabras del resumen se entienden sin conocer la pantalla. Sin pestañas adentro.
- **[OK]** Al entrar están todas plegadas, siempre: así entran todas a la vista. Un enlace puede traer una abierta («Actualizar las
  categorías», en Costos fijos).
- **[OK]** El resumen sigue lo escrito, también sin guardar: el valor cambiado se resalta y el renglón dice «1 sin guardar»; con algo
  inválido, «1 para revisar». «Guardar cambios» abre la sección de lo inválido.
- **[OK]** El buscador filtra mientras se escribe, sin mirar tildes ni mayúsculas, por la sección, el nombre, la explicación y otras
  palabras («interés» encuentra los recargos). Abre lo que coincide y esconde lo demás; si no hay nada, lo dice. Lo que está en otra
  pestaña de Administración («copias», «actividad») se ofrece en un renglón que lleva ahí, solo a quien puede abrirlo.
- **[OK]** Abierta, cada valor o grupo va en su panel gris, con cajas angostas. Los porcentajes de ganancia, los cinco en una fila (de a
  tres en el celular); los medios de pago, con su color de siempre y la caja a la derecha, en dos columnas (una en el celular); los pasos
  por unidad, de a tres. Un valor suelto: nombre y explicación a la izquierda, la caja a la derecha.
- **[SI]** El valor inicial se dice solo cuando el valor es otro; lo recién cambiado se resalta y ofrece «Volver a» él.
- **[SI]** Una sola barra, siempre a la vista, guarda o descarta todo: «Sin cambios» o cuántos hay. Con algo inválido,
  «Guardar cambios» dice cuál es y en qué sección, y lleva a su caja (RF-GE-14).
- **[SI]** El Horario del local es una sección más de Parámetros. **[OK]** Plegado dice cuándo abre; se guarda con la barra de todos.
- **[SI]** Las copias de seguridad no son parámetros: tienen su pestaña. **[OK]** Primero cómo andan y «Hacer una copia ahora», después
  Drive y lo guardado; al costado, los avisos y las operaciones. Después lo que se elige y, al lado, lo que ocuparía; los ajustes que se tocan muy poco, plegados.
- **[OK]** Cuánto se guarda la actividad se elige en Actividad.
- **[SI]** Claves de servicios dice solo lo que ayuda a decidir o a hacer algo: una idea por renglón, nada repetido ni obvio, ninguna
  opción que no cambie nada, y a la vista solo el proveedor de IA que se usa (RF-CF-29).

## Precio, ofertas y revisión
- **[OK]** La fórmula del precio es una sola pieza en Vender, Productos y Producto: lista del proveedor (dice
  «vigente» si no hubo pedido), «− X % del último pedido» si lo hubo, con cada descuento si fueron varios: «(10+5+3)» (RF-PR-08),
  + porcentaje, + IVA al final («IVA ya incluido en la lista» si lo trae, RF-PR-15), y el precio por unidad; debajo, el sugerido
  del proveedor si la lista lo trae (RF-PR-09).
- **[OK]** Un producto que nunca se vendió entra sin porcentaje (RF-PR-03): el renglón dice «Elegí el %» y
  el botón de cobrar también, hasta que se elige.
- **[OK]** Las ofertas se ven al armar pedidos (RF-LP-16); Vender y Productos muestran el precio de la fórmula.
- **[OK]** «No vendible» es un ítem con precio simbólico en la lista (exhibidor, muestrario): no aparece al
  vender (RF-LP-14). «Provisorio» es un renglón de remito que no está en ninguna lista (RF-CO-08).
- **[OK]** Una anomalía se resuelve con un toque (RF-AN-02): sus dos caminos se habilitan sin comentario, que es
  opcional («Comentario (opcional)»); sin comentario, queda anotado el camino elegido. Solo «Marcar revisada», cuando
  no hay un camino de un toque, pide el comentario. En pantalla el parser se llama **«lector»**: «Pedir el lector
  nuevo» deja la anomalía abierta con «Lector pedido el 11/12» (RF-LP-02), «El lector nuevo no la reconoce» ofrece
  «Pedir el lector otra vez», y la que se cierra sola dice «Se cerró sola» (RF-LP-04).
- **[OK]** Las acciones de un renglón van como botón directo con su ícono y su nombre al pasar el mouse
  («Cancelar el pedido», «Quitar el acceso»), sin menú «…».
- **[OK]** La configuración (colores, movimiento) se guarda por usuario (RF-CF-01): la misma en la computadora
  y en el celular.
- **[OK]** Reportes: «Costos fijos» son los del negocio (alquiler, sueldos, servicios, impuestos, otros); el costo
  de la mercadería ya está en la ganancia. El avance del inventario usa los mismos números que la pantalla Inventario.

## Requisitos en las pantallas (I)
- **[OK]** Código desconocido (RF-VE-10): al leer un código que no se conoce, el mismo visor de escanear dice
  «No conocemos el código …» y ofrece el buscador; al elegir el producto, el código le queda asociado y se
  sigue (se suma a la venta, se abre en el catálogo o se cuenta). En el panel «Estados»: «Escaneo».
- **[OK]** En el Productos, «Asociar uno» abre el escáner y asocia el código leído a ese producto.
- **[OK]** Cada resultado de búsqueda muestra marca, presentación, proveedor, stock y, si corresponde, la
  marca «Discontinuado» (RF-VE-01), en la computadora y en el celular.
- **[OK]** En Vender, un producto sin pedido ofrece arriba de la fórmula «Aplicar − X % del último pedido a
  PROVEEDOR» (RF-PR-08); aplicado, el paso aparece en la fórmula con «Quitar».
- **[OK]** Debajo de la fórmula se ve el último precio a mano, con la fecha y quién lo cargó (RF-PR-05, RF-PR-10).
- **[OK]** Desde «Productos», «Al pedido de PROVEEDOR» suma el producto al pedido en borrador (RF-LP-15).
- **[OK]** El descuento por cantidad que escribe la lista se muestra tal cual, entre comillas, en «Más datos»
  y en la ficha (RF-LP-13).
- **[OK]** «Ubicación y mínimo» es un solo formulario, igual en la ficha y en Inventario (computadora y celular):
  los dos datos son opcionales (RF-IN-06, RF-IN-07).

## Requisitos en las pantallas (II)
- **[OK]** «Devolver productos» lista los renglones de la venta con cuánto llevó y un contador de cuánto devuelve
  (de entrada, uno del primero); pide el motivo, y «Otro» pide escribirlo (RF-VE-08, CU-10). «Anular» pide el
  mismo motivo. Sin nada para devolver o sin el texto de «Otro», no se puede registrar.
  De una compra en cuenta corriente ya pagada, un aviso dice antes de confirmar cuánto devolver y por qué medio: «Hay que
  devolverle $ 12.000 en efectivo, de lo que ya pagó de esta compra.»; al devolver, cambia con lo que se elige.
  Si cambió antes de confirmar, la ventana sigue abierta y el aviso empieza con «Cambió lo que hay que devolver.»; si cambió
  antes de mandarse, se vuelve a abrir como estaba.
- **[OK]** «Cargar ventas en papel» es una planilla con **todas las ventas anotadas a mano en un día**, no una
  por una. Arriba, el día (campo corto) y «Sacarle una foto al cuaderno». Cada venta es un renglón: producto,
  cantidad, precio anotado por unidad y tres desplegables (cómo pagó, cliente, factura B o A, que sigue al
  cliente). «+» suma otro producto a esa venta, «×» la quita y «Otra venta» suma un renglón. Abajo, cuántas
  ventas son y el total; «Guardar las N ventas» (RF-VE-03, RF-VE-04, RF-VE-05). En la ayuda «?» avisa que
  quedan marcadas «En papel» y anotadas en Anomalías. En el celular cada venta es una tarjeta.
- **[OK]** El cliente se carga y se edita con el mismo formulario: nombre, descripción libre (opcional),
  factura con CUIT y «Puede llevar a cuenta» (RF-CC-01). Sin nombre no se guarda.
- **[OK]** «Anotar un gasto» pide categoría, qué fue, fecha y monto (CU-15).
- **[OK]** Pedidos tiene el estado «Cancelado» con su filtro (RF-CO-06); cancelar mueve el pedido ahí y se
  puede deshacer.
- **[OK]** En el pedido, la oferta muestra su precio y cuándo vence, y el renglón usa ese precio (RF-LP-16).
- **[OK]** Anomalías se filtran por tipo y por fecha (Hoy, Desde ayer, Últimos 7 días); en el celular,
  «Ver revisadas» las suma a la lista (CU-03).
- **[OK]** Ingreso, primera vez en el celular: después de Google se ofrece «Registrar la huella» o «Ahora no»
  (CU-01). El código de la compu, leído con cualquier cámara, abre «Entrar en la compu»: «Poné la huella» sobre el
  navegador, el sistema, la hora y la red de la compu (otra red, en el color de urgente), con la huella pedida en el
  momento; si se cancela, el botón «Poner la huella» (RF-US-02).

## Requisitos en las pantallas (III)
- **[OK]** Parámetros tiene todos los de RF-CF-04, en secciones de nombre corto: recargo o descuento de cada medio de pago (con signo menos
  es descuento), paso de venta de cada unidad (metro, kilo, litro), días para cargar ventas en papel, umbrales
  de avisos (aumento de costo, venta bajo costo, filas sin leer, precio simbólico) y categorías de costos fijos (se
  sacan con la ✕ y se agregan escribiendo). «Actualizar las categorías», en Costos fijos, abre Parámetros en esa sección.
- **[OK]** Reportes: la tarjeta grande alterna entre «Ventas» (el gráfico) y «El negocio» (RF-RE-02): ventas
  por medio de pago, por factura y por quién vendió (si fue más de uno), compras, pagado a proveedores, cobrado a clientes, margen bruto, lo que deben
  los clientes, lo que se debe a proveedores y anomalías abiertas. En el celular, «El negocio» es una tarjeta más.
  Cada recuadro que tiene pantalla propia lleva a ella.
- **[OK]** En el celular, Vender hace lo mismo que la computadora (RNF-06): tocar un renglón abre una hoja con
  la ganancia, la fórmula, el descuento sugerido, «Precio a mano» y «Sacar».
- **[OK]** Pedido: el buscador suma productos de la lista del proveedor del pedido, en la computadora y en el
  celular. En el celular, tocar un renglón abre cantidad, descuentos propios y «Sacar», y «Llega …» abre la fecha.
- **[OK]** En la deuda del cliente, un renglón vendido con precio a mano dice «a mano», y su cuenta muestra el
  precio a mano de ese día más lo que subió el costo del proveedor desde entonces (RF-CC-04).
- **[OK]** En el celular, los renglones de Vender y de Recibir llevan la foto del producto (o la cámara para
  sacarla), como en la computadora (RF-IN-11).
- **[OK]** En Recibir, lo que se compra por caja y se vende por unidad lo dice en el renglón («2 cajas = 20 un.
  al stock») y el total suma unidades (RF-IN-09).

## Requisitos en las pantallas (IV)
- **[OK]** No están, porque no hacen falta en el MVP: «Volver a como viene» (Configuración), «Volver todo a los
  valores iniciales» (Administración), «Subir una foto guardada» (Recibir), la nota de estado de los reportes
  (Sugerencias) y «Vaciar la venta» (Vender).
- **[OK]** Las facturas de proveedores no se tipean: en Mercadería › Facturas se les saca una **foto**, la aplicación
  lee proveedor, número, total y vencimiento, y se revisa lo leído antes de guardar (como el remito en Recibir).
- **[OK]** Recibir compara el precio de la factura con el del pedido (neto de descuento); la anomalía ofrece
  usar el de la factura o dejar el del pedido (RF-CO-09, RF-AN-02). El de lista, sin los descuentos del pedido, también coincide.
- **[OK]** El precio por unidad se muestra al peso; el total se calcula con el precio exacto y se redondea al
  final (RF-PR-06).
- **[OK]** El aviso de precio a mano usa el umbral de Administración (30 %) y avisa para arriba y para abajo
  («−75 % del sugerido: va a Anomalías»), en la computadora y en el celular (RF-PR-10). En los dos se puede
  «Volver al calculado»: en la computadora, también «Quitar» en el renglón; y en «Precio a mano», «Quitar el precio a mano».
- **[OK]** Cuenta corriente sin cliente pide elegirlo («¿A cuenta de quién?», solo los que pueden llevar a
  cuenta, con buscador por nombre). La venta en papel también pide el cliente para cuenta corriente, y la
  factura sigue al cliente. Con un cliente A, la factura dice «Elegida por el cliente».
- **[OK]** El paso de venta de cada unidad sale de Administración (0,5 m, 0,1 kg, 0,5 l).
- **[OK]** Ventas del día y caja: «Abrir la caja» registra la hora y el cambio (RF-VE-13); «Ver otro día»
  pide la fecha (RF-VE-12); «Digital» junta Mercado Pago, transferencia y tarjetas, como el filtro. En el
  celular se filtran las anuladas y se ve lo esperado por medio.
- **[OK]** Pedido: se escanea desde el buscador (RF-US-06); las ofertas aparecen primero en el buscador con
  su precio y vencimiento (RF-LP-16); no se ofrecen discontinuados.
- **[OK]** Los datos de prueba coinciden entre pantallas: hoy es el viernes 11/12; la deuda de Constructora
  Los Álamos es la misma en Clientes, Cliente y Vender; Reportes del día coincide con Ventas del día; el remito
  de ERPA trae solo productos de ERPA.
- **[OK]** En el celular también están: la ficha del producto desde «Productos», «Más datos», historial y
  códigos del producto, sugeridos para contar, corregir cantidades al recibir, «Para pedir» y «Por recibir»,
  cancelar un pedido, los que más deben, gastos recurrentes, desbloquear un cliente, el resumen de la última
  importación, el filtro por tipo de Sugerencias y «Descartar» en Parámetros (RNF-06).
- **[OK]** Se pueden deshacer también: guardar un conteo con diferencia, bloquear o desbloquear un cliente,
  marcar pagada una factura en el celular, anotar una factura o un gasto y confirmar un gasto recurrente (RNF-08).
- **[OK]** «Agregar a la venta» desde «Productos» o el Producto abre Vender (RF-US-07).
- **[OK]** La sección del menú «Inventario» se llama **«Mercadería»** (Inventario, Recepción, Pedidos).
- **[OK]** El catálogo se llama **«Productos»** en el menú y en su título. Planillas no tiene un
  botón para ir a buscar: ya está en el menú.
- **[OK]** «Sacarle una foto al cuaderno» es el botón principal mientras no hay ninguna venta anotada, con «Guardar» apagado; después lo es «Guardar». Llena la planilla con las ventas de la hoja (producto, cantidad,
  precio anotado, medio y cliente). Lo que no se leyó claro queda marcado en rojo («Falta el precio») y no deja
  guardar hasta corregirlo. La foto queda a mano en «La foto» para comparar (RF-VE-05).
- **[OK]** Debajo de cada renglón leído, en letra chica, «En el cuaderno: …» y cómo se eligió su producto: «Para revisar», con «Está
  bien» al lado, o «Como la vez pasada». Sin elegir, los parecidos en renglones para tocar: nombre, marca y proveedor, y el precio a la
  derecha. Se van al elegir uno; vuelven si se borra el buscador. Ningún botón fuerte nuevo (RF-VE-16, RF-VE-17).
- **[OK]** Sigue siendo una ventana sobre Ventas del día: es una tarea de un rato, y al guardar se vuelve a la
  lista con las ventas nuevas.
- **[OK]** Ventas del día y caja conserva «Cerrar la caja» (RF-VE-09).
- **[SI]** **Fechas: toda caja de texto para una fecha abre un calendario** (RF-GE-16), también las que se hagan
  después, y las de un mes, uno de meses. En la venta en papel solo deja elegir hasta 7 días atrás.
  - Se abre al hacer clic o tocar la caja. También se escribe: «15/3/20», «15-3-2020» o «15032020»; el calendario
    va a lo que se escribe, y al salir de la caja queda 15/03/2020 o dice qué está mal.
  - El nombre del mes abre los años (24 juntos), el año sus meses y el mes sus días: una fecha de 2009 se alcanza en
    cuatro toques.
  - La semana empieza el lunes, hoy está marcado, y lo que está fuera de los límites de la caja está apagado.
  - Una fecha fuera de los límites no se toma: la caja vuelve a la que tenía y dice por qué («Tiene que ser hasta el
    16/12/2026.»); en una ventana que se guarda, queda escrita y no se guarda hasta corregirla.
  - Con el teclado: ↓ entra al calendario, las flechas mueven, Re Pág y Av Pág cambian de mes (con Mayús, de año),
    Enter elige, Esc cierra y Tab sigue a la caja siguiente.
  - En el celular se abre en una hoja desde abajo, con su propia caja para escribir: el teclado del celular no lo tapa.
- **[OK]** «Historial de precios» tiene pantalla propia, dentro de Listas: muestra cada importación comparada
  con la anterior del mismo proveedor (RF-LP-07). Está en la aplicación; falta decidir si entra en el MVP.
- **[OK]** El brillo del botón de escanear es suave: una franja ancha y difusa en el tono de la marca.
- **[OK]** La pantalla de reportes de los usuarios se llama **«Sugerencias»**.
  Adentro se sigue eligiendo «Un error» o «Una mejora».
- **[OK]** En Configuración, Animaciones y Colores van cada una en su propia caja, para que se lean como dos
  elecciones distintas.
- **[OK]** Los desplegables abren un menú con el estilo de la aplicación (no la lista del navegador): la opción
  elegida va marcada y se puede usar con el teclado.
- **[OK]** Clientes no tiene «Ver solo los bloqueados»: ya lo hace el filtro «Bloqueados».
- **[OK]** La sección del menú se llama **«Listas de precios»** («Listas» en la barra del celular). Sus pestañas,
  en este orden: **«Planillas»** (la pantalla de subir planillas) y **«Productos»**.
- **[OK]** Al abrir un desplegable (por ejemplo «Más datos»), la pantalla se desplaza sola para que se vea lo que
  se abrió.
- **[OK]** La pantalla y la pestaña de contar el stock se llaman **«Inventario»**, dentro de
  Mercadería.
- **[OK]** El botón del día («Ver otro día») abre directamente el calendario: se toca un día y se ven sus ventas y su caja.
- **[OK]** Las fechas se eligen con un calendario propio, con el estilo de la aplicación: mes con flechas, hoy
  marcado con un anillo, el día elegido lleno, los días que no se pueden elegir apagados, y atajos «Hoy» y
  «Ayer». El campo que siempre tiene una fecha la muestra como «Jue 10/12/2026», y al entrar en él, 10/12/2026.
- **[OK]** **Vender** es la primera opción del menú, en la computadora y en el celular.
- **[OK]** En Vender, tocar el nombre de un producto abre sus datos completos, iguales a los de Productos:
  precio de venta, stock, ganancia, «Cómo sale el precio» y «Más datos», con «Ver la ficha completa»; en la
  computadora, también la cantidad, «Precio a mano» y «Sacar» (RF-TE-40). Si se cambia el % ahí, cambia también en el renglón de la venta.
- **[OK]** Al entrar a la aplicación se abre **Vender** (RF-US-07).
- **[OK]** Vender dice siempre por qué no se puede cobrar. Si un producto nunca se vendió y no tiene % de
  ganancia (RF-PR-03), su precio dice «Sin precio», el renglón explica «Nunca se vendió: elegí la ganancia (← → y
  Enter), o tocá el lápiz para poner el precio a mano» y el botón de cobrar dice «Falta el precio de 1 producto»: en la
  computadora, apretarlo lleva a elegirla (RF-TE-42).
- **[OK]** Cada precio de Vender lleva un lápiz: se ve que se puede cambiar a mano (RF-PR-05).
- **[OK]** En Vender, el panel de cobro muestra **«Cómo sale el total»** con todos los productos de la venta:
  cada uno con su cantidad × precio por unidad y su importe, la suma, el recargo del medio de pago si tiene,
  el redondeo hacia arriba y el total (RF-PR-04, RF-PR-06). Tocando un producto se abre cómo sale su precio
  (los datos del producto), donde también está «Aplicar − X % del último pedido» y «Volver al calculado».
- **[OK]** En la computadora, «Escanear» con **«Usar el celular»** (el conectado): la computadora espera lo que lea. Sin ninguno
  conectado dice «No hay ningún celular conectado», muestra el QR con sus dos pasos y, cuando el celular entra, sigue sola con él (RF-US-06).
- **[SI]** En la computadora, toda foto se saca en la misma ventana (RF-GE-19), que ofrece lo mismo al pie, con **«Usar el celular»** (o
  «Conectar el celular») y «Usar la computadora» para volver (botón suave: el fuerte es «Usar esta foto»). La foto del celular aparece entera donde estaba la cámara, con el mismo
  botón redondo para sacar otra. «Elegir un archivo» está siempre. En el celular, la cámara dice de qué es la foto y, si es
  de un producto, su nombre como subtítulo.
- **[SI]** **El ícono del código de barras se ve como un botón:** con borde y fondo; en el celular, 44 px de alto.
- **[OK]** Cada renglón de Vender y de Productos tiene un botón de **solo ícono** (código de barras) debajo de la foto del
  producto. Con código, borde continuo y el globo «Ver el código»; sin código, borde punteado como la cámara de la foto
  vacía y «Ponerle el código de barras»: sirve para
  aprovechar la venta y guardarle el código de barras a un producto que no lo tenía (RF-VE-10). Lee el código
  (con la cámara o el celular) y lo asocia, con «Deshacer». En el celular está al abrir el renglón.
- **[OK]** En la ventana «Producto» (al tocar el nombre en Vender) y en el detalle de Productos,
  el botón del código va debajo de la foto, del ancho de la foto, con el código al lado; al tocarlo se ve cada código
  con «Quitar el código». No es turquesa porque la acción fuerte de Productos es «Agregar a la venta».
- **[OK]** «Historial» es la tercera pestaña de Listas de precios (Planillas · Productos · Historial).
- **[OK]** Las pestañas van **sin íconos**: con ícono se confundían con los botones.

## Costos de la mercadería y costos fijos
- **[OK]** Se separa el costo de la mercadería de los costos fijos. Las **facturas de proveedores** son una
  pestaña de Mercadería, **«Facturas»** (Inventario · Recepción · Pedidos · Facturas): a pagar, vencidas
  y pagadas, lo que se debe a cada proveedor y «Marcar pagada» en cada renglón (al pagarla pasa a «Pagadas» con la fecha de hoy).
- **[OK]** Al revisar la factura leída se elige «¿Ya está pagada?»: «Todavía no» pide el vencimiento; «Ya está pagada»
  pide el día en que se pagó y la deja en «Pagadas».
- **[OK]** **«Costos fijos»**: alquiler, sueldos, servicios, impuestos
  pagados y otros, con los que se repiten para confirmar, el total por categoría y «Anotar un costo fijo» como
  acción principal. Arriba: este mes, impuestos pagados y lo que falta confirmar.
- **[OK]** En Reportes, «Pagado a proveedores» y «Se debe a proveedores» abren Mercadería › Facturas; «Costos
  fijos» abre Costos fijos.
- **[OK]** En «Anotar un costo fijo», el «?» de la categoría explica para qué sirve: los filtros, el total por
  categoría y los impuestos pagados del mes salen de ahí.

## Textos de los botones
- **[OK]** Todo botón que hace algo dice un **verbo en infinitivo**: «Marcar pagada», «Hacer un pedido», «Agregar un
  cliente», «Empezar otra venta», «Sumar otra venta», «Sumar al pedido de …», «Poner el precio a mano», «Cerrar»
  (en lugar de «Listo»), «Hacerlo después», «Conocer más», «Actualizar llegada (14/12)», «Fotografiar una factura».
  No aplica a las opciones que se eligen (chips, pestañas, segmentados como «Con IVA» o «Factura B»), que nombran
  la opción.

## Qué va en el menú
- **[SI]** A un toque, en el menú, va lo que se usa seguido. Lo que se usa de vez en cuando (claves, roles, ajustes del
  sistema) va adentro de su sección, no en el menú: un menú con todo adentro crece y ahí no se encuentra nada.
- **[SI]** **Dos niveles y nada más:** el menú (a la izquierda; en el celular, abajo) y un solo juego de pestañas, arriba.
  Nunca pestañas adentro de otras pestañas: lo que irían a separar va en la misma pantalla, en secciones con su título y
  una raya. Un tercer nivel, solo si se distingue de las pestañas a simple vista. Los filtros de una lista y las opciones
  de un dato no son un nivel.
- **[SI]** Una sección nueva dice cada cuánto se usa antes de tener una opción en el menú.
- **[SI]** «Administración» es la del sistema informático, no la de las personas. Sus pestañas: Anomalías · Parámetros ·
  Usuarios · Roles · Actividad · Copias de seguridad · Claves de servicios. Procesos y Sugerencias no son tareas de quien
  administra: van en «Más».
- **[SI]** Anomalías es una pestaña de Administración: le interesa a quien administra. Cuántas hay abiertas se ve en la
  pestaña y en «Administración», en el menú. **[OK]** Va primera: es la única que espera que alguien haga algo.
- **[OK]** En el celular, cinco pestañas o más van en renglones de tres.

## Orden de «Más»
- **[SI]** Los ítems de «Más» son ocho y van por cuánto se usan: Clientes, Costos, RRHH, Reportes, Procesos,
  Sugerencias, Administración y Configuración.
- **[OK]** Costos tiene ícono propio (calendario), distinto del de Ventas del día y caja.


## Nombres de las pestañas
- **[OK]** Las pestañas nombran un **contexto**, no una acción: van con sustantivo y nunca con verbo en infinitivo,
  para no confundirse con los botones. Por eso se llaman **«Recepción»**, **«Planillas»** y **«Productos»**. Los botones siguen con verbo (en Pedido, «Recibir mercadería»).
- **[SI]** **Una palabra por idea en los botones que editan:** «Actualizar» pone al día los datos de alguien o de algo (el empleado,
  el comercio, lo que completa el contador); «Cambiar» reemplaza una cosa por otra (el correo, el logo, el proveedor); «Completar»,
  lo que falta y es obligatorio; «Agregar», lo opcional que está vacío.

## Formularios
- **[SI]** **No se abre una ventana para una pregunta que se contesta con un toque:** un sí o no, o una de pocas opciones, va en el mismo
  renglón, con «Deshacer» (RF-GE-17). La ventana queda para un importe, una fecha, varios datos o una explicación que hay que leer antes de elegir.
- **[SI]** Un botón que no puede actuar dice qué falta (RF-GE-14): el principal de una ventana se puede tocar siempre, dice a su lado lo que
  falta o está mal y lleva a la primera caja; cada caja lo dice debajo. En el celular la línea va arriba de los botones. Los
  textos dicen qué hacer: «Ese CUIL no existe: revisá los números.»
- **[SI]** **Un botón apagado siempre dice por qué** (RF-GE-14), con lo que hay que hacer si se puede: «Primero elegí el proveedor.», «No hay
  cambios para guardar.» En la computadora, al pasar el mouse; en el celular, al tocarlo.

## Planillas
- **[OK]** En la computadora hay una sola entrada para importar: la zona de arriba (arrastrar o «Elegir archivo», que
  es la acción fuerte). No hay otro «Importar archivo» al costado. En el celular, que no tiene
  zona para arrastrar, la barra de abajo dice «Importar archivo» y abre el selector de archivos.
- **[OK]** Con la primera planilla, la pantalla deja de estar vacía: aparece la lista y el costado dice «Primera
  importación» (productos nuevos, renglones no leídos), sin comparación porque no hay lista anterior.

- **[SI]** Lo que una planilla pregunta va de a una pregunta por vez, en su pantalla: cada opción es una tarjeta con su valor en grande y de qué columna sale, y un toque
  contesta. Debajo, «Ninguno de estos» y «No sé», comunes; y el pedazo de la planilla, con la fila marcada. Nadie escribe un precio: si está en otra celda, se
  la toca y se confirma. Sin confirmación al final.
- **[OK]** «Sin terminar» va arriba de las listas vigentes, con un botón por planilla que dice lo que hace («Contestar», «Cargar la clave», «Ver por qué»).

## La fila del proveedor en la ficha
- **[OK]** «En la planilla de ERPA» va plegada después de «Cómo sale el precio» y dice la fila al abrirla; abierta de entrada si el precio está en duda. La celda del precio,
  en el fondo suave de la marca con «El precio que usamos». Con el ojo cerrado no muestra nada y dice por qué.
- **[OK]** «Está mal» es el botón rojo suave; abre ahí mismo una línea opcional. «Precio en duda» es una pastilla en el tono de aviso, al lado del producto, en los buscadores,
  la venta y la ficha; nunca apaga un botón.

## La planilla de un proveedor
- **[SI]** Se abre desde Planillas tocando su **nombre**, sin botón «Ver»: el proveedor y el archivo son un solo enlace, el archivo
  con el color de los enlaces; con el mouse encima se subrayan, como los nombres en Vender, y el globo dice «Ver la planilla».
  En el celular, el nombre va en ese color. Si no se puede abrir, es texto común.
- **[SI]** **«Descargar» va en la punta derecha del renglón y se ve como un botón,** con marco; es solo el ícono, porque la palabra no
  entra a 1366 px. En la computadora tiene su propia columna, que no está para quien no puede descargar. Nunca queda cortado: si
  falta lugar, el día pasa abajo del nombre.
- **[SI]** Ocupa toda la pantalla de trabajo: el buscador, las hojas con cuántas filas coinciden y la planilla, con renglones
  parejos, números a la derecha y el encabezado fijo. En la computadora, con los números de fila del archivo.
- **[SI]** Arriba, siempre a la vista y en el tono de aviso, «Precios del proveedor, no de venta» (en el celular, «Precios
  del proveedor»). En los datos de la fila se repite.
- **[SI]** Las coincidencias llevan un fondo ámbar suave; la fila en la que se está, el ámbar lleno y el fondo suave de la
  marca. Se marcan solo en las filas que coinciden.
- **[SI]** Las filas del título de un grupo van en Kanit sobre un fondo apenas hundido; las que no son un producto, en gris.
- **[SI]** Tocar una fila abre el panel del costado, que en el celular es una página: el producto con nuestro precio y
  stock arriba, y la fila completa abajo, en un recuadro hundido aparte.
- **[SI]** En el celular la descripción queda fija a la izquierda, en hasta tres renglones, y se abre ahí: el precio se ve
  sin correr nada. Las hojas son un desplegable.

## Sin internet
- **[SI]** Un corte se ve en la franja de siempre, arriba, en el tono de aviso: «Sin internet: seguí vendiendo. Precios y stock
  de las 10:40.» Con ventas guardadas, la franja lleva el botón «3 ventas guardadas», que abre el panel del costado con
  cada una (hora, productos, medio e importe) y qué hacer si se apaga la compu.
- **[SI]** Cobrar se ve igual que siempre. Lo que no anda en un corte queda apagado y lo dice en su lugar («Necesita internet»).
- **[SI]** Al volver, la franja pasa al verde: «Mandando 2 de 3 ventas…» y «Se guardaron 3 ventas por $ 89.000.»; si algo quedó
  para revisar, con «Ver cuál».
- **[SI]** En «Salir» con ventas sin mandar, la acción principal es «Quedarme».
- **[SI]** El celular dice «Por ahora, solo en la compu.», sin interruptor.

## Recibos de sueldo
Imágenes aprobadas: [referencias/recibos-de-sueldo](referencias/README.md). Los importes del ejemplo no son la referencia: los da el
cálculo.
- **[SI]** Es «RRHH», una opción de «Más», con cuatro pestañas: Recibos, Empleados, Comercio y Escala. Lo que se pagó se
  sigue anotando en Costos. Se abre **con los importes ocultos**; la hoja
  del recibo se difumina entera.
- **[SI]** Historial: buscador, filtros por estado con cuántos hay, y una pastilla por estado. «Falta la firma» va en
  ámbar.
- **[SI]** Cada importe dice abajo de dónde sale. En la computadora, con unidad y base en columnas; en el celular, debajo
  del nombre.
- **[SI]** Al costado (arriba, en el celular), lo que cobra en mano en grande, y el bruto, los descuentos y lo que le cuesta al
  comercio. Debajo, una sola acción fuerte: Pasar a revisar, Aprobar, Emitir o Mandar por correo.
- **[SI]** Lo corregido por el contador va sobre el tono de aviso, con el motivo, y lo calculado tachado al lado.
- **[SI]** Un aviso arriba dice cuántos datos faltan completar y lleva a la lista. Lo propuesto se confirma con un toque.
- **[SI]** El recibo emitido muestra su hoja. «Mandar por correo», «Imprimir» y «Descargar» van juntos; «Anular», aparte y
  abajo de todo.
- **[SI]** Al lado de «Aprobar», y en ningún otro lado: «La aplicación ayuda a calcular; lo que se aprueba lo responde quien
  lo revisa.»
- **[SI]** Con media jornada, la unidad del básico dice «30 días · 24/48 h».
- **[OK]** Cada dato se completa o se cambia en su ventana: qué es, para qué se usa, sus campos y, si ya estaba, «Desde qué mes vale». Un CUIL,
  un CUIT o un día mal escrito lo dice debajo del campo.
- **[OK]** Con más de un mes sin recibos, «Hacer recibos» pregunta de cuál. Con uno solo, «Hacer los de diciembre».
- **[OK]** En el borrador, cada toque de «Qué pasó en el mes» se guarda y recalcula. Una licencia paga no se anota. Los importes que no
  calcula la aplicación van en «Lo que pone el contador», con «No corresponde».
- **[OK]** Al emitir, el último depósito de aportes empieza vacío: la aplicación no lo sabe. Con el día, pregunta «De qué mes es ese
  depósito» y propone el anterior.
- **[OK]** El recibo firmado dice «Firmado el 04/01/2027», con «Sacar la marca». El anulado ofrece «Hacer otro» mientras no haya otro en su lugar.
- **[OK]** La página del empleado (P-30) es una sola tarjeta con letra grande y un solo botón fuerte. Sigue el modo claro u oscuro del celular.
- **[SI]** El Gmail del negocio es una fila más de «Claves de servicios».

## Requisitos en las pantallas (V)
- **[OK]** Los números inventados coinciden entre pantallas: Reportes toma los costos fijos de Costos fijos
  (2.090.800 en el mes, 320.800 en la semana), lo pagado a proveedores de Facturas (1.286.600) y el día de Ventas
  del día. «Vendido hoy» incluye lo vendido a cuenta corriente (299.000); la caja cuenta solo lo cobrado.
- **[OK]** Pedido: cada pedido abre con sus datos (proveedor, fechas, renglones). Estados: Borrador, Enviado,
  Atrasado, **Recibido parcial** (dice qué falta y ofrece «Recibir lo que falta») y Recibido. Una vez enviado,
  no se busca ni se cambia la fecha: se ve la fecha esperada. «Cancelar el pedido» solo mientras se espera.
- **[OK]** Sin acciones repetidas: Producto deja Contar y Dar de baja solo en la tarjeta de stock; Cliente tiene un
  solo Bloquear/Desbloquear arriba; Pedido no repite Recibir en la cabecera; Productos no repite «Asociar uno».
- **[OK]** **Recepción** lee también la factura que vino con la mercadería (número, total y vencimiento) y al
  confirmar pasa sola a **Facturas**. Las que llegan aparte se fotografían desde Facturas.
- **[OK]** En el celular **no hay desplazamiento horizontal**, salvo dentro de una planilla (P-26). La barra de abajo es Listas · Vender · Mercadería · Caja · Más.
- **[OK]** En el celular también están: «Cómo sale el total» al cobrar, lo que se debe a cada proveedor, los costos
  por categoría, la lista, los descuentos y el total con IVA del pedido, las ventas por hora y, en el cliente,
  cómo se descuenta el pago, cuánto era cuando lo llevó y el último pago.
- **[OK]** Productos tiene un filtro por **proveedor**, que se combina con Todos / Sin contar / Sin stock.
- **[OK]** En el detalle del producto, debajo de la foto va el botón para actualizar el código de barras y al
  lado, el **código actual** (o «Sin código de barras»). En las filas de Productos, el botón va debajo de la foto.
- **[OK]** El código de barras se muestra como **texto plano** (sin fondo ni borde, para que no parezca un botón):
  cifras tabulares, los grupos separados (7 798 4567 7799 1) y el primer y el último dígito más suaves, como en el envase.
- **[OK]** En la computadora, al escanear o sacar una foto la ventana pregunta «¿Con qué cámara?»: «Usar el celular» es el botón
  fuerte, con la marca «Conectado», porque va a ser la opción más elegida; «Usar la cámara de la computadora», suave.
- **[OK]** Al tocar «Usar el celular», en el celular se abre la misma hoja Escanear, sobre la pantalla que
  tenga abierta; al leer el código se cierra sola y avisa «Listo: el código llegó a la computadora». Si en la
  computadora se cancela o se vuelve a su cámara, la hoja del celular se cierra.

## Deshacer (RNF-08)
- **[SI]** **«Deshacer» solo donde tiene sentido:** lo ofrecen, en el aviso que las confirma y durante unos
  segundos, las acciones que no se revierten con el mismo control. Los cambios que se vuelven atrás con el mismo
  control (cantidad, porcentaje, precio a mano, animaciones, paleta) no llevan Deshacer. Lo ofrecen:
  guardar en Parámetros (con el horario del local) (vuelven los valores de antes), autorizar un correo, cerrar la caja, guardar ventas en
  papel, cobrar (la venta vuelve a la pantalla), confirmar una recepción (vuelve a revisión), sumar los sugeridos
  de un pedido, agregar a un pedido, dar de baja (vuelven las unidades), guardar ubicación y mínimo, guardar un
  cliente, guardar o borrar la foto de un producto y quitarle un código de barras. Borrar la foto y quitar el
  código, además, preguntan antes («¿Borrar la foto?», «¿Quitar el código?»).

## Cerca de lo que se usa
- **[SI]** Las cosas van cerca de lo que usan. En el panel de cobro de Vender, el orden es: **Total**, **Cómo sale el
  total** (pegado al total), **Factura**, **Cliente**, **Cómo paga** y el botón **Cobrar** (el medio de pago va
  pegado a cobrar). En el celular, la hoja «Cobrar» sigue el mismo orden.

## Proveedores: unos 20
- **[OK]** El negocio trabaja con unos 20 proveedores. Todo filtro o selector de proveedor es **un solo botón**
  («Todos los proveedores ▾» o el nombre elegido) que abre una lista con **buscador** y **alto fijo** (popover en
  la computadora, hoja en el celular): la pantalla no cambia aunque haya 3 o 30. Nada de una fila de chips por
  proveedor. Se usa en Productos (filtro), Historial de precios (filtro), Facturas (al cargar una) y Pedidos
  (Nuevo pedido, con los que tienen borrador o sugeridos primero).

## Volver
- **[OK]** Las pantallas que se abren desde una lista (un pedido, un producto, un cliente) tienen arriba del título
  un botón suave «← Lista» para volver, bien visible. La pestaña de la sección también vuelve a la lista.

## Clientes
- **[OK]** El alta y la edición del cliente permiten subir, de forma **opcional**, una imagen con su **logo**, solo
  para reconocerlo (va después de la descripción: recuadro con la imagen, «Subir una imagen» y la ✕ para sacarla).

## Costos fijos
- **[OK]** Al anotar un costo fijo se puede subir, de forma **opcional**, su factura o comprobante (foto o archivo).
  Se leen los datos (categoría, qué fue, fecha y monto) y se completan solos, con el aviso «Revisá que esté bien»;
  la foto no se guarda (RF-GE-07). Sin comprobante, todo se carga a mano.

## Comentarios
- **[OK]** Todo campo de comentario es un cuadro de varias líneas (3 a la vista), nunca un campo de una sola línea.
