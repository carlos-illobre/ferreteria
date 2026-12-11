# CU-04 — Importación de listas de precios (core)

**Objetivo:** cargar las listas de los proveedores sin configurar nada a mano y mantener el catálogo al día.
**Actores:** cualquier usuario; administrador (parsers nuevos).
**Requisitos:** RF-LP-01, RF-LP-02, RF-LP-03, RF-LP-04, RF-LP-05, RF-LP-06, RF-LP-07, RF-LP-09, RF-LP-10, RF-LP-12, RF-LP-14.
**Dependencias:** CU-03 (dura: anomalías).
**Entrega para otros CU:** el **contrato de parser** (lo necesita CU-05) y el catálogo (lo usan CU-06 a CU-13).

## Flujo principal
1. El usuario sube un archivo .xlsx, .xls o .csv (desde la laptop o compartido desde el celular).
2. El sistema prueba todos los parsers; el que reconoce el formato declara el proveedor.
3. Si el parser no sabe si los precios incluyen IVA, el sistema muestra el selector precargado con la
   respuesta anterior de ese formato.
4. El sistema reemplaza la lista vigente del proveedor, guarda el historial de precios, marca
   discontinuados los productos que ya no están y como no vendibles los de precio simbólico.
5. Muestra un resumen: productos nuevos, con cambio de precio, discontinuados y filas no leídas.

## Flujos alternativos
- **Ningún parser reconoce el archivo:** queda pendiente + anomalía. Cuando se despliega un parser
  que lo reconoce, se importa solo y la anomalía se cierra.
- **Dos parsers lo reconocen:** no se importa + anomalía.

## Anomalías que genera
Planilla sin parser · cambio en el selector de IVA · aumento de costo de un proveedor mayor al umbral · lista con muchas filas no leídas.

## Parámetros
Umbral de aumento de costo · umbral de filas no leídas · precio considerado simbólico.

## Reglas
- Nadie configura formatos. Un artículo de varios proveedores = productos distintos. Todo en pesos.
- El contrato de parser debe permitir que una IA genere un parser nuevo leyendo solo el contrato y una planilla de ejemplo.
