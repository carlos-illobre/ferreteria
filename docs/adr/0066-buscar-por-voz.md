# ADR-0066 — Buscar por voz: el dictado del navegador, no una IA

- **Estado:** Aceptado (arquitectura)
- **Fecha:** 2027-01-02
- **Requerimientos relacionados:** RF-VE-21, RF-VE-01, RF-VE-14, RF-GE-06, RF-TE-20, RF-US-13; RNF-04, RNF-12, RNF-14

## Contexto
El responsable pidió voz en tres pasos: 1) buscar productos; 2) recorrer la aplicación; 3) registrar ventas, con una IA. Este ADR decide
el primero y deja el lugar de los otros dos, que no están construidos. Solo Chrome (RNF-04). La primera carga está al límite (RNF-12).

## Alternativas consideradas
| Alternativa | A favor | En contra |
|---|---|---|
| **El dictado de Chrome (Web Speech API), y una función que pasa lo dicho a como escriben las listas** | Gratis, sin clave, sin servidor; las palabras se ven mientras se dicen; da varias formas de entenderlo | Necesita internet; el audio va a Google; no conoce el vocabulario de la ferretería |
| Mandar el audio a una IA que lo transcriba | Se le puede dar el catálogo | Cuesta por uso y suma espera; el audio pasa por nuestro servidor; para buscar no hace falta |
| El dictado de Chrome en el dispositivo (`processLocally`, desde Chrome 139 en computadora) | Anda sin internet y el audio no sale | Hay que bajar un idioma por dispositivo; no se confirmó que tenga castellano ni que ande en Android |
| Un reconocedor propio en WebAssembly | Sin terceros | Decenas de MB y mucha batería en el celular |

## Decisión
1. **`webkitSpeechRecognition`**, `es-AR`, una frase por vez (`continuous: false`), con lo que se va entendiendo y hasta cinco formas de
   entenderlo. Si Chrome no lo tiene, no hay botón.
2. **Tres piezas separadas**, para que los pasos 2 y 3 usen la primera sin tocarla:
   - **Escuchar** (`src/frontend/domain/Voice/listen.ts`): prende el micrófono, dice qué se entendió y por qué no se pudo. No sabe de
     productos. Uno a la vez en la página.
   - **Entender** (`src/shared/voice/`, funciones puras): de lo dicho a lo que se buscaría escribiendo, en varias formas.
   - **Hacer** (`createVoiceSearch.ts`): usa la primera forma con la que el buscador encuentra algo. Prueba de a una, de la más probable
     a la menos, y deja dibujar a la página en el medio; como mucho 20, o 0,8 s (`firstFound.ts`). Sin nada, queda la más probable. No hay otra búsqueda: es la de RF-VE-14.
3. **El micrófono nunca queda abierto:** lo apagan el silencio, otro toque, 20 s, esconder la página, irse de la pantalla y una ventana
   que se abre encima.
4. **Aparte de la primera carga:** el botón y todo lo suyo vienen en un archivo propio cuando la pantalla ya está; su lugar en la caja está
   desde el principio. Para hacerle lugar a lo poco que entra, la ventana de «Precio a mano» pasó a un archivo propio (ADR-0006).
5. **Permisos del sitio:** `Permissions-Policy: microphone=(self)`, solo para la propia aplicación. La CSP no cambia: el audio lo manda
   Chrome, no la página. La manda la aplicación (ADR-0068 §1), pero el archivo de Caddy de antes la pisa: en un servidor que lo tenga, el
   sitio niega el micrófono y el botón no se muestra hasta volver a correr el instalador: [deploy/oracle/README.md](../../deploy/oracle/README.md#poner-al-día-el-sitio-de-caddy-de-una-instalación-que-ya-existe). El celular de muestra del ingreso no tiene micrófono.

## Lo que usarían los pasos 2 y 3
- **Recorrer por voz:** `listen` y otro «entender», que compara lo dicho con los nombres del menú; el mismo botón prueba primero si es una
  orden («ir a…», «abrir…») y, si no, busca. La tecla, Alt + H, ya vale en toda la aplicación.
- **Vender por voz:** `listen` da el texto; una IA lo pasa a renglones con la frontera de ADR-0034 (proveedor, tope de gasto), y los
  productos se eligen con el parecido del cuaderno (RF-VE-16). Nada se registra sin confirmar en pantalla.

## Lo que se pierde
- Sin internet no se puede buscar por voz (se escribe o se escanea).
- Chrome manda el audio a Google. Ferrebress no lo recibe ni lo guarda; lo dice la página de Privacidad (RF-US-13).

## Se revisa si
Chrome reconoce castellano en el dispositivo: se prueba en la notebook del local con
`SpeechRecognition.available({ langs: ["es-AR"], processLocally: true })`; si está, serviría en un corte y evitaría mandar el audio. O si
en el local, con ruido, entiende mal seguido.
