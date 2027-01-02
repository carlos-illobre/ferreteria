# ADR-0036 — PWA con un service worker propio que solo guarda la aplicación

- **Estado:** Aceptado (arquitectura)
- **Fecha:** 2026-12-16
- **Requerimientos relacionados:** RF-GE-03, RF-GE-04; RNF-04, RNF-06, RNF-11, RNF-14, RNF-15, RNF-17, RNF-29; RF-AN-05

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
| Service worker | **Propio, de unas 100 líneas** | Se lee entero; hace solo lo necesario | Código propio |
| | Workbox / plugin de Vite | Listo | Configuración y comportamiento implícitos; más de lo necesario |

## Decisión
1. **Manifiesto** con nombre, íconos y `display: standalone`; instalable en el celular y en la laptop.
2. **Service worker propio** (`src/frontend/sw.ts`):
   - guarda en caché los archivos del build (todos con hash en el nombre), con la lista que genera Vite
     (`tools/vite/serviceWorker.ts` la escribe en `sw.js`, con el SHA-256 y el tipo de cada uno);
   - **nada guardado se sirve sin revisar** que sea lo publicado (punto 6);
   - **nunca** guarda respuestas de `/api`, ni toca la página con que un empleado abre su recibo (`/recibo`, ADR-0063);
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
     las pruebas, con mala señal). La única excepción es reemplazar a uno de los que sirven lo guardado sin revisarlo (sus
     cachés no se llaman `checked-…`): si no, seguiría a cargo mientras quede una página abierta, que en un celular pueden
     ser días.
   - Cada service worker usa solo su caché, y al tomar el lugar borra las anteriores. Una página de otra versión le pide a la
     red los archivos que él no conoce: el servidor ya no los tiene, pero el navegador sí, en su propia caché (se guardan un
     año, ADR-0041 §5), que ninguna página puede escribir.
   - **Esperan a la red sin límite** dos aperturas que igual la necesitan: la recarga («Actualizar») y el enlace del QR de
     la compu (`/#qr=`, RF-US-02), que una versión anterior puede no conocer. Sin conexión, abren lo guardado.
   - Con mala señal (más de 1 segundo), una apertura puede mostrar la versión anterior; la siguiente ya trae la nueva.
5. **Reemplazable:** hace solo lo que pide el MVP (caché del build e instalación), aislado en
   `src/frontend/sw.ts`, sin que otro código dependa de él. No se invierte en él más allá de eso.
