# CU-04 — Importación de listas de precios (core)

**Objetivo:** cargar las listas de los proveedores sin configurar nada a mano y mantener el catálogo al día.
**Actores:** cualquier usuario; administrador (recetas nuevas).
**Requisitos:** RF-LP-01, RF-LP-02, RF-LP-03, RF-LP-04, RF-LP-05, RF-LP-06, RF-LP-07, RF-LP-09, RF-LP-10, RF-LP-12, RF-LP-14, RF-LP-18, RF-LP-20, RF-LP-21, RF-LP-22.
**Dependencias:** CU-03 (dura: anomalías).
**Entrega para otros CU:** el **motor de recetas** (lo necesita CU-05) y el catálogo (lo usan CU-06 a CU-13).

## Flujo principal
1. El usuario sube un archivo .xlsx, .xls o .csv (desde la laptop o compartido desde el celular).
2. El sistema busca la receta cuyas tablas tiene la planilla; ella declara el proveedor.
3. La lee dos veces y la comprueba (ADR-0067 §5). Si algo no está claro, lo pregunta con la fila a la vista; con la primera lista de un proveedor pregunta
   siempre cuánto cuestan algunos productos y si los precios incluyen IVA.
4. El sistema reemplaza la lista vigente del proveedor, guarda el historial de precios, marca
   discontinuados los productos que ya no están y como no vendibles los de precio simbólico.
5. Muestra un resumen: productos nuevos, con cambio de precio, discontinuados y filas no leídas.

## Flujos alternativos
- **Ninguna receta lee el archivo:** «Recibida, la estamos procesando». La IA escribe la receta; el sistema pregunta lo que ella no pudo saber, de qué
  proveedor es y lo que decide los precios, y la importa. Se puede cerrar la pantalla: avisa cuando necesita algo y cuando termina.
- **Falta la clave de la IA:** la planilla espera y dice quién puede cargarla. Si un lector de antes conoce el formato, se puede elegir «Importar con el lector de antes».
- **No se puede leer:** dice por qué, con «Probar otra vez», y abre una anomalía. Desde ella, «Pedir el lector nuevo» abre el pedido (ADR-0025).
- **Dos recetas lo leen:** es del proveedor que tiene esos productos; si ni así se sabe, no se importa + anomalía (se marca
  revisada con comentario).
- **Nadie sabe la respuesta:** «No sé» deja la pregunta para cualquiera que importe listas; Planillas y el menú dicen que hay una sin contestar.
- **Ninguno de los valores es el correcto:** el producto queda con su precio de antes, «sin actualizar».
- **Es más vieja que la vigente:** lo dice y pregunta; no se importa sola.
- **Un toque equivocado:** «Deshacer» la última respuesta, hasta que se importa: después de la última hay 10 segundos (RF-LP-21).
- **Alguien contesta que falta una parte de la lista, o que no es la nueva:** no se importa.
- **El IVA se contestó mal:** se corrige en Planillas, sobre la lista vigente.
- **Es la planilla vigente:** no se hace nada; dice que ya está importada.

## Flujo — descargar una planilla
En Planillas, cada proveedor con lista vigente y cada planilla pendiente tiene «Descargar», que baja el
archivo tal como se subió. Se guarda solo la última planilla de cada proveedor.

## Anomalías que genera
Planilla sin receta · planilla que leen dos recetas · cambio en el selector de IVA · aumento de costo de un proveedor mayor al umbral · lista con muchas filas no leídas.

## Parámetros
Umbral de aumento de costo · umbral de filas no leídas · precio considerado simbólico.

## Reglas
- Nadie configura formatos. Un artículo de varios proveedores = productos distintos. Todo en pesos.
- Una receta son datos: la escribe una IA leyendo solo el lenguaje y una planilla de ejemplo, y el motor la comprueba (ADR-0067).
