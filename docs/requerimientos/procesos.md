# PN — Procesos del negocio (diagramas BPMN)

Ampliación pedida por el responsable, de **prioridad media y sin dependencias**: una pantalla para **dibujar, cambiar
y borrar los diagramas de los procesos del negocio** con los elementos estándar de **BPMN 2.0**, hecha como **módulo
aparte**, para que otro proyecto la tome como base. El editor es **propio**: ninguna librería pone su marca en la
pantalla. Caso de uso: [CU-22](../casos-de-uso/CU-22-procesos-del-negocio.md). Diseño:
[ADR-0051](../adr/0051-diagramas-bpmn.md). Lo marcado `[SI?]` u `[OK?]` está pendiente de confirmar.

## Qué hace

- **RF-PN-01** `[SI?]` **Pantalla «Procesos»** (P-22, en «Más»): la lista de los diagramas, con su nombre, su
  descripción, quién lo cambió por última vez y cuándo. Desde ahí se abre un diagrama para verlo y, con su permiso
  (RF-PN-12), se crea, se cambia, se trae de un archivo, se baja y se borra. Sin diagramas, la lista invita a crear el
  primero.
- **RF-PN-02** `[SI]` **Notación estándar:** BPMN 2.0 de OMG (ISO/IEC 19510). Cada elemento tiene la forma de la norma:
  no hay figuras propias. El editor trae **lo básico** (RF-PN-03); lo que la norma tiene además está en ADR-0051, «Lo que
  falta para BPMN 2.0 completo».
- **RF-PN-03** `[SI]` **Elementos** (lo que necesita un comercio chico para dibujar sus procesos):

  | Elemento (nombre en pantalla) | Para qué | Por qué entra |
  |---|---|---|
  | Evento de inicio | Dónde empieza el proceso | Todo proceso empieza en algún lado |
  | Evento de fin | Dónde termina | Muestra cada final posible (vendido, sin stock) |
  | Tarea | Algo que hace alguien | Es el paso de todo proceso |
  | Compuerta exclusiva | Una decisión: se sigue por un solo camino | «¿Hay stock?», «¿Paga con tarjeta?» |
  | Compuerta paralela | Se siguen varios caminos a la vez, y se juntan | Cobrar mientras otro arma el pedido |
  | Flujo de secuencia, con nombre opcional | Qué viene después; en una decisión, «Sí» o «No» | Une los pasos |
  | Participante con carriles | Quién hace cada cosa: un participante (el local) con carriles (Mostrador, Depósito) | Los roles del local |
  | Anotación de texto, unida con una asociación | Una nota al lado de un elemento | Explica sin agregar pasos |

  Un diagrama tiene **un participante con uno o más carriles, o ninguno** (solo el proceso). Las flechas se dibujan
  solas, en ángulo recto, al mover sus extremos.
- **RF-PN-04** `[SI]` **Fuera:**
  - otros tipos de eventos (tiempo, mensaje y los demás), eventos intermedios y de borde;
  - tipos de tarea, subprocesos y actividades de llamada;
  - las otras compuertas;
  - objetos y almacenes de datos;
  - varios participantes y los flujos de mensajes entre ellos;
  - grupos y marcadores de repetición;
  - condiciones en las flechas, más allá del nombre;
  - doblar flechas a mano;
  - participantes verticales y carriles dentro de carriles;
  - colores por elemento, propiedades por elemento y ejecutar los procesos.

## Editar

- **RF-PN-05** `[SI?]` **Editar un diagrama:**
  - agregar elementos, moverlos y conectarlos, y escribirles el nombre;
  - cambiar el tipo entre los parecidos (inicio y fin; compuerta exclusiva y paralela);
  - borrarlos, copiarlos y pegarlos;
  - agregar el elemento siguiente desde el que está elegido, ya conectado y ubicado;
  - agregar, sacar, renombrar y agrandar carriles;
  - acercar, alejar y ajustar a la pantalla;
  - **deshacer y rehacer** todo lo hecho desde que se abrió.
- **RF-PN-06** `[OK?]` **Se guarda a mano**, con «Guardar». Salir con cambios sin guardar pregunta «¿Salir sin
  guardar los cambios?». Si el guardado falla, el dibujo queda en pantalla con «Reintentar» (RF-GE-02). «Actualizar»
  por versión nueva (RF-GE-04) conserva el dibujo sin guardar, como la venta en curso.
- **RF-PN-07** `[OK]` **Versiones:** cada guardado es una versión nueva, y se guardan las últimas N anteriores
  (RF-PN-13). «Versiones» muestra cuándo y quién guardó cada una. Se abre una para verla, y «Volver a esta versión» la
  guarda como versión nueva.
