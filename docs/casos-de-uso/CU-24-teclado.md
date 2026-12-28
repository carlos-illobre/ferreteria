# CU-24 — Usar la aplicación con el teclado

**Borrador de análisis**, sin aprobar.

**Objetivo:** que en la computadora se pueda hacer todo sin soltar el teclado, y que cada persona tenga a mano las
teclas de lo que más usa. **Actores:** cualquiera que entra, en la computadora. Cada uno alcanza lo que sus permisos
le muestran. **Requisitos:** RF-TE-01 a RF-TE-36 ([teclado.md](../requerimientos/teclado.md)). La parte A (cursor) es
RF-TE-01 a 18; la parte B (atajos), RF-TE-19 a 28; los módulos, RF-TE-29 a 36. **Dependencias:**
- **Dura:** ninguna que falte. La parte B va después de la A.
- **Blandas:** CU-02 (preferencias, donde se guardan los atajos), CU-19 (permisos), CU-21 (registro de lo hecho).

## Parte A — Cursor

### Flujo principal — vender sin mouse
1. El usuario abre Vender. Escribe «tornillo» en el buscador, baja con ↓ por los resultados y elige con Enter.
2. Con ↓ sale del buscador: el cursor se para en el primer renglón de la venta.
3. Con → llega a la cantidad. Escribe «12»: reemplaza la que había. Con ↓ pasa a la cantidad del renglón de abajo.
4. Con → pasa al total y con ↓ llega a «Cómo paga». Enter abre la lista, con el cursor en el medio elegido. Baja a
   «Transferencia» y elige con Enter: la lista se cierra y el cursor vuelve a «Cómo paga».
5. Baja a «Cobrar» y aprieta Enter: se cobra una sola vez, aunque deje la tecla apretada. El aviso ofrece «Deshacer».

### Flujo — cambiar de pantalla
1. Con ← llega al menú. ↑ y ↓ recorren las secciones sin abrirlas.
2. Enter abre la elegida; el cursor queda en el menú. Con → entra a la pantalla.
3. En las pestañas, ← y → pasan por cada una; Enter la abre.

### Flujo — una grilla
1. ↑ y ↓ recorren los renglones. Enter, con el cursor en el renglón, abre lo mismo que un clic.
2. ← y → recorren los botones del renglón. Al volver de un detalle, el cursor está en el renglón que lo abrió.
- **Se borra el renglón:** el cursor pasa al que quedó en su lugar; si no queda ninguno, a la zona.
- **«Ver más antiguas»:** el cursor va al primer renglón nuevo.

### Flujo — una ventana
1. Al abrirse, el cursor entra. Tab y las flechas no salen de ella.
2. Esc la cierra y el cursor vuelve al botón que la abrió.
- **Pide confirmar algo delicado:** el cursor empieza en el botón que no lo hace.
- **Calendario:** empieza en el día elegido. ← → cambian de día, ↑ ↓ de semana, Re Pág y Av Pág de mes; Enter elige.
- **Confirmar con la huella** (RF-US-29): la ventana del código QR es una ventana más; el celular confirma.

### Variantes
- **Toca el mouse:** el cursor se esconde. La flecha siguiente lo muestra donde se hizo clic.
- **Lo que quiere usar está apagado:** el cursor pasa de largo; la pantalla dice por qué, como hoy.
- **Tablero:** el cursor recorre las tarjetas; «Pasar a…» la mueve de columna, sin arrastrar.
- **Procesos:** Enter entra al dibujo, que usa sus propias teclas (RF-PN-18). Esc sale.

## Parte B — Atajos

### Flujo principal — usar un atajo
1. En cualquier pantalla, Alt + V abre Vender. F2 pone a escribir en el buscador.
2. F9 lleva el cursor a «Cobrar», porque cobrar es delicado. Enter cobra.
- **Está escribiendo en una caja:** el atajo funciona igual y no escribe nada.
- **Escribe @ con AltGr:** se escribe la @; no pasa nada más.
- **Hay una ventana abierta:** valen solo los de la ventana.
- **No tiene el permiso:** no pasa nada.

### Flujo — ver los atajos
1. Alt + H abre el panel con los atajos de la pantalla abierta y los generales, con «Cambiar los atajos».

### Flujo — cambiar un atajo
1. En Configuración abre «Atajos de teclado», busca la acción y elige «Cambiar».
2. La pantalla dice «Apretá la tecla nueva»; aprieta Alt + S y queda guardada.
- **Ya la usa otra acción de la misma pantalla:** «Alt + S ya es de «Cargar ventas en papel».», con «Usarla acá» (la
  otra queda «Sin tecla») y «Elegir otra».
- **No se puede usar:** «Alt + F es de Chrome: elegí otra.» o «Una letra sola se mezcla con lo que escribís: usala con
  Alt.».
- **Esc:** deja todo como estaba.
- **«Volver a la de fábrica» / «Volver todas a las de fábrica»:** cambia al momento, con «Deshacer».
- **No se pudo guardar:** el cambio vale en pantalla y aparece «Reintentar» (RF-GE-02).

## Celular
Nada de este caso (RF-TE-01).

## Reglas
- Moverse nunca elige; lo delicado pide llegar al botón y apretar Enter.
- Una tecla nunca hace dos cosas.
- El servidor decide los permisos: el teclado no abre nada que el mouse no abra.

## Anomalías que genera
Ninguna.

## Parámetros
Ninguno. Los 50 ms del lector de códigos son un número técnico, fijo en el código.
