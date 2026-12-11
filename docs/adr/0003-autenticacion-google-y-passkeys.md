# ADR-0003 — Login con Google + passkeys (huella) y login en laptop por QR

- **Estado:** Preliminar (OK): se revisa en el diseño arquitectónico
- **Fecha:** 2026-12-11
- **Requisitos relacionados:** RF-US-01, RF-US-02

## Contexto
El login debe ser exclusivamente con cuentas Google autorizadas por el administrador (lista de
correos). Una vez dentro, se quiere usar la huella del celular, también para entrar en la laptop
escaneando un QR.

## Decisión
1. **Identidad:** Google (OpenID Connect). El sistema solo acepta correos presentes en la tabla de
   usuarios autorizados; el primer administrador se carga en la instalación.
2. **Huella:** se implementa con **passkeys (WebAuthn)**. El sistema nunca ve la huella: el celular la
   verifica localmente y firma un desafío. La passkey se registra solo después de un login Google exitoso.
3. **Login en laptop por QR** (la laptop no tiene lector de huella): la laptop muestra un QR con un
   desafío de un solo uso y vida corta (ej. 60 s). El celular, ya logueado, escanea el QR, pide la
   huella y aprueba; el servidor asocia la sesión de la laptop al usuario del celular.
4. Revocar un correo en la pantalla de usuarios invalida sus sesiones y passkeys.

## Alternativas consideradas
| Alternativa | Pros | Contras |
|---|---|---|
| Usuario y contraseña propios | Simple | Pedido explícito de usar solo Google; más carga para el empleado |
| Solo Google, sin huella | Lo más simple | Reingresar a Google en la laptop compartida es lento |
| Solo flujo cross-device estándar de WebAuthn | Sin desarrollo propio del QR | Requiere Bluetooth en la laptop; menos control |

## Consecuencias
- Hace falta registrar la app en Google Cloud Console (client ID) y dominio con HTTPS.
- Dependencia de Google para el primer login y para recuperar el acceso.