- **RF-PN-08** `[SI]` **Dos personas a la vez:** se guarda solo si nadie guardó ese diagrama desde que se abrió. Si
  alguien lo hizo, aparece «Otra persona guardó este diagrama mientras lo cambiabas.», con dos opciones:
  - «Guardar el mío como copia»: crea otro diagrama, «<nombre> (copia)», con lo que está en pantalla;
  - «Ver cómo quedó»: descarta lo propio.

  No se mezclan cambios. Quien tiene el diagrama abierto ve al momento que otra persona lo guardó o lo borró.
- **RF-PN-09** `[OK]` **Borrar** un diagrama, con «Deshacer» unos segundos (RNF-08, ADR-0027). Se borra con sus
  versiones. No hay papelera.

## Archivos

- **RF-PN-10** `[SI?]` **Bajar** lo que está en pantalla, aunque no esté guardado:
  - como **archivo BPMN 2.0** (`.bpmn`, el XML estándar con el dibujo), que abren otros programas de BPMN;
  - como **imagen**: PNG para mandar por mensaje y SVG para agrandar sin perder calidad, siempre con los colores del
    modo claro y fondo blanco.
- **RF-PN-11** `[SI]` **Traer de un archivo** `.bpmn` o `.xml` de BPMN 2.0, hecho en otro programa. Se carga en el
  editor, en lugar de lo que hay, y se guarda con «Guardar» (antes se puede deshacer). Para traerlo como diagrama
  nuevo, primero se crea y después se trae.
  - **Tareas de otro tipo** (de usuario, manual, de servicio y las demás) se traen como tareas comunes, con el aviso
    «Se trajeron 3 tareas de otro tipo como tareas comunes.».
  - **Datos que acá no se usan** (de otros programas, colores, condiciones, descripciones) se quitan, con el aviso «Se
    quitaron datos de otro programa que acá no se usan.». Las flechas dobladas a mano se conservan hasta que se mueve
    un extremo.
  - Se rechaza, sin cambiar nada:
    - un archivo que no es BPMN 2.0: «Ese archivo no es un diagrama BPMN.»;
    - uno con **elementos que este editor no tiene**: «El archivo tiene elementos que este editor no dibuja: evento de
      tiempo (2), subproceso (1). Sacalos en el otro programa y volvé a traerlo.»;
    - uno con más de un participante, o con carriles dentro de carriles: «El archivo tiene más de un participante.» o
      «El archivo tiene carriles dentro de carriles.»;
    - uno sin el dibujo (solo la lista de elementos): «El archivo no trae el dibujo del diagrama: exportalo de nuevo
      con el dibujo.»;
    - uno roto (referencias a elementos que no están, ids repetidos): «El archivo tiene errores y no se puede abrir.»;
    - uno que pasa los límites (RF-PN-13): «El diagrama es demasiado grande: tiene más de N elementos.» o «…pesa más
      de N KB.».

## Permisos, números y registro

- **RF-PN-12** `[SI]` **Permisos** (RF-US-15), propuestos en [permisos.md](permisos.md); pasan a su tabla cuando la
  construcción los declara:

  | Id | Nombre | Qué deja hacer | Necesita | Rol fijo |
  |---|---|---|---|---|
  | `processes.view` | Ver procesos | Ver los diagramas de los procesos y sus versiones, y bajarlos como archivo o imagen. | — | — |
  | `processes.edit` | Cambiar procesos | Crear diagramas, cambiarlos, traerlos de un archivo, cambiarles el nombre y volver a una versión anterior. | `processes.view` | — |
  | `processes.delete` | Borrar procesos | Borrar diagramas con todas sus versiones. | `processes.view` | — |

  Ninguno pide confirmar (RF-US-29). La lista y un diagrama se piden con `processes.view`, y el aviso en vivo de
  RF-PN-08 llega solo a quien lo tiene.
- **RF-PN-13** `[SI?]` **Números en Administración** (RF-CF-03, en la lista de [RF-CF-04](configuracion.md)), con mínimo y
  máximo fijos en el código:

  | Número | Inicial | Mínimo | Máximo | Tipo |
  |---|---|---|---|---|
  | Tamaño máximo de un diagrama | 512 KB | 64 KB | 1 MB | Seguridad |
  | Elementos máximos de un diagrama | 1000 | 100 | 2000 | Seguridad |
  | Lugar total de los diagramas, con sus versiones | 50 MB | 5 MB | 200 MB | Seguridad |
  | Versiones anteriores que se guardan de cada diagrama | 20 | 0 | 50 | Negocio |

  - Los de seguridad cambian con la regla de los números de seguridad (permiso exclusivo, confirmación y aviso,
    RF-CF-17, [ADR-0049](../adr/0049-secretos-y-numeros-desde-administracion.md)). El de negocio cambia con «Parámetros».
  - Bajar un número no borra nada: rige para lo que se guarde después. Las versiones de más se borran en el guardado
    siguiente de ese diagrama.
  - Con el lugar lleno, guardar dice «Se llenó el lugar de los diagramas. Borrá diagramas que no uses o pedí que se
    agrande en Administración.».
  - Fijos en el código, como formato (RNF-30): el nombre del diagrama hasta 80 letras, su descripción hasta 300, el
    nombre de un elemento o un carril hasta 200 y una anotación hasta 1000.
