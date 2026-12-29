# CU-01 — Acceso y usuarios

**Objetivo:** que solo las personas autorizadas entren al sistema, rápido y sin contraseñas.
**Actores:** cualquier usuario; para autorizar correos, quien tiene el permiso «Autorizar correos» (CU-19).
**Requisitos:** RF-US-01, RF-US-02, RF-US-05, RF-US-07, RF-US-08, RF-US-09, RF-US-10, RF-US-11, RF-US-12, RF-US-13, RF-US-14.
**Dependencias:** ninguna.

## Dónde está el ingreso
El ingreso es la dirección del sistema (`https://<dominio>/`). En la compu, si ya hay sesión, pasa directo a Vender
(RF-US-07); en el celular se queda en el ingreso, desde donde el celular con sesión lee el código de la compu.

## Flujo principal — entrar en el celular
1. El usuario abre el sistema y elige "Continuar con Google".
2. El sistema verifica que el correo esté autorizado; si no, rechaza el acceso.
3. La primera vez, ofrece registrar la huella (justo después de entrar con Google, RF-US-33); después la pide la primera vez de cada día. A los 30
   días se entra otra vez con Google.

## Flujo principal — entrar en la laptop
1. La pantalla de login muestra un QR de un solo uso que vale 60 s y se renueva solo.
2. El usuario le apunta con cualquier cámara del celular. Se abre Ferrebress, que muestra qué compu lo pidió (navegador,
   sistema, hora y si está en su misma red) y pide la huella en el momento, haya o no una sesión en ese celular.
3. Con esa misma huella entran los dos: el celular queda en su primera pantalla (RF-US-07), y la laptop, logueada con ese usuario hasta que se cierra Chrome (como mucho 7 días), sin
   bloqueo por inactividad.
- Alternativa: "Continuar con Google" también en la laptop.
- El celular también lee el código con «Escanear código QR» de Ferrebress, en el ingreso o en «Más». El código con el
  que una compu ya abierta pide confirmar un cambio de poder (RF-US-29, CU-19) se lee igual, pero antes de la huella
  pregunta si el cambio es suyo.
- Si el celular no tiene huella, primero entra con Google (si no hay sesión) y la registra. Después sigue con la misma
  compu; si el código venció, pide escanear de nuevo.
- Con «Cancelar», sin huella válida, o con la de una cuenta que ya no está autorizada, no entra
  ninguno de los dos; con el código vencido o ya usado, tampoco, y el celular lo dice.
- Si en el celular está la sesión de otra persona, entra solo la laptop, con la cuenta de quien puso la huella.

## Flujo — autorizar usuarios
1. El correo del primer usuario se carga al instalar.
2. Quien tiene el permiso «Autorizar correos» agrega o quita correos autorizados; quitar el de alguien con un rol fijo
   pide «Quitar cuentas con rol fijo», exclusivo del SuperAdministrador. Un correo nuevo entra sin roles (CU-19).
   Al agregar, «@gmail.com» ya está puesto, y un dominio común mal tipeado trae un consejo (RF-US-34).
   Quitar un correo pregunta antes (RF-US-35), cierra sus sesiones, borra sus huellas y sus preferencias (colores, animaciones y atajos) y le
   quita sus roles; cada dispositivo de esa cuenta borra lo que guardaba y vuelve al ingreso (RF-US-31). Nadie puede
   quitar su propio correo.

## Flujo — primer día
1. El responsable instala el sistema con el correo del primer usuario (lo escribe dos veces), que tiene los roles
   SuperAdministrador y Administrador (RF-US-21), y después carga el mismo correo en `OWNER_EMAIL`, el ancla
   (RF-US-30). El correo de Privacidad es aparte y no da ningún rol: sale de `CONTACT_EMAIL` al instalar y después se cambia en
   Administración, «Datos públicos» (RF-CF-16).
2. En cada dispositivo se instala la aplicación desde el menú de Chrome (la aplicación no lo ofrece).
3. El primer usuario entra en el celular con Google y registra la huella; después entra en la laptop
   con el QR. Si empezó por la compu con Google, el primer cambio de poder le dice cómo registrar la huella (RF-US-29).
4. Autoriza los correos de los demás, que entran igual, y les da sus roles (CU-19).

## Flujo alternativo — sesión vencida a mitad de una tarea
La pantalla queda como está y se pide entrar encima (huella en el celular, QR en la laptop); lo cargado
no se pierde.

## Flujo — consultar la privacidad
1. Desde el ingreso, sin entrar, la persona toca «Privacidad» (en la compu, al pie de la tarjeta; en el celular, al
   final de «Conocer más»).
2. El sistema muestra qué datos guarda y para qué, y a quién pedir verlos o borrarlos (RF-US-13).
3. «Volver al ingreso» vuelve a la pantalla de ingreso.

## Flujo — probar la demo
1. Desde el ingreso, la persona toca «Probar la demo» (junto a «Privacidad»; solo si la dirección de la demo está
   fijada) y llega al ingreso de la demo pública, con datos inventados (RF-US-14).
2. Toca «Continuar con Google» (o la huella en el celular) y entra a Vender sin que se le pida ninguna cuenta.
3. Recorre la aplicación; la banda de arriba recuerda que nada se guarda. «Empezar de nuevo» borra lo que la demo
   guardó en el navegador y vuelve al ingreso de la demo.

## Reglas
- Lo que cada usuario puede ver y hacer lo deciden sus roles (CU-19).
- El ingreso no ofrece manual de usuario.
