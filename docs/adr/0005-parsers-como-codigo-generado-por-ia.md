# ADR-0005 — Parsers de listas de precios como código generado por IA

- **Estado:** Propuesto
- **Fecha:** 2026-12-11
- **Decisiones relacionadas:** D-02 (`docs/analisis/04-decisiones-ronda-1-y-preguntas-ronda-2.md`)

## Contexto
Cada proveedor manda su lista en un formato distinto, que además cambia con el tiempo. El cliente
no quiere que nadie configure formatos a mano. Las muestras muestran variaciones que un "mapeo de
columnas" no cubre (encabezados institucionales, filas de grupo, IVA en una leyenda, fecha en el
nombre del archivo, precios por presentación y por bulto).

## Decisión
1. Cada formato se implementa como un **parser en código**, dentro del repositorio, con:
   - una función que **reconoce** si un archivo es de su formato (sin efectos secundarios);
   - una función que **convierte** el archivo al modelo común de ítem de catálogo;
   - la **muestra** de archivo y un **test automático** que la verifica.
2. Todos los parsers cumplen un **contrato** único y documentado (a especificar en la etapa de
   requerimientos), escrito de forma que una IA pueda generar un parser nuevo leyendo solo el
   contrato y la planilla de ejemplo.
3. Al importar, el sistema prueba todos los parsers registrados. Si ninguno reconoce el archivo, lo
   guarda como **pendiente** y registra una anomalía. Cuando se despliega un parser que lo
   reconoce, se reprocesa automáticamente (propuesta R2-03).
4. Si dos parsers reconocen el mismo archivo, es un error de importación (anomalía) y no se importa nada.

## Alternativas consideradas
| Alternativa | Pros | Contras |
|---|---|---|
| Asistente de mapeo de columnas en pantalla | Sin despliegue para formatos nuevos | Trabajo manual (rechazado por el cliente); no cubre los casos complejos |
| IA que interpreta cada planilla en el momento de importar | Cero código por formato | Resultado no determinista, costo por importación, difícil de verificar |
| Parsers en código escritos a mano | Determinista | Requiere un programador para cada formato |

## Consecuencias
- Importar es determinista y se puede probar; un formato nuevo entra con un cambio chico y revisable.
- Un formato nuevo necesita un despliegue (minutos), no es inmediato.
- El contrato de parser pasa a ser una pieza central de la especificación.
