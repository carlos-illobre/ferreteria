# CU-02 — Parámetros (Administración) y preferencias (Configuración)

**Objetivo:** que ningún valor con significado esté fijo en el código y que cada usuario ajuste su experiencia.
**Actores:** cualquier usuario.
**Requisitos:** RF-CF-01, RF-CF-02, RF-CF-03, RF-CF-04, RF-CF-16, RF-CF-17 (secretos y números de seguridad, ADR-0049;
sus pantallas son las ampliaciones «Secretos desde Administración» y «Todo número se configura en Administración»).
**Dependencias:** CU-01 (blanda: se puede desarrollar con un usuario simulado).

## Flujo — Administración
1. El usuario abre Administración y ve los parámetros agrupados por módulo, con su valor actual y su valor inicial.
2. Modifica un valor; el sistema valida el rango y lo aplica a todos los usuarios.

## Flujo — Configuración
1. El usuario abre Configuración, activa o desactiva las animaciones (ahorro de batería) y elige la
   paleta de colores. El modo claro u oscuro se cambia con el sol y la luna de la cabecera, y se guarda igual que las demás preferencias.
2. La preferencia afecta solo a ese usuario y se guarda en el servidor: es la misma en la laptop y en
   el celular.

## Reglas
- Este CU provee el **mecanismo** de parámetros. Cada CU registra los suyos (ver la sección
  "Parámetros" de cada CU); RF-CF-04 es el inventario vigente.
- Solo se exponen los parámetros útiles.
