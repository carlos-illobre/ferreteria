# CU-02 — Parámetros (Administración) y preferencias (Configuración)

**Objetivo:** que ningún valor con significado esté fijo en el código y que cada usuario ajuste su experiencia.
**Actores:** cualquier usuario.
**Requisitos:** RF-CF-01, RF-CF-02, RF-CF-03, RF-CF-04, RF-CF-28, RF-CF-16, RF-CF-29, RF-CF-17 (secretos y números de seguridad, ADR-0049;
sus pantallas son las ampliaciones «Secretos desde Administración» y «Todo número se configura en Administración»).
**Dependencias:** CU-01 (blanda: se puede desarrollar con un usuario simulado).

## Flujo — Administración
1. El usuario abre Administración, pestaña **Parámetros**, y ve una sección plegada por módulo, cada una con lo que
   valen hoy sus parámetros. Escribe en el buscador lo que quiere cambiar («recargo», «redondeo») o abre la sección; adentro está
   cada valor y, si es otro, el inicial.
2. Modifica uno o varios y toca «Guardar cambios»; el sistema valida cada rango y los aplica a todos los usuarios. Con
   uno inválido no guarda ninguno: dice cuál es y en qué sección, la abre y lleva a él (RF-GE-14).
   Lo que se escribe mientras se guarda queda, para guardarlo después. Si una parte no se pudo guardar, lo demás queda
   guardado y el aviso dice solo qué falta; «Reintentar» manda lo que se quiso guardar, no lo que se escribió después, y
   «Descartar» u otro «Guardar cambios» quitan ese aviso,
   también si se salió y se volvió a la pantalla. «Reintentar» nunca pone un valor viejo sobre uno guardado después.
3. Los días y horas de atención son una sección más, **Horario del local**, que plegada dice cuándo abre. Se guardan solo los días
   que cambiaron: los que cambió otra persona mientras tanto quedan.

## Flujo — Configuración
1. El usuario abre Configuración, activa o desactiva las animaciones (ahorro de batería) y elige la
   paleta de colores. El modo claro u oscuro se cambia con el sol y la luna de la cabecera, y se guarda igual que las demás preferencias.
   En la computadora puede activar «Letra grande» (RF-CF-28).
2. La preferencia afecta solo a ese usuario y se guarda en el servidor: es la misma en la laptop y en
   el celular.

## Reglas
- Este CU provee el **mecanismo** de parámetros. Cada CU registra los suyos (ver la sección
  "Parámetros" de cada CU); RF-CF-04 es el inventario vigente.
- Solo se exponen los parámetros útiles.
