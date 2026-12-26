# ADR-0036 — PWA con un service worker propio que solo guarda la aplicación

- **Estado:** Aceptado (arquitectura)
- **Fecha:** 2026-12-16
- **Requerimientos relacionados:** RF-GE-03, RF-GE-04; RNF-04, RNF-06, RNF-11, RNF-14, RNF-15, RNF-17

## Contexto
Una sola aplicación web instalable para laptop y celular (RNF-06). La versión nueva se toma **al abrir**,
nunca a mitad de una venta (RNF-17), y no hay modo offline (RNF-15). El funcionamiento sin internet es un
desarrollo aparte después del MVP (`vision.md`) y puede reemplazar este *service worker*. Supuestos
(RNF-20): `time.appStart` < 1,5 s, `data.cellularPerMonth`.

## Alternativas consideradas
| Tema | Alternativa | A favor | En contra |
|---|---|---|---|
| Plataforma | **PWA** | Un solo código; sin tiendas; se actualiza sola | Depende de lo que permite Chrome (alcanza: cámara, passkeys, instalación) |
| | App nativa o híbrida (Capacitor) | Más acceso al hardware | Otra base de código o build; tiendas |
| Service worker | **Propio, de unas 60 líneas** | Se lee entero; hace solo lo necesario | Código propio |
| | Workbox / plugin de Vite | Listo | Configuración y comportamiento implícitos; más de lo necesario |

## Decisión
1. **Manifiesto** con nombre, íconos y `display: standalone`; instalable en el celular y en la laptop.
2. **Service worker propio** (`src/frontend/sw.ts`):
   - guarda en caché los archivos del build (todos con hash en el nombre), con la lista que genera Vite
     (`tools/vite/serviceWorker.ts` la escribe en `sw.js`);
   - **nunca** guarda respuestas de `/api`;
   - las fotos (nombre = hash, ADR-0026) las guarda la caché del navegador con caché permanente; el
     service worker no se mete.
3. **Arranque:** al abrir, el marco se pide a la red **hasta 1 segundo**; si no llegó, si no hay conexión o si el
   servidor está reiniciando, sale de la caché. Los demás archivos del build salen de la caché sin preguntar: su nombre
   cambia con su contenido. Después la pantalla pide sus datos; sin conexión se muestra el estado «sin conexión» de
   ADR-0028 en lugar de la página de error de Chrome.
4. **Actualización** (RNF-17): **lo que se abre es la versión publicada; lo que ya está abierto no cambia.** Si el servidor responde que la
   versión del cliente no es compatible (426, ADR-0041), la aplicación muestra «Hay una versión nueva»
   con «Actualizar»; al tocarlo, guarda la venta en curso en `sessionStorage`, recarga y la recupera
   (RF-GE-04).
   - Qué service worker está a cargo no cambia nada de eso. El nuevo toma el lugar cuando se cierran las páginas, como hace
     el navegador solo. **No se adelanta con `skipWaiting`:** si el cambio cae mientras una página está cargando, Chrome
     deja de pasarle los pedidos al service worker, los archivos guardados no llegan y la página queda en blanco (visto en
     las pruebas, con mala señal). La única excepción es reemplazar a uno de los que abrían primero lo guardado (sus cachés
     se llaman `app-…`): ese retiene la versión vieja mientras quede una página abierta, que en un celular pueden ser días.
   - Se guardan los archivos de 3 versiones (unas pocas más mientras el nuevo espera), para las páginas de ellas que sigan
     abiertas: el servidor ya no los tiene.
   - **Esperan a la red sin límite** dos aperturas que igual la necesitan: la recarga («Actualizar») y el enlace del QR de
     la compu (`/#qr=`, RF-US-02), que una versión anterior puede no conocer. Sin conexión, abren lo guardado.
   - Con mala señal (más de 1 segundo), una apertura puede mostrar la versión anterior; la siguiente ya trae la nueva.
5. **Reemplazable:** hace solo lo que pide el MVP (caché del build e instalación), aislado en
   `src/frontend/sw.ts`, sin que otro código dependa de él. No se invierte en él más allá de eso.

## Justificación
- **Datos y velocidad:** abrir la aplicación baja solo el marco (unos KB) y lo que haya cambiado. La espera de 1 segundo es el
  tope dentro de `time.appStart` (1,5 s); con buena señal es una ida y vuelta.
- **Por qué la red primero y no la caché:** con la caché primero, una página que quedaba abierta retenía la versión
  vieja y el enlace del QR la abría sin saber qué hacer con él.
- **Agentes y KISS:** un archivo que se lee entero; ninguna configuración implícita.
- **RNF-02:** la aplicación cambia en medio de una tarea solo si la versión es incompatible, y sin perder la venta en curso.

## Lo que se pierde
- Abrir la aplicación espera una ida y vuelta a la red (hasta 1 segundo con mala señal).
- Un dispositivo usa la versión vieja en las páginas que ya tenía abiertas, hasta que se vuelven a abrir.
- Un celular que todavía tiene el service worker de una versión con la caché primero abre una vez más lo que tenía: en
  esa apertura se instala el nuevo, y desde la siguiente vale lo de arriba, sin cerrar nada.

## Se revisa si
`time.appStart` pasa su umbral.
