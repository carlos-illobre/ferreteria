# Preguntas pendientes

> Documento vivo: cuando una pregunta se responde, se pasa al requerimiento correspondiente y se
> **borra de aquí**. Responder por ID con **SI / OK / NO** o con texto. Entre paréntesis, la
> propuesta del analista. Nada se da por aceptado sin respuesta (Constitución, art. 4).
> «Pantalla aprobada: cambia» quiere decir que hay que mostrar capturas antes de construir (RNF-02).
> Los IDs no se reutilizan (último usado: Q-110).

## Cruce de los ADR con los requerimientos y los casos de uso

- **Q-93 — Errores al cargar, al guardar y sin conexión** (ADR-0028 punto 7, ADR-0036; ningún RF ni
  CU). Qué ve el usuario y qué puede hacer: ¿«Reintentar» a mano o reintento solo? ¿Qué pasa con una
  venta armada si se corta la conexión? (Reintento a mano, con «Reintentar», sin reintentos solos. No
  se pudo guardar: lo cargado queda en pantalla. Sin conexión: aviso fijo arriba; la venta armada
  queda y se cobra cuando vuelve la conexión; si no vuelve, se vende en papel, RF-VE-05.)
  Pantalla aprobada: cambia (estados nuevos en todas).
- **Q-94 — Sesión vencida a mitad de una tarea** (ADR-0028, ADR-0031; CU-01). ¿Qué pasa con lo
  cargado (venta armada, lectura a medio verificar)? (La pantalla queda como está y se pide entrar
  encima: huella en el celular, QR en la compu; no se pierde nada.) Pantalla aprobada: cambia.
- **Q-95 — Duración de las sesiones** (RF-US-05, RNF-19, CU-01 vs ADR-0031). RF-US-05 dice «toda la
  jornada» y RNF-19 «hasta que se apaga la computadora»; ADR-0031 decide: compu, hasta cerrar Chrome y
  como mucho 7 días; celular, huella una vez por día y Google otra vez a los 30 días; QR de 60 s.
  ¿Se alinean RF-US-05, RNF-19 y CU-01 con el ADR? (SI: cerrar Chrome pide el QR otra vez; sin
  bloqueo por inactividad.) Pantalla aprobada: no cambia.
- **Q-96 — Precio cambiado al cobrar** (ADR-0029 punto 6; RF-PR-04, RF-PR-06, CU-09). Si la copia del
  catálogo del dispositivo tenía un precio viejo, el servidor responde con el nuevo. ¿a) se muestra el
  nuevo y se vuelve a tocar Cobrar; b) se cobra el nuevo con un aviso; c) se cobra el viejo? (a: los
  renglones que cambiaron muestran el precio anterior tachado y el total nuevo; los de precio a mano no
  cambian.) Pantalla aprobada: cambia.
- **Q-97 — Primera descarga del catálogo** (ADR-0029 puntos 3 y 4; CU-06). La primera vez (o tras mucho
  sin abrir) cada dispositivo baja 1 a 3 MB. ¿Qué se ve mientras y si se corta? («Preparando los
  productos…» con avance en los buscadores, que buscan al terminar; si se corta, sigue sola al volver
  la conexión o al reabrir. Las actualizaciones de después no muestran nada.) Pantalla aprobada: cambia.
- **Q-98 — Versión nueva que obliga a recargar** (ADR-0036 punto 4, ADR-0041 punto 3; RNF-17). Con la
  respuesta 426 el servidor no acepta ningún pedido de esa versión, así que la venta en curso tampoco se
  puede cobrar. ¿Qué ve el usuario? (Aviso «Hay una versión nueva» con «Actualizar»; la venta armada se
  conserva al recargar. Pasa poco: el servidor acepta también la versión anterior.) Pantalla aprobada:
  cambia.
- **Q-99 — Deshacer: el envío diferido falla** (ADR-0027 puntos 3 y 4; RNF-08). La operación sale 5 s
  después; si falla, el usuario puede estar ya en otra venta. ¿Dónde se entera? (Aviso que no se cierra
  solo, «No se pudo guardar el cobro de $ X», con «Reintentar»; lo pendiente queda en memoria mientras
  la aplicación esté abierta. Cerrar la pestaña manda lo pendiente sin mostrar nada.) Pantalla
  aprobada: cambia (con Q-93).
- **Q-100 — Pedido del parser nuevo: ¿solo o con el botón?** (RF-LP-02, RF-AN-02 vs ADR-0025 punto 3).
  RF-LP-02 dice que el administrador pide el parser a una IA; RF-AN-02 ofrece en la anomalía «pedir el
  parser nuevo» o «descartar la planilla»; ADR-0025 abre el *issue* solo, al quedar pendiente. (El
  *issue* se abre al tocar «Pedir el parser nuevo», así no se pide para una planilla que se descarta;
  la anomalía muestra «Pedido» con la fecha. Al desplegarse el parser, la planilla se importa sola, la
  anomalía se cierra y Planillas la muestra importada; si no la reconoce, la anomalía sigue abierta con
  «El parser nuevo no la reconoce». ADR-0025 y RF-LP-02 se ajustan.) Pantalla aprobada: cambia.
