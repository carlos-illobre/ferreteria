# CU-17 — Sugerencias (errores y mejoras)

**Objetivo:** que avisar un error o pedir una mejora lleve segundos, y que nada de lo avisado se pierda.
**Actores:** cualquier usuario; quien revisa los reportes (permiso «Sugerencias»).
**Requisitos:** RF-EM-01 a RF-EM-08.
**Dependencias:** CU-01 (blanda: usuario que reporta).

## Flujo principal — reportar
1. Desde cualquier pantalla, el usuario toca el botón de reportar (o entra a «Sugerencias» y elige
   nuevo reporte).
2. El formulario se abre con la captura de la pantalla en la que estaba ya adjunta (desde el menú, sin
   captura).
3. Elige **error** o **mejora**, escribe el mensaje y, si quiere, quita la captura o suma otras.
   Si quiere mostrar dónde pasa, toca la captura: se agranda y la marca a mano, con una flecha o con un texto (RF-EM-04).
4. Lo manda. El sistema guarda el reporte con quién, cuándo y desde qué pantalla, en estado **Pendiente**.

## Flujo principal — revisar
1. En «Sugerencias», quien los revisa ve la lista (pendientes primero) con tipo, mensaje, quién, cuándo y
   pantalla de origen; filtra por tipo y estado.
2. Abre un reporte, ve el mensaje y las capturas en grande.
3. Lo marca **Hecho** o **Descartado** (o lo vuelve a **Pendiente**).

## Flujo principal — conversar
1. Quien mandó un reporte entra a «Sugerencias» y ve los suyos; quien los revisa, todos. Los que tienen algo de otra persona sin ver dicen
   «Nuevo» (RF-EM-08).
2. Abre uno, lee los comentarios y escribe el suyo. Puede corregirlo o borrarlo después (RF-EM-05).

## Flujo principal — editar un reporte
1. Quien lo mandó o quien los revisa toca «Editar» y cambia el tipo, el mensaje o las capturas (RF-EM-06).
2. El reporte dice quién lo editó y cuándo; «Ver el original» muestra lo que decía al mandarlo.
- **Otra persona lo editó mientras tanto:** no se guarda; la ventana muestra quién y qué dice ahora, sin perder lo escrito. Guardar de nuevo
  deja lo que se ve ahí.

## Reglas
- El mensaje es obligatorio; las capturas no (hasta 20).
- Reportar nunca interrumpe lo que se estaba haciendo: al mandar, se vuelve a la misma pantalla, igual
  que estaba.
- En el celular la captura es de la pantalla del celular; en la computadora, de la ventana de la aplicación.
