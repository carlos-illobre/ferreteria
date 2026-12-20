# PN — Procesos del negocio (diagramas BPMN)

Ampliación pedida por el responsable, de **prioridad media y sin dependencias**: una pantalla para **dibujar, cambiar
y borrar los diagramas de los procesos del negocio** con los elementos estándar de **BPMN 2.0**, hecha como **módulo
aparte**, para que otro proyecto la tome como base. Caso de uso: [CU-22](../casos-de-uso/CU-22-procesos-del-negocio.md).
Diseño: [ADR-0051](../adr/0051-diagramas-bpmn.md) (propuesto). Todo está pendiente de confirmar (`[SI?]`, `[OK?]`).

## Qué hace

- **RF-PN-01** `[SI?]` **Pantalla «Procesos»** (en «Más»): la lista de los diagramas, con su nombre, su descripción,
  quién lo cambió por última vez y cuándo. Desde ahí se abre un diagrama para verlo y, con su permiso (RF-PN-12), se
  crea, se cambia, se trae de un archivo, se baja y se borra. Sin diagramas, la lista invita a crear el primero.
- **RF-PN-02** `[SI?]` **Notación estándar:** BPMN 2.0 de OMG (ISO/IEC 19510), diagramas de procesos y de
  colaboración (participantes que se mandan mensajes). La forma de cada elemento es la de la norma: no hay figuras
  propias.
- **RF-PN-03** `[OK?]` **Elementos que se ofrecen a la vista** (los que usa un comercio chico; es la clase
  «descriptiva» de la norma):

  | Elemento (nombre en pantalla) | Para qué, en palabras simples |
  |---|---|
  | Evento de inicio | Dónde empieza el proceso |
  | Evento de fin | Dónde termina |
  | Tarea | Algo que hace alguien |
  | Subproceso | Varias tareas juntas, que se abren aparte |
  | Compuerta exclusiva | Una decisión: se sigue por un solo camino |
  | Compuerta paralela | Se siguen todos los caminos a la vez |
  | Participante y carril | Quién hace cada cosa (el local, un proveedor; el mostrador, el depósito) |
  | Flujo de secuencia | Qué viene después |
  | Flujo de mensajes | Lo que se mandan dos participantes (un pedido, una factura) |
  | Objeto de datos y almacén de datos | Un papel o un archivo; dónde se guarda |
  | Anotación de texto y grupo | Notas y marcos para explicar |

  Los demás elementos de los procesos de la norma (eventos intermedios y de borde de mensaje, tiempo, señal, error y
  otros; tareas de usuario, manual, de servicio y otras; compuertas inclusiva, basada en eventos y compleja;
  subprocesos de evento y de transacción; actividad de llamada) se eligen con **«Cambiar tipo»** sobre un elemento ya
  puesto, y se muestran bien si vienen en un archivo.
- **RF-PN-04** `[SI?]` **Fuera:** diagramas de coreografía y de conversación; ejecutar los procesos (no hay motor);
  simulación; propiedades técnicas de cada elemento (solo se escribe su nombre); colores elegidos por elemento.

## Editar

- **RF-PN-05** `[SI?]` **Editar un diagrama:** agregar elementos, moverlos, conectarlos, cambiarles el tamaño,
  escribirles el nombre, cambiarles el tipo, borrarlos, copiarlos y pegarlos; agregar el elemento siguiente desde el
  que está elegido, ya conectado y ubicado; acercar, alejar y ajustar a la pantalla; **deshacer y rehacer** todo lo
  hecho desde que se abrió. En la compu, también con el teclado (atajos estándar del editor).
- **RF-PN-06** `[OK?]` **Se guarda a mano**, con «Guardar». Salir con cambios sin guardar pregunta «¿Salir sin
  guardar los cambios?». Si el guardado falla, el dibujo queda en pantalla con «Reintentar» (RF-GE-02). «Actualizar»
  por versión nueva (RF-GE-04) conserva el dibujo sin guardar, como la venta en curso.
