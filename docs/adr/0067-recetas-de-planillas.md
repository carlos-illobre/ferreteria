# ADR-0067 — Recetas: cada planilla se lee con datos, no con código

- **Estado:** Aceptado (arquitectura)
- **Fecha:** 2027-01-02
- **Requerimientos relacionados:** RF-LP-01 a RF-LP-07, RF-LP-11, RF-LP-20; RNF-20, RNF-30; ADR-0021, ADR-0025, ADR-0034,
  ADR-0048, ADR-0050

## Contexto
El local tiene más de 20 proveedores y cualquiera cambia su planilla cuando quiere. Con un lector programado por formato
(ADR-0025), una planilla desconocida esperaba que alguien lo escribiera y un despliegue. Un precio mal leído es peor que una fila sin
leer. Usa `suppliers.withList` y `products.total` (RNF-20).

## Alternativas consideradas
| Alternativa | A favor | En contra |
|---|---|---|
| **Receta: datos que lee un motor propio** | Sin despliegue; el mismo resultado siempre; se prueba contra la planilla entera | El lenguaje tiene un límite: una planilla rara puede no entrar |
| Lector en código, generado por una IA | Lee cualquier cosa | Un despliegue por formato; código ajeno en el servidor |
| Ejecutar en el servidor el código que escriba la IA | Sin despliegue y sin límite | Ejecutar lo que pudo dictar una celda: inaceptable |
| Una IA lee cada planilla | Sin formatos | Cuesta cada vez, no da siempre lo mismo y no se puede comprobar |
| Elegir las columnas en una pantalla | Inmediato | Carga a mano (artículo 6) |

## Decisión
1. **La receta es un JSON, solo datos** (`src/backend/lists/recipe/recipeTypes.ts`): dónde está cada dato, por el título de su columna; qué filas
   son grupos, notas o no van; qué otra hoja se consulta (las ofertas). No hay código, fórmulas ni expresiones regulares: los
   patrones son textos con huecos («x {u:integer} un»).
   - `checkRecipe` la revisa antes de usarla, cada vez: forma, tamaños y nombres que existen. Sus errores dicen qué corregir.
   - El motor (`runRecipe`) no tiene efectos. Busca un patrón en un tiempo que crece con el texto, nunca de golpe, y abandona a los 10 s:
     una lista de 50.000 productos tarda poco más de uno.
   - **Lo dudoso no se lee:** «1.234» sin saber cómo escribe los decimales la lista, un precio en dólares sin su cotización, un texto
     en la columna del precio. La fila cuenta como no leída, con su motivo.
   - Un descuento no se resta: va como lo escribe la lista (RF-LP-13). El del proveedor se carga en el pedido.
2. **Nadie configura formatos** (RF-LP-02): la receta la escribe una IA, o viene con la aplicación; nunca una persona en una pantalla.
3. **Están en la base** (`list_recipe`), con todas sus versiones: la receta, las columnas conocidas, lo que respondieron las
   personas, cómo salió la prueba, qué modelo la escribió y cuándo. Una sola por formato está en uso. Van en las copias.
   - Con la aplicación vienen las de **ERPA e IXNOVA** (`shippedRecipes.ts`), que entran al arrancar si su formato no tiene
     ninguna. **3GE viene sin receta a propósito**, para probar a mano el camino completo.
   - El identificador del formato es el mismo que tenía su lector: las respuestas del IVA siguen valiendo.
   - Una receta que esta versión no entiende no lee nada: la planilla espera.
4. **De quién es una planilla:** de la receta cuyas tablas tiene. Si dos proveedores escriben los mismos títulos, del que tiene esos productos en su
   lista vigente; si ni así se sabe, no se importa (CU-04).
5. **Los precios vigentes no se tocan hasta estar seguros** (RF-LP-20). Se pregunta antes de importar si:
   - hay una **columna que nadie conocía**, en cualquier tabla que lee la receta: en la prueba, un tamaño nuevo perdía 38 productos sin
     aviso. El mismo título con otro mes u otra fecha no es nuevo. «Importar igual» la deja conocida;
   - es **más vieja**: por la fecha del nombre del archivo, o porque ya se importó y después entró otra;
   - faltan **más de 2 de cada 10** productos de la vigente;
   - **baja** más de la mitad de los precios que cambian;
   - **más de 1 de cada 10** productos cambia más de un 50 %.

   Los números están en `importRules.ts`; con menos de 10 productos no se miran. Lo aceptado vale para esas dudas: si mientras tanto entró otra
   lista y las dudas son otras, se pregunta de nuevo. La planilla que **ya está vigente** no se vuelve a importar.
6. **Los tres lectores son el control.** Ya no importan. Una planilla que uno reconoce se lee de las dos formas y se compara producto por producto
   (`controlReading.ts`): el resultado se guarda y se muestra. **Mientras difieran, no se importa nada** hasta que una persona mire las diferencias y
   decida. El responsable dice cuándo borrarlos: se van `parsers/`, `parsers.ts`, `parserContract.ts`, `controlReading.ts`, la columna
   `control` y su renglón en Planillas.
7. **El camino de una planilla que nadie sabe leer** (aprobado con sus pantallas; en construcción): procesando → preguntas → cinco
   productos para confirmar → importada. Lo que se mandan el servidor y las pantallas está en `src/shared/lists/sheetPathTypes.ts`.
   - «No sé» deja la pregunta para cualquiera que importe listas, con el nombre de quien lo dijo y un número en el menú.
   - Se corrige señalando: el dato equivocado y la celda correcta. Cada lectura lleva su número (`round`): confirmar una que ya no es la última
     se rechaza.
   - En estas pantallas los precios se ven aunque el ojo esté cerrado: sin ellos no se puede contestar.

## Justificación
- **Seguridad:** lo que diga una celda, o lo que la IA escriba por ella, solo puede ser una receta: a lo sumo lee mal, y las dudas lo frenan.
- **Agentes:** un formato nuevo no toca el código.
- **Costo:** la IA trabaja una vez por formato, no en cada importación.

## Lo que se pierde
- Lo que el lenguaje no dice queda sin leer: una lista sin encabezado, un dato que depende de un color o del formato de la celda.
- La muestra de los datos raros es la planilla misma: uno nuevo se descubre al importarla.
- Se pregunta de más cuando un proveedor saca muchos productos o sube mucho de golpe.

## Se revisa si
Más de una de cada cinco planillas nuevas no se puede leer con una receta, o las preguntas de §5 se contestan casi siempre «importar igual».
