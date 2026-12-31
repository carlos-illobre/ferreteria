# CU-17 — Sugerencias (errores y mejoras)

**Objetivo:** que avisar un error o pedir una mejora lleve segundos, y que nada de lo avisado se pierda.
**Actores:** cualquier usuario.
**Requisitos:** RF-EM-01, RF-EM-02, RF-EM-03, RF-EM-04.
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
1. En «Sugerencias», el usuario ve la lista (pendientes primero) con tipo, mensaje, quién, cuándo y
   pantalla de origen; filtra por tipo y estado.
2. Abre un reporte, ve el mensaje y las capturas en grande.
3. Lo marca **Hecho** o **Descartado** (o lo vuelve a **Pendiente**).

## Reglas
- El mensaje es obligatorio; las capturas no.
- Reportar nunca interrumpe lo que se estaba haciendo: al mandar, se vuelve a la misma pantalla, igual
  que estaba.
- En el celular la captura es de la pantalla del celular; en la computadora, de la ventana de la aplicación.