- **RF-PN-07** `[OK?]` **Versiones:** cada guardado es una versión nueva. Se guardan las últimas N anteriores
  (RF-PN-13). «Versiones» muestra cuándo y quién guardó cada una; se abre una para verla y «Volver a esta versión» la
  guarda como versión nueva (la actual pasa a ser anterior).
- **RF-PN-08** `[SI?]` **Dos personas a la vez:** se guarda solo si nadie guardó ese diagrama desde que se abrió. Si
  alguien lo hizo: «Otra persona guardó este diagrama mientras lo cambiabas.», con «Guardar el mío como copia» (crea
  otro diagrama, «<nombre> (copia)», con lo que está en pantalla) y «Ver cómo quedó» (descarta lo propio). No se
  mezclan cambios. Quien tiene el diagrama abierto ve al momento que otra persona lo guardó o lo borró.
- **RF-PN-09** `[OK?]` **Borrar** un diagrama, con «Deshacer» unos segundos (RNF-08, ADR-0027). Se borra con sus
  versiones. No hay papelera.

## Archivos

- **RF-PN-10** `[SI?]` **Bajar:** el diagrama como **archivo BPMN 2.0** (`.bpmn`, el XML estándar con el dibujo), que
  abren otros programas de BPMN; y como **imagen** (PNG para mandar por mensaje y SVG para agrandar sin perder
  calidad), siempre con los colores del modo claro y fondo blanco. Se baja lo que está en pantalla, aunque no esté
  guardado.
- **RF-PN-11** `[SI?]` **Traer de un archivo** `.bpmn` o `.xml` de BPMN 2.0, hecho en otro programa. Se carga en el
  editor, en lugar de lo que hay, y se guarda con «Guardar» (antes se puede deshacer). Para traerlo como diagrama
  nuevo, primero se crea y después se trae. Se rechaza, sin cambiar nada:
  - un archivo que no es BPMN 2.0: «Ese archivo no es un diagrama BPMN.»;
  - uno sin el dibujo (solo la lista de elementos): «El archivo no trae el dibujo del diagrama: exportalo de nuevo con
    el dibujo.»;
  - uno roto (referencias a elementos que no están, ids repetidos): «El archivo tiene errores y no se puede abrir.»;
  - uno que pasa los límites (RF-PN-13): «El diagrama es demasiado grande: tiene más de N elementos.» o «…pesa más de
    N KB.».
  Lo que no es BPMN estándar (datos propios de otros programas, colores) **se quita**, con el aviso «Se quitaron datos
  de otro programa que acá no se usan.».

## Permisos, números y registro

- **RF-PN-12** `[SI?]` **Permisos** (RF-US-15; pasan a [permisos.md](permisos.md), en el grupo «Procesos», cuando la
  construcción los declara):

  | Id | Nombre | Qué deja hacer | Necesita | Rol fijo |
  |---|---|---|---|---|
  | `processes.view` | Ver procesos | Ver los diagramas de los procesos y sus versiones, y bajarlos como archivo o imagen. | — | — |
  | `processes.edit` | Cambiar procesos | Crear diagramas, cambiarlos, traerlos de un archivo, cambiarles el nombre y volver a una versión anterior. | `processes.view` | — |
  | `processes.delete` | Borrar procesos | Borrar diagramas con todas sus versiones. | `processes.view` | — |

  Ninguno pide confirmar (RF-US-29). Lo que comparten: la lista y un diagrama se piden con `processes.view`; el aviso
  en vivo de RF-PN-08 llega solo a quien tiene `processes.view`.
