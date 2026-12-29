# CU-24 — Usar la aplicación con el teclado

**Objetivo:** que en la computadora se pueda hacer todo sin soltar el teclado, y que cada persona tenga a mano las
teclas de lo que más usa. **Actores:** cualquiera que entra, en la computadora. Cada uno alcanza lo que sus permisos
le muestran. **Requisitos:** RF-TE-01 a RF-TE-38 ([teclado.md](../requerimientos/teclado.md)). La parte A (flechas) es
RF-TE-01 a 19 y 29; la parte B (atajos), RF-TE-20 a 28; los módulos, RF-TE-30 a 38. **Dependencias:**
- **Dura:** ninguna que falte. La parte B va después de la A.
- **Blandas:** CU-02 (preferencias, donde se guardan los atajos), CU-19 (permisos), CU-21 (registro de lo hecho).

## Parte A — Las flechas

### Flujo principal — vender sin mouse
1. El usuario abre Vender. Alt + B pone el cursor en el buscador. Escribe «tornillo», baja con ↓ por lo encontrado y
   elige con Enter. El cursor sigue en el buscador.
2. Alt + N lleva el cursor a la cantidad de lo último que sumó. Escribe «12» y vuelve con Alt + B.
3. Con ↓ y ↑ marca un renglón de la venta, sin sacar el cursor del buscador. Enter abre sus datos; Alt + X lo saca, con
   «Deshacer».
4. Alt + G abre «Cómo paga», con el medio elegido marcado. Baja con ↓ y elige con Enter.
5. Alt + P cobra: «Cobrado · $ 95.000», con «Deshacer». Si deja la tecla apretada, cobra una sola vez.

### Flujo — cambiar de pantalla
1. Alt + 0 lleva la marca al menú, con las letras a la vista. V abre Vender; también sirven ↑, ↓ y Enter.
2. En la sección nueva, el cursor va a su buscador, si tiene.
3. Alt + 1 a Alt + 4 abren las pestañas de la sección.
- **Sin Alt + 0:** ← desde el buscador vacío lleva a las pestañas y, desde la primera, al menú.
- **Pestañas adentro de la pantalla** (los grupos de Parámetros, «Lo que debe / Pagos», los filtros): → desde el menú,
  o ↓ desde las pestañas de la sección, llega a ellas; ← y → pasan de una a otra, Enter abre la marcada, ↓ baja a los
  renglones y ↑ vuelve.
- **Esc en el menú:** la marca se va y el cursor vuelve a su caja.

### Flujo — una grilla
1. ↑ y ↓ marcan los renglones. Enter abre el marcado; al volver, la marca está en ese renglón.
2. Alt + . abre «Otras cosas» del renglón marcado, con la primera opción marcada y las letras a la vista.
- **El renglón desaparece:** la marca pasa al que quedó en su lugar.
- **Con Tab:** se va por las cajas y los botones, también los del renglón; la marca se va.

### Flujo — una ventana
1. Al abrirse, el cursor entra. Tab da la vuelta adentro. Alt + P es su botón principal.
2. Esc la cierra, y el cursor y la marca vuelven a donde estaban.
- **Pide confirmar:** el cursor empieza en el botón que no lo hace, y Alt + P lleva al que lo hace.
- **Confirmar con la huella** (RF-US-29): la ventana del código es una ventana más; el celular confirma.

### Variantes
- **Hace clic o escribe:** la marca se va. La flecha siguiente la muestra otra vez.
- **Tablero:** las flechas recorren las tarjetas y las columnas; «Pasar a…» está en «Otras cosas».
- **Procesos:** con Tab o Enter se entra al dibujo, que usa sus propias teclas (RF-PN-18). Esc sale.

## Parte B — Atajos

### Flujo principal — usar un atajo
1. El usuario mantiene Alt: cada botón con letra la muestra. Aprieta la letra y pasa lo mismo que con un clic.
- **No tiene «Deshacer» ni confirmación** (RF-TE-24): el cursor va al botón, y Enter lo hace.
- **El botón está apagado, o no tiene el permiso:** no pasa nada.
- **Escribe @ con AltGr:** se escribe la @.

### Flujo — cambiar un atajo
1. En Configuración abre «Atajos de teclado»: primero los de toda la aplicación y después los de cada pantalla.
2. Toca una acción: «Apretá la tecla nueva». Aprieta Alt + Y y queda.
- **Ya la usa otra:** «Alt + Y ya es «Buscar»», con «Cambiarlas de lugar» y «Cancelar».
- **No se puede usar:** «Esa tecla la usa el navegador; elegí otra.», «Usá Alt y una letra.» o «Esa tecla es para
  moverse.». La acción sigue con la que tenía.
- **«Volver a como viene»**, en una o en todas: cambia al momento, con «Deshacer».
- **No se pudo guardar:** aparece «Reintentar» (RF-GE-02).

## Celular
Nada de este caso (RF-TE-01).

## Reglas
- El cursor queda en su caja; las flechas mueven la marca, que nunca se para en un botón.
- Una tecla hace una sola cosa, y una sola vez aunque quede apretada.
- El servidor decide los permisos: el teclado no abre nada que el mouse no abra.

## Anomalías que genera
Ninguna.

## Parámetros
Ninguno. Los 50 ms del lector de códigos son un número técnico, fijo en el código.
