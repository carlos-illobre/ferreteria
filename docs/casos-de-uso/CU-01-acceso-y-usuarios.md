# CU-01 — Acceso y usuarios

**Objetivo:** que solo las personas autorizadas entren al sistema, rápido y sin contraseñas.
**Actores:** cualquier usuario; administrador (autorizar correos).
**Requisitos:** RF-US-01, RF-US-02, RF-US-03, RF-US-05.
**Dependencias:** ninguna.

## Flujo principal — entrar en el celular
1. El usuario abre el sistema y elige "Continuar con Google".
2. El sistema verifica que el correo esté autorizado; si no, rechaza el acceso.
3. La primera vez, ofrece registrar la huella; las siguientes, la pide para entrar.

## Flujo principal — entrar en la laptop
1. La pantalla de login muestra un QR de un solo uso que se renueva periódicamente.
2. El usuario lo escanea con el celular (ya logueado) y pone la huella.
3. La laptop queda logueada con ese usuario durante toda la jornada, sin bloqueo por inactividad.
- Alternativa: "Continuar con Google" también en la laptop.

## Flujo — autorizar usuarios
1. El correo del primer administrador se carga al instalar.
2. El administrador agrega o quita correos autorizados. Quitar un correo cierra sus sesiones.

## Reglas
- MVP: todos los usuarios pueden ver y hacer todo (sin roles).
