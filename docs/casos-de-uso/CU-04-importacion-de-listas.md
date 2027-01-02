# CU-04 — Importación de listas de precios (core)

**Objetivo:** cargar las listas de los proveedores sin configurar nada a mano y mantener el catálogo al día.
**Actores:** cualquier usuario; administrador (recetas nuevas).
**Requisitos:** RF-LP-01, RF-LP-02, RF-LP-03, RF-LP-04, RF-LP-05, RF-LP-06, RF-LP-07, RF-LP-09, RF-LP-10, RF-LP-12, RF-LP-14, RF-LP-18, RF-LP-20.
**Dependencias:** CU-03 (dura: anomalías).
**Entrega para otros CU:** el **motor de recetas** (lo necesita CU-05) y el catálogo (lo usan CU-06 a CU-13).

## Flujo principal
1. El usuario sube un archivo .xlsx, .xls o .csv (desde la laptop o compartido desde el celular).
2. El sistema busca la receta cuyas tablas tiene la planilla; ella declara el proveedor.
3. Si la receta no sabe si los precios incluyen IVA, el sistema muestra el selector precargado con la
   respuesta anterior de ese formato.
4. El sistema reemplaza la lista vigente del proveedor, guarda el historial de precios, marca
   discontinuados los productos que ya no están y como no vendibles los de precio simbólico.
5. Muestra un resumen: productos nuevos, con cambio de precio, discontinuados y filas no leídas.

## Flujos alternativos
- **Ninguna receta lee el archivo:** queda pendiente + anomalía. Desde la anomalía, «Pedir el lector
  nuevo» abre el pedido (ADR-0025) y la anomalía muestra «Pedido» con la fecha. Cuando se despliega una
  receta que lo lee, se importa solo, la anomalía se cierra y Planillas lo muestra importado; si
  no lo reconoce, la anomalía sigue abierta con «El parser nuevo no la reconoce».
- **Dos recetas lo leen:** es del proveedor que tiene esos productos; si ni así se sabe, no se importa + anomalía (se marca
  revisada con comentario).
- **Deja dudas** (RF-LP-20): espera con sus motivos y los precios vigentes siguen. «Importar igual» la importa, y su columna
  nueva deja de ser una duda; «No importar» borra el archivo. Si entretanto cambió la lista vigente y las dudas son otras, se pregunta de nuevo.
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
