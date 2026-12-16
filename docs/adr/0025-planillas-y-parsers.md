# ADR-0025 — Planillas de precios: parsers en código, pedidos por issue y solo la última planilla

- **Estado:** Aceptado (arquitectura)
- **Fecha:** 2026-12-16
- **Requerimientos relacionados:** RF-LP-01 a RF-LP-07, RF-LP-10, RF-LP-11, RF-LP-17, RF-LP-18; RNF-01
- **Reemplaza:** ADR-0005 (preliminar)

## Contexto
ADR-0005 decidió que cada formato de planilla es un parser en código generado por IA. Faltaba: con qué
se leen los archivos, dónde corren, cómo se pide un parser nuevo y qué se guarda. El responsable
decidió (P-29, OK) que el sistema abra solo un *issue* en GitHub para que un agente genere el parser,
y que se guarde **solo la última planilla de cada proveedor**, descargable (RF-LP-18). El repositorio
es **público** y los precios de lista son internos (RF-LP-17): una planilla real no puede quedar
publicada en un *issue*. Supuesto (RNF-20): `suppliers.withList` = 20.

## Alternativas consideradas
| Tema | Alternativa | A favor | En contra |
|---|---|---|---|
| Qué es un formato | **Parser en código** (ADR-0005) | Determinista, con prueba | Un formato nuevo necesita un despliegue |
| | IA en cada importación | Sin código por formato | Resultado no repetible, costo por importación, difícil de verificar |
| | Mapeo de columnas en pantalla | Inmediato | Carga manual (art. 6); no cubre filas de grupo ni metadatos |
| Librería | **SheetJS (edición comunitaria)** | Lee .xlsx, .xls y .csv (RF-LP-10) con una sola API; Apache-2.0 | La versión vigente se instala desde el sitio de SheetJS, no desde npm (la de npm quedó vieja) |
| | ExcelJS | MIT, en npm | No lee .xls |
| Dónde corre | **Servidor** | No manda ninguna librería al celular; el archivo se sube una vez | La planilla viaja por la red (unos cientos de KB) |
| | Navegador | Sin subir el archivo | Cientos de KB de librería en el cliente |
| Pedir un parser nuevo | **Issue automático con una muestra anonimizada** | El administrador solo aprueba el PR | Un permiso del servidor hacia GitHub |
| | Issue con la planilla real | El agente ve el archivo exacto | Publica precios internos en un repositorio público |
| | Pedido a mano | Sin permisos | El administrador baja la planilla y arma el pedido |

## Decisión
1. **Parsers en código** en `src/backend/lists/parsers/<proveedor>.ts`, con el contrato en
   `src/backend/lists/parserContract.ts`: `recognize(sheet, fileName)` sin efectos y
   `parse(sheet, fileName)` al modelo común. Cada uno con su muestra y su prueba (tabla de control).
2. **SheetJS** lee los tres formatos, **en el servidor**. Su instalación desde el sitio de SheetJS se
   anota en `TERCEROS.md` (Constitución 8.6).
3. **Planilla sin parser:** queda **pendiente** + anomalía (RF-LP-02) y el servidor abre un *issue* en
   GitHub con:
   - una **muestra anonimizada**: misma estructura, encabezados y textos, pero los números cambiados
     por otros del mismo formato y como mucho 50 filas por hoja;
   - el nombre del archivo y el contrato a cumplir.
   El agente genera el parser con esa muestra como prueba y abre el PR; el administrador lo aprueba.
   Al desplegar, el servidor reintenta las pendientes con la planilla real (RF-LP-04): si el parser
   no la reconoce, la anomalía sigue abierta y se comenta en el *issue*.
4. **Permiso:** un token *fine-grained* de GitHub limitado a **este repositorio** y solo a **Issues
   (lectura y escritura)**, guardado como secreto en el servidor, nunca en el repo.
5. **Qué se guarda:** solo la **última planilla importada de cada proveedor** (la nueva reemplaza y
   borra la anterior) y las pendientes hasta que se importan o se descartan. La última se puede
   **descargar** desde Planillas (RF-LP-18). El historial de precios queda en la base (RF-LP-07), no
   en archivos.

## Justificación
- **Agentes:** un parser = un archivo + su prueba; el *issue* le da al agente todo lo que necesita en un
  lugar, sin datos reales.
- **Privacidad:** los precios reales no salen del servidor (RF-LP-17).
- **Espacio:** una planilla por proveedor (unos 20 archivos de cientos de KB).
- **Rendimiento:** el celular solo sube el archivo; no baja librerías.

## Lo que se pierde
- La muestra anonimizada puede no mostrar un caso raro de la planilla real: se descubre al reintentar
  y queda en la anomalía.
- El servidor necesita salida a la API de GitHub y un token que hay que renovar cuando vence.
- No se puede volver a bajar una planilla vieja de un proveedor.
- **Se revisa si** `suppliers.withList` > 40 (más formatos que mantener: evaluar un parser genérico).