6. **Lo guardado se revisa cada vez que se sirve.** La caché del service worker la puede escribir cualquiera que use ese
   navegador, desde la consola, y lo que hay en ella se vuelve código en la página de la próxima persona, dueño incluido.
   - **Los bytes:** el service worker calcula el SHA-256 de lo guardado y lo compara con el del build, que viaja dentro de
     `sw.js`: el navegador lo baja directo del sitio y ninguna página lo puede cambiar. Vale para todos los archivos,
     `index.html` incluido. Se revisan los mismos bytes que se responden, en cada pedido: revisados una sola vez, se podrían
     cambiar un momento después.
   - **Los encabezados y el tipo** no salen de la caché: los pone el service worker, para la página los mismos del sitio (la
     CSP entre ellos: `src/shared/security/siteHeaders.ts`, los mismos que manda el servidor, ADR-0068 §1). La excepción son
     los scripts que el navegador bajó de su propia dirección y con su tipo, que se responden como se guardaron: rehechos, el
     navegador los compila de nuevo en cada apertura. Con los bytes revisados, ningún otro encabezado cambia lo que hacen.
   - **Si no coincide o falta**, se pide a la red. Sin red no se sirve nunca: la aplicación no abre. Lo que llega de la red
     también tiene que coincidir (`integrity`), al instalarse y después; si no coincide, se pide una sola vez más sin pasar
     por la caché del navegador, que puede tener guardado por un año un archivo equivocado.
   - **Se repone solo al abrir con conexión:** la página que se abre viene de la red, así que la guardada se revisa aparte en
     cada apertura, cuando la respuesta ya salió: la apertura no la espera. Si esa página o cualquier otro archivo está mal,
     se revisan todos y se vuelven a guardar los que hagan falta, también los que ninguna pantalla pidió: así la próxima
     apertura sin conexión funciona. Si ya se publicó otra versión, los repone el service worker nuevo al instalarse.
   - **Lo que no está en la lista** (de otra versión, o puesto por alguien) no sale de la caché.
   - **Aviso:** si había un archivo cambiado, la página manda a Anomalías un error de pantalla `ChangedFile` con los
     nombres (RF-AN-05), sin mostrar nada. Si la página que lo encontró se cierra antes de avisar, o todavía no entró
     nadie, lo avisa la siguiente: los nombres quedan en el dispositivo hasta que el servidor los recibe, y al leerlos
     vale solo lo que parece un archivo del build, hasta 10. Es una señal, no una prueba: quien borra la caché en vez de
     cambiarla no deja aviso.
   - **Otro service worker** no se puede poner desde la página: tiene que ser un script del sitio, y el sitio no sirve
     ninguno que suba una persona. Sacarlo solo hace que los archivos vengan de la red.
   - **Lo demás que se guarda en el dispositivo** (`localStorage`, `sessionStorage`, IndexedDB) se lee como datos: nunca se
     vuelve código, HTML ni la dirección de un script. El único `import()` con dirección armada
     (`app/keyboard/LazyDrawings.tsx`) acepta solo la carpeta de los archivos de la aplicación.

## Justificación
- **Datos y velocidad:** abrir la aplicación baja solo el marco (unos KB) y lo que haya cambiado. La espera de 1 segundo es el
  tope dentro de `time.appStart` (1,5 s); con buena señal es una ida y vuelta.
- **Por qué la red primero y no la caché:** con la caché primero, una página que quedaba abierta retenía la versión
  vieja y el enlace del QR la abría sin saber qué hacer con él.
- **Agentes y KISS:** un archivo que se lee entero; ninguna configuración implícita.
- **RNF-02:** la aplicación cambia en medio de una tarea solo si la versión es incompatible, y sin perder la venta en curso.

- **Costo de revisar:** unos milisegundos de procesador por apertura, solo cuando se pide un archivo. Medido con la pantalla
  de un celular y el procesador 6 veces más lento, la apertura con lo guardado no cambia más que el ruido de la medición;
  rehaciendo también los scripts, tardaba unos 100 ms más.

## Lo que se pierde
- **Lo que no se puede impedir** a quien usa ese navegador, o esa cuenta de la computadora, antes que otra persona:
  - una extensión instalada, un programa malicioso o los archivos de Chrome cambiados en el disco: ven y cambian todo;
  - una pestaña que quedó abierta con la página cambiada, o las herramientas de desarrollo abiertas (también las del service
    worker, que mientras sigue vivo se puede cambiar en memoria, y los reemplazos de archivos de la consola): por eso
    conviene cerrar Chrome al cambiar de persona, y no entrar en una pestaña que abrió otro;
  - una página falsa que imita a Ferrebress en otra dirección;
  - los datos guardados (la copia del catálogo en IndexedDB): se pueden cambiar, y la pantalla los muestra hasta que se
    actualizan, pero no son código.
- Un dispositivo con un service worker de antes sigue expuesto en la primera apertura con conexión, en la que se instala el
  nuevo; desde la siguiente vale lo de arriba.
- Abrir la aplicación espera una ida y vuelta a la red (hasta 1 segundo con mala señal).
- Un dispositivo usa la versión vieja en las páginas que ya tenía abiertas, hasta que se vuelven a abrir.
- Un celular que todavía tiene el service worker de una versión con la caché primero abre una vez más lo que tenía: en
  esa apertura se instala el nuevo, y desde la siguiente vale lo de arriba, sin cerrar nada.

## Se revisa si
`time.appStart` pasa su umbral.