- **Q-101 — Planilla que reconocen dos parsers** (CU-04 y el estado «rechazada» de Planillas; falta en
  RF-AN-03). ¿Se suma a la tabla de RF-AN-03? (OK: se marca revisada con comentario, sin resolución de
  un toque; la corrige el administrador en los parsers.) Pantalla aprobada: no cambia.
- **Q-102 — Lecturas sin confirmar** (ADR-0026 punto 2; CU-10, CU-13, CU-15). La foto de un documento
  sin confirmar ni descartar se borra a los 7 días. ¿Se puede dejar una lectura a medio verificar para
  retomarla, y se avisa antes de borrarla? (No: salir de la pantalla sin confirmar descarta la lectura;
  los 7 días solo limpian las abandonadas, sin aviso.) Pantalla aprobada: no cambia.
- **Q-103 — «Queda guardado» vs fotos borradas** (aplicación aprobada y lineamientos de Costos fijos vs
  ADR-0026, RNF-01 y `vision.md`). Recepción y Costos fijos dicen que el comprobante «queda guardado»;
  ADR-0026 lo borra al confirmar la lectura. ¿a) se borra y cambia el texto; b) se guardan los
  comprobantes y se ajusta ADR-0026 (unos 250 KB por foto)? (a.) Pantalla aprobada: cambia (un texto).
- **Q-104 — Tope de gasto en IA** (RNF-23, ADR-0034 punto 6; RF-CO-02, RF-CO-04, RF-VE-05, RF-CF-04;
  CU-10, CU-13, CU-15). Ningún RF de lectura ni CU lo menciona y el tope falta en la tabla de RF-CF-04.
  (Se suma el tope a RF-CF-04. Al 80 %, el recuadro de la foto avisa «Se usó el 80 % del gasto en IA del
  mes»; al 100 %, dice que este mes las fotos no se leen y abre el formulario para cargar a mano.)
  Pantalla aprobada: cambia.
- **Q-105 — La lectura con IA falla** (ADR-0034 punto 5; mismas pantallas que Q-104). Sin respuesta en
  30 s o el proveedor caído. («No se pudo leer la foto» con «Reintentar», que no se paga dos veces, y
  «Cargar a mano».) Pantalla aprobada: cambia.
- **Q-106 — Cámara bloqueada** (ADR-0035; RF-US-04, RF-VE-01, RF-IN-11). Chrome pide permiso de cámara
  la primera vez. Si se niega, ¿qué se ve? (En la ventana de la cámara, «La cámara está bloqueada» con
  los pasos para habilitarla en Chrome; en la compu, además, «Usar el celular».) Pantalla aprobada:
  cambia.
- **Q-107 — Primer día y último usuario** (RF-US-01, CU-01, ADR-0031, ADR-0032, ADR-0036). CU-01 no
  describe el primer día (instalar la aplicación en cada dispositivo, primer ingreso con Google,
  registrar la huella, autorizar a los demás) ni qué pasa si se quita el propio correo o el último.
  (Se suma a CU-01 un flujo «primer día» corto; la aplicación se instala desde el menú de Chrome, sin
  aviso propio; nadie puede quitar su propio correo, así siempre queda uno.) Pantalla aprobada: cambia
  solo si «Quitar el acceso» se deshabilita en el propio usuario.
- **Q-108 — Descargar la última planilla** (RF-LP-18; ningún CU). (Se suma a CU-04: en Planillas, cada
  proveedor con lista vigente y cada planilla pendiente tiene «Descargar», que baja el archivo tal como
  se subió.) Pantalla aprobada: cambia (ya previsto en RF-LP-18).
- **Q-109 — RF sin caso de uso** (README de casos de uso: «cada RF está en exactamente un CU»). No están
  en ningún CU: RF-US-08, RF-VE-12, RF-VE-13, RF-IN-13, RF-IN-14, RF-CC-07, RF-RE-05 y RF-LP-18 (Q-108);
  CU-03 no tiene el flujo de resolver con un toque (RF-AN-02) y CU-14 da de alta al cliente solo con
  nombre y descripción (RF-CC-01 suma factura A o B, CUIT y «puede llevar a cuenta»). (Se completan los
  CU sin cambiar comportamiento: US-08 → CU-01; VE-12 y VE-13 → CU-10; IN-13 → CU-11; IN-14 → CU-06;
  CC-07 → CU-14; RE-05 → CU-16.) Pantalla aprobada: no cambia.
- **Q-110 — Preferencias por usuario o por dispositivo** (RNF-21, RF-CF-01, RF-CF-04 vs aplicación
  aprobada y lineamientos; ningún ADR lo decide). RNF-21 las guarda en cada dispositivo; la aplicación
  aprobada dice «Se guarda para tu usuario: la encontrás igual en la computadora y en el celular».
  Además Configuración tiene la paleta, que RF-CF-01 no nombra. (Por usuario, en el servidor, como la
  aplicación aprobada; se alinean RNF-21, RF-CF-01 y RF-CF-04, y la arquitectura lo suma a un ADR.)
  Pantalla aprobada: no cambia.
