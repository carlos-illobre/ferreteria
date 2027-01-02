# CU-05 — Lectura de las listas de muestra

**Objetivo:** leer los tres formatos conocidos, y comprobar que las recetas leen lo mismo que los lectores de antes.
**Actores:** — (datos y código).
**Requisitos:** RF-LP-11, RF-LP-13, RF-LP-20, RF-LP-21.
**Dependencias:** CU-04 (dura: el **motor de recetas**).

## Alcance
Los formatos de [`../analisis/muestras/README.md`](../analisis/muestras/README.md): 3GE, ERPA e IXNOVA.
Las muestras son inventadas, con la forma de la lista de cada proveedor: ninguna real entra al repositorio (ADR-0025).
Con la aplicación vienen las recetas de **ERPA e IXNOVA**. La de **3GE no viene, a propósito**: su planilla queda sin receta, para
probar a mano el camino de una lista nueva. Existe solo en las pruebas.

Cada receta:
1. reconoce su formato y declara el proveedor;
2. extrae todo lo que identifica al producto: código, nombre, marca, presentación, unidades por
   caja, código de barras y fotos si existen, precio, IVA (incluido o no y alícuota), precio
   sugerido y ofertas si existen;
3. deja tal cual los descuentos por cantidad escritos en la descripción;
4. tiene un test que lee su muestra y da lo mismo que su lector de antes, producto por producto.

Los tres lectores de antes son la **segunda lectura** de sus listas (ADR-0067 §6): si no dicen lo mismo que la receta, se pregunta. Sin la clave de la
IA, una persona puede elegir «Importar con el lector de antes», que es como se lee hoy una de 3GE. El responsable dice cuándo borrarlos.
