# CU-22 — Procesos del negocio (diagramas BPMN)

**Objetivo:** que el negocio tenga dibujados sus procesos (vender, pedir a un proveedor, recibir mercadería, cerrar la
caja) con la notación estándar BPMN 2.0, los cambie cuando cambian y los pueda abrir en otros programas.
**Actores:** quien tiene «Ver procesos», «Cambiar procesos» o «Borrar procesos» (RF-PN-12); quien tiene «Parámetros»
o el permiso de los números de seguridad, para los números (RF-PN-13).
**Requisitos:** RF-PN-01 a RF-PN-20; diseño en [ADR-0051](../adr/0051-diagramas-bpmn.md).
**Dependencias:** ninguna dura que falte: CU-19 (permisos) ya está. Blandas: CU-02 (números en Administración), CU-21
(registro de lo hecho) y CU-20 (copias); con valores por defecto y sin registro mientras no estén.

## Flujo principal — crear y dibujar un diagrama (permiso «Cambiar procesos»)
1. El usuario abre **Procesos** (en «Más»). Ve la lista de diagramas: nombre, descripción, «Cambiado por Usuario de
   prueba, ayer 17:25». Sin diagramas: «Todavía no hay diagramas. Dibujá el primer proceso del negocio.»
2. Toca «Nuevo diagrama», escribe el nombre (hasta 80 letras, sin repetir otro) y, si quiere, una descripción (hasta
   300). Se abre el editor con un evento de inicio.
3. Agrega elementos:
   - desde «Agregar» (en la compu, la barra de la izquierda; en el celular, una hoja), eligiendo uno de RF-PN-03 y
     tocando dónde va;
   - o, con un elemento elegido, con los botones que aparecen a su lado: el siguiente (tarea, compuerta, evento de
     fin) queda ubicado y conectado.
4. Escribe el nombre de cada elemento tocándolo dos veces (en la compu, también con la tecla E). Conecta elementos
   arrastrando desde el botón de conectar. Arma participantes y carriles para decir quién hace qué.
5. Deshace o rehace lo que quiera. Acerca, aleja o ajusta el dibujo a la pantalla.
6. Toca «Guardar»: «Listo: se guardó el diagrama.» La lista muestra el cambio, también en las pantallas abiertas de
   los demás.
- **Nombre repetido:** «Ya hay un diagrama con ese nombre.»
- **Sale sin guardar:** «¿Salir sin guardar los cambios?» con «Salir sin guardar» y «Seguir editando».
- **No se pudo guardar** (sin conexión, error): el dibujo queda en pantalla, con el aviso y «Reintentar» (RF-GE-02).
- **Pasa un límite** (RF-PN-13): «El diagrama es demasiado grande: tiene más de 1000 elementos.» o «Se llenó el lugar
  de los diagramas. Borrá diagramas que no uses o pedí que se agrande en Administración.». Lo dibujado queda.

## Flujo — ver un diagrama (permiso «Ver procesos»)
1. En la lista toca un diagrama: se abre el dibujo entero, ajustado a la pantalla, para mover y acercar.
2. Con «Cambiar procesos» ve también «Editar»; con «Borrar procesos», «Borrar».

## Flujo — cambiar un diagrama
1. En un diagrama abierto toca «Editar» y cambia lo que quiera (como en el flujo principal), y «Guardar».
2. «Cambiar nombre» cambia el nombre y la descripción, sin tocar el dibujo.
- **Otra persona guardó antes** (RF-PN-08): «Otra persona guardó este diagrama mientras lo cambiabas.»
  - «Guardar el mío como copia»: crea «<nombre> (copia)» (o «(copia 2)», si ya existe) con lo que está en pantalla y lo
    abre.
  - «Ver cómo quedó»: descarta lo propio y abre lo guardado.
- **Mientras lo mira o lo edita, otra persona lo guarda:** aviso «Usuario de prueba guardó cambios en este diagrama.»;
  el que solo mira ve el dibujo nuevo al momento; el que edita sigue, y al guardar le aparece el caso anterior.
- **Otra persona lo borra:** «Usuario de prueba borró este diagrama.» Quien editaba puede «Guardar el mío como copia».

## Flujo — versiones
1. En un diagrama abierto toca «Versiones»: la lista de las anteriores, la más nueva primero, con cuándo y quién.
2. Abre una para verla. Con «Cambiar procesos», «Volver a esta versión»: se guarda como versión nueva y queda la
   actual entre las anteriores. «Listo: el diagrama volvió a la versión del 12/03, 10:15.»
- Sin versiones anteriores: «Este diagrama todavía no tiene versiones anteriores.»

## Flujo — bajar (permiso «Ver procesos»)
1. En un diagrama abierto toca «Bajar» y elige «Archivo BPMN», «Imagen PNG» o «Imagen SVG».
2. Se baja lo que está en pantalla, con el nombre del diagrama como nombre del archivo y los colores del modo claro.

## Flujo — traer de un archivo (permiso «Cambiar procesos»)
1. En el editor toca «Traer de un archivo» y elige un `.bpmn` o `.xml`.
2. El dibujo del archivo reemplaza el de pantalla (se puede deshacer). Si traía datos de otro programa: «Se quitaron
   datos de otro programa que acá no se usan.»
3. Toca «Guardar»; el servidor lo revisa de nuevo (RF-PN-18).
- Rechazos, sin cambiar lo de pantalla: los de RF-PN-11.
- Para un diagrama nuevo desde un archivo: «Nuevo diagrama» y, en el editor, «Traer de un archivo».

## Flujo — borrar (permiso «Borrar procesos»)
1. En la lista o en el diagrama abierto toca «Borrar». Desaparece al momento: «Se borró el diagrama «Recepción».» con
   «Deshacer» unos segundos (RNF-08).
2. Pasados esos segundos se borra con todas sus versiones; queda en el registro de lo hecho (RF-PN-14).

## Celular (RF-PN-16)
- Lo mismo que en la compu. El editor ocupa la pantalla entera, con «Guardar», «Deshacer» y «Listo» arriba y «Agregar»
  abajo, dejando libre la esquina de la marca de bpmn.io.
- Dos dedos acercan, alejan y mueven el dibujo; un dedo sobre un elemento lo mueve; sobre el fondo, también mueve el
  dibujo.
- Los botones junto al elemento elegido son más grandes. Los atajos de teclado y las ayudas «?» no van.

## Reglas
- El servidor revisa todo lo que llega (RF-PN-18) y guarda solo lo que pasa la revisión.
- Cada guardado es una versión; se guardan las últimas N anteriores (RF-PN-13).
- Lo que se baja se arma en el dispositivo; el servidor no hace imágenes.
- La marca de bpmn.io queda siempre visible (RF-PN-17).

## Anomalías que genera
Ninguna.

## Parámetros
Los cuatro números de RF-PN-13, en Administración.