- **RF-PN-13** `[SI?]` **Números en Administración** (RF-CF-03; se suman a RF-CF-04 en la construcción), con mínimo y
  máximo fijos en el código:

  | Número | Inicial | Mínimo | Máximo | Tipo |
  |---|---|---|---|---|
  | Tamaño máximo de un diagrama | 512 KB | 64 KB | 1 MB | Seguridad |
  | Elementos máximos de un diagrama | 1000 | 100 | 2000 | Seguridad |
  | Lugar total de los diagramas, con sus versiones | 50 MB | 5 MB | 200 MB | Seguridad |
  | Versiones anteriores que se guardan de cada diagrama | 20 | 0 | 50 | Negocio |

  Los de seguridad cambian con la regla de los números de seguridad (permiso exclusivo, confirmación y aviso, ADR-0049,
  propuesto); el de negocio, con «Parámetros». Bajar un número no borra nada: rige para lo que se guarde después (las
  versiones de más se borran en el guardado siguiente de ese diagrama). Con el lugar lleno, guardar dice «Se llenó el
  lugar de los diagramas. Borrá diagramas que no uses o pedí que se agrande en Administración.». Fijos en el código,
  como formato (RNF-30): nombre hasta 80 letras, descripción hasta 300.
- **RF-PN-14** `[SI?]` **Registro de lo hecho:** cada diagrama creado, guardado, renombrado, vuelto a una versión o
  borrado queda en la auditoría (CU-21) con quién, qué, cuándo, dónde y por qué (el permiso). El contenido del dibujo
  no se copia al registro: queda qué versión se guardó, su tamaño y su huella, y el contenido está en las versiones
  (RF-PN-07).
- **RF-PN-15** `[SI?]` **Copias de seguridad:** los diagramas y sus versiones viven en la base, así que entran en las
  copias (CU-20) como todo lo demás.

## Celular, aspecto y seguridad

- **RF-PN-16** `[SI?]` **El celular tiene todo** (RNF-06, Constitución 2.1.3): ver, crear, editar, traer, bajar, ver
  versiones y borrar. El editor ocupa la pantalla entera y se maneja con el dedo: dos dedos para acercar, alejar y
  mover el dibujo; un toque para elegir; «Agregar» abre una hoja con los elementos de RF-PN-03; sobre el elegido, los
  botones para agregar el siguiente ya conectado, cambiar el tipo, escribir el nombre y borrar, más grandes que en la
  compu. Se recomienda girar el celular para diagramas anchos, sin obligar.
- **RF-PN-17** `[SI?]` **Aspecto:** el editor y el visor siguen la aplicación aprobada: su letra, la paleta elegida y
  el modo claro u oscuro, que cambian al momento sin cerrar el diagrama. Los botones de alrededor (guardar, deshacer,
  acercar, agregar, bajar) son los de la aplicación. La marca de la librería (el logo de bpmn.io, abajo a la derecha
  del dibujo) **queda siempre visible** y nada la tapa: lo pide su licencia (ADR-0051).
- **RF-PN-18** `[SI?]` **Lo que llega se revisa en el servidor**, que es quien decide (no alcanza con la pantalla): el
  tamaño antes de leerlo; nada de declaraciones `DOCTYPE` ni entidades (así un archivo no puede pedir otros archivos
  del servidor ni multiplicarse al leerse); que sea BPMN 2.0 válido, con su dibujo, y dentro de los límites de
  RF-PN-13. Se guarda la versión que el servidor vuelve a escribir, sin lo que no es BPMN estándar. El texto de los
  nombres se muestra siempre como texto, nunca como código. Las imágenes se arman en el dispositivo al bajarlas: el
  servidor no guarda ni sirve imágenes de diagramas.

## Para quien construye

- **RF-PN-19** `[SI?]` **Módulo reutilizable** `src/modules/bpmn/`, como el de roles (ADR-0047): no sabe nada de
  Ferrebress, y otro proyecto lo copia leyendo solo su carpeta y su README. Trae sus tablas, sus migraciones, la
  revisión de los archivos, las operaciones del servidor, el editor y el visor para el navegador (sin pantallas), sus
  pruebas y sus archivos de prueba. La aplicación le da los permisos, los números, el aspecto y los textos.
- **RF-PN-20** `[SI?]` **No pesa en el resto de la aplicación:** el editor se carga solo al abrir un diagrama; la
  primera carga sigue bajo su límite (RNF-12). Supuesto medido nuevo (RNF-20; se suma a su tabla en la construcción)
  `bpmn.checkMs`: revisar un diagrama en el servidor tarda < 100 ms para uno de 512 KB; revisar el diseño si pasa de
  300 ms.
