# ADR-0031 — Ingreso con Google, passkeys y QR; sesiones en la base; dominio DuckDNS

- **Estado:** Aceptado (arquitectura)
- **Fecha:** 2026-12-16
- **Requerimientos relacionados:** RF-US-01, RF-US-02, RF-US-05, CU-01; RNF-16, RNF-19, RNF-24
- **Reemplaza:** ADR-0003 (preliminar)

## Contexto
ADR-0003 fijó la idea: identidad de Google, huella con passkeys, QR para la laptop. Falta el cómo y lo
que agregaron los RNF: en el celular la huella **una vez por día**; en la laptop la sesión queda abierta
**hasta que se apaga la computadora** (RNF-19); quitar un correo cierra sus sesiones (CU-01). El
responsable tiene un subdominio gratuito de **DuckDNS** (RNF-24) y hay que ver si sirve para HTTPS,
Google y passkeys.

## Alternativas consideradas
| Tema | Alternativa | A favor | En contra |
|---|---|---|---|
| Google | **Flujo OIDC con código, en el servidor** (librería `arctic`, MIT) | Ningún script de Google en el cliente; el servidor valida todo | Una redirección a Google y vuelta |
| | Botón de Google (Google Identity Services) | Sin salir de la página | Script de terceros en la pantalla de entrada; depende de FedCM y cookies de terceros |
| | Servicio de identidad (Auth0, Firebase) | Menos código | Otro proveedor y otra cuenta; costo según uso |
| Sesión | **Token al azar en cookie, guardado (con hash) en la base** | Se revoca al instante (CU-01) | Una consulta por pedido (microsegundos en SQLite) |
| | Token firmado (JWT) | Sin consulta | No se puede revocar antes de que venza |
| Passkeys | **SimpleWebAuthn** (MIT) | La más usada; cliente chico, cargado solo al ingresar | Una librería en cada lado |
| Laptop | **QR propio** | La laptop no necesita Bluetooth; usa el lector de la app | Código propio que hay que probar |
| | WebAuthn entre dispositivos (estándar) | Sin código propio | Pide Bluetooth en la laptop |
| Dominio | **Subdominio DuckDNS** | Gratis, ya existe | Servicio gratuito sin garantía; dominio de otro |
| | Dominio propio (unos USD 10–15 por año) | Control total; DNS confiable | Costo y una compra |

**Evaluación de DuckDNS:**
- **HTTPS:** Let's Encrypt funciona (`duckdns.org` está en la lista pública de sufijos, así que cada
  subdominio cuenta como dominio propio para los límites). El proxy lo renueva solo.
- **Passkeys:** el identificador (RP ID) es el subdominio completo (`<nombre>.duckdns.org`); válido por
  la misma lista. Si un día cambia el dominio, las passkeys se vuelven a registrar (se entra con Google).
- **Google:** acepta orígenes y direcciones de vuelta HTTPS en ese subdominio. Con solo los permisos
  básicos (`openid`, `email`) la aplicación no necesita verificación de Google. **A confirmar al
  configurarlo:** si Google exige verificar la propiedad del dominio autorizado, se hace con el registro
  TXT que ofrece DuckDNS; si no alcanza, se compra un dominio.
- **Confiabilidad:** es un servicio gratuito de voluntarios. La IP de Oracle es fija (IP pública
  reservada), así que el registro casi nunca cambia, pero si el DNS de DuckDNS se cae, nadie entra.

## Decisión
1. **Google por flujo OIDC con código** en el servidor; se acepta solo si el correo verificado está en
   la tabla de usuarios autorizados. El primer correo lo carga el script de instalación (ADR-0032).
2. **Sesión:** 32 bytes al azar en una cookie `HttpOnly`, `Secure`, `SameSite=Lax`; en la base, su hash,
   el usuario, el tipo de dispositivo y hasta cuándo vale.
   - **Celular:** la sesión dura 30 días, pero cada día **la primera vez pide la huella** (passkey con
     verificación del usuario) y queda desbloqueada hasta las 23:59.
   - **Laptop:** cookie sin vencimiento (se borra al cerrar Chrome) y, por seguridad, como mucho
     7 días en el servidor.
3. **Passkeys con SimpleWebAuthn:** se registra la huella después del primer ingreso con Google en el
   celular; verificación del usuario obligatoria. La parte del cliente se carga solo en el ingreso.
4. **QR de la laptop:**
   1. la laptop pide un código: un id público (va en el QR) y un secreto que **solo la laptop** conoce;
      vale 60 s y se renueva; el QR se dibuja con `uqr` (MIT, unos KB), cargado solo en el ingreso;
   2. el celular lo lee con el lector de la aplicación (ADR-0035), muestra «¿Entrar en la computadora?»
      y pide la huella;
   3. el servidor liga el código al usuario y avisa a la laptop por su canal (ADR-0030);
   4. la laptop canjea el id + su secreto por la sesión. El código no se puede usar dos veces.
5. **Quitar un correo** borra sus sesiones y sus passkeys.
6. Límite de intentos en las rutas de ingreso.
7. **Dominio:** se usa el subdominio **DuckDNS** en el MVP. Se pasa a un dominio propio (RNF-24 lo
   permite) si Google no lo acepta, si DuckDNS se cae una vez dentro de la ventana de servicio
   (`uptime.window`), o antes de pasar a producción.

## Justificación
- **Seguridad:** sesiones revocables; la huella no sale del celular; el QR no sirve sin el secreto de la
  laptop.
- **Rendimiento y datos:** nada de scripts de terceros; las librerías del ingreso solo se bajan en el
  ingreso.
- **Agentes y KISS:** tres librerías chicas y conocidas; todo en `src/backend/access/` y
  `features/login`.

## Lo que se pierde
- Depender de Google para el primer ingreso de cada dispositivo (ya aceptado en RF-US-01).
- Si se pierde el celular, la laptop entra con Google hasta registrar la huella en el nuevo.
- Riesgo de DuckDNS hasta tener dominio propio.