- **RF-PN-14** `[SI?]` **Registro de lo hecho:** cada diagrama creado, guardado, renombrado, vuelto a una versión o
  borrado queda en la auditoría (CU-21) con quién, qué, cuándo, dónde y por qué (el permiso), y con su nombre en
  palabras («Guardó el diagrama «Recepción»»).
  - El registro no copia el contenido del dibujo: guarda el antes y el después del nombre, la descripción, la versión,
    el tamaño y la huella.
  - El contenido queda en las versiones (RF-PN-07).
- **RF-PN-15** `[SI?]` **Copias de seguridad:** los diagramas y sus versiones viven en la base, así que entran en las
  copias (CU-20) como todo lo demás.

## Celular, aspecto, accesibilidad y seguridad

- **RF-PN-16** `[SI]` **El celular tiene todo** (RNF-06, Constitución 2.1.3): ver, crear, editar, traer, bajar, ver
  versiones y borrar. El editor ocupa la pantalla entera y se maneja con el dedo:
  - dos dedos acercan y alejan;
  - un dedo mueve un elemento o, sobre el fondo, el dibujo;
  - un toque elige;
  - «Agregar» abre una hoja con los elementos de RF-PN-03;
  - junto al elegido aparecen botones grandes para agregar el siguiente ya conectado, cambiar el tipo, escribir el
    nombre y borrar.
- **RF-PN-17** `[SI?]` **Aspecto:** el editor y el visor siguen la aplicación aprobada:
  - su letra, la paleta elegida y el modo claro u oscuro, que cambian al momento sin cerrar el diagrama;
  - los botones de alrededor (guardar, deshacer, acercar, agregar, bajar) son los de la aplicación;
  - en la pantalla no hay marcas ni logos de terceros.
- **RF-PN-18** `[OK?]` **Teclado y lector de pantalla** (compu):
  - Tab recorre los elementos en el orden del proceso;
  - las flechas mueven el elegido, Enter escribe su nombre y Supr lo borra;
  - con una letra se agrega el siguiente;
  - cada elemento se anuncia con su tipo, su nombre, su carril y lo que viene después («Tarea «Cobrar», en Mostrador;
    sigue: Evento de fin «Vendido»»).
- **RF-PN-19** `[SI?]` **Lo que llega se revisa en el servidor**, que es quien decide (no alcanza con la pantalla):
  - el tamaño, antes de leerlo;
  - que no haya declaraciones `DOCTYPE` ni entidades (así un archivo no puede pedir otros archivos del servidor ni
    multiplicarse al leerse);
  - que sea BPMN 2.0, que tenga solo los elementos de RF-PN-03, con su dibujo, y que esté dentro de los límites de
    RF-PN-13.
  - Se guarda la versión que el servidor vuelve a escribir, sin lo que no usa.
  - El texto de los nombres se muestra siempre como texto, nunca como código.
  - Las imágenes se arman en el dispositivo al bajarlas: el servidor no guarda ni sirve imágenes de diagramas.

## Para quien construye

- **RF-PN-20** `[SI?]` **Módulo reutilizable** `src/modules/bpmn/`, como el de roles (ADR-0047): no sabe nada de
  Ferrebress, y otro proyecto lo copia leyendo solo su carpeta y su README.
  - Trae sus tablas, sus migraciones, la lectura y escritura del XML, las operaciones del servidor, el editor y el
    visor (sin las pantallas de alrededor), sus pruebas y sus archivos de prueba.
  - La aplicación le da los permisos, los números, el aspecto (variables CSS) y los textos.
- **RF-PN-21** `[SI?]` **No pesa en el resto de la aplicación:** el editor se carga solo al abrir un diagrama, y la
  primera carga sigue bajo su límite (RNF-12). Supuestos medidos (en la tabla de RNF-20, [no-funcionales.md](no-funcionales.md)):
  - `js.bpmnEditor`: el archivo del editor pesa < 40 KB gzip (`pnpm size`);
  - `bpmn.checkMs`: revisar un diagrama de 512 KB en el servidor tarda < 50 ms; se revisa el diseño si pasa de 200 ms.
