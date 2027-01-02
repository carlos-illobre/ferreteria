# CU-05 — Parsers de las listas de muestra

**Objetivo:** soportar desde el inicio los tres formatos conocidos.
**Actores:** — (código).
**Requisitos:** RF-LP-11, RF-LP-13.
**Dependencias:** CU-04 (dura, solo el **contrato de parser**).
**Paralelismo:** cada parser es independiente (3 tareas en paralelo).

## Alcance
Un parser por formato de [`../analisis/muestras/README.md`](../analisis/muestras/README.md): 3GE, ERPA e IXNOVA.
Las muestras son inventadas, con la forma de la lista de cada proveedor: ninguna real entra al repositorio (ADR-0025).
Cada uno:
1. reconoce su formato sin efectos secundarios y declara el proveedor;
2. extrae todo lo que identifica al producto: código, nombre, marca, presentación, unidades por
   caja, código de barras y fotos si existen, precio, IVA (incluido o no y alícuota), precio
   sugerido y ofertas si existen;
3. deja tal cual los descuentos por cantidad escritos en la descripción;
4. tiene un test que lee su muestra y verifica la tabla de control.
