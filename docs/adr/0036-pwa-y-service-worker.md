# ADR-0036 — PWA con un service worker propio que solo guarda la aplicación

- **Estado:** Aceptado (arquitectura)
- **Fecha:** 2026-12-16
- **Requerimientos relacionados:** RNF-04, RNF-06, RNF-11, RNF-14, RNF-15, RNF-17
- **Reemplaza:** ADR-0002 (preliminar)

## Contexto
ADR-0002 decidió una sola aplicación web instalable para laptop y celular. Falta: qué guarda el
*service worker*, cómo se actualiza (la versión nueva **al abrir**, nunca a mitad de una venta,
RNF-17) y qué pasa sin conexión (no hay modo offline, RNF-15). El funcionamiento sin internet es un
desarrollo aparte después del MVP (`vision.md`) y puede reemplazar este *service worker*. El reconocimiento de voz que nombraba
ADR-0002 quedó fuera del MVP. Supuestos (RNF-20): `time.appStart` < 1,5 s, `data.cellularPerMonth`.

## Alternativas consideradas
| Tema | Alternativa | A favor | En contra |
|---|---|---|---|
| Plataforma | **PWA** | Un solo código; sin tiendas; se actualiza sola | Depende de lo que permite Chrome (alcanza: cámara, passkeys, instalación) |
| | App nativa o híbrida (Capacitor) | Más acceso al hardware | Otra base de código o build; tiendas |
| Service worker | **Propio, de unas 60 líneas** | Se lee entero; hace solo lo necesario | Código propio |
| | Workbox / plugin de Vite | Listo | Configuración y comportamiento implícitos; más de lo necesario |

## Decisión
1. **Manifiesto** con nombre, íconos y `display: standalone`; se puede instalar en el celular y en la
   laptop.
2. **Service worker propio** (`src/frontend/sw.ts`):
   - guarda en caché los archivos del build (todos tienen hash en el nombre), con la lista que genera
     Vite;
   - **nunca** guarda respuestas de `/api` (sin modo offline);
   - las fotos (nombre = hash, ADR-0026) las guarda la caché del navegador con encabezados de caché
     permanente; el service worker no se mete.
3. **Arranque:** el marco sale de la caché (sin red) y la pantalla pide sus datos; sin conexión se
   muestra el estado «sin conexión» de ADR-0028 en lugar de la página de error de Chrome.
4. **Actualización** (RNF-17): el service worker nuevo se instala en segundo plano solo mientras la
   aplicación está abierta y **se activa la próxima vez que se abre**. Si el servidor responde que la
   versión del cliente ya no es compatible, la aplicación lo dice y se recarga **al terminar la venta
   en curso** (la compatibilidad de versiones se decide en el ADR de CI/CD).

5. **Reemplazable:** el *service worker* hace solo lo que pide el MVP (caché del build e instalación) y
   vive aislado en `src/frontend/sw.ts`, sin que otro código dependa de él. El desarrollo sin internet
   posterior al MVP lo puede reemplazar entero; no se invierte en él más allá de eso.

## Justificación
- **Rendimiento y datos:** abrir la aplicación no baja nada que no haya cambiado; `time.appStart`
  depende solo del dispositivo.
- **Agentes y KISS:** un archivo que se lee entero; ninguna configuración implícita.
- **RNF-02:** la aplicación nunca cambia en medio de una tarea.

## Lo que se pierde
- Un dispositivo usa la versión vieja hasta que se vuelve a abrir la aplicación.
- **Se revisa si** `time.appStart` pasa su umbral.
