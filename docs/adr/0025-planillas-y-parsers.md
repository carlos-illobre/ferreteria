# ADR-0025 — Planillas de precios: parsers en código, pedidos por issue y solo la última planilla

- **Estado:** Aceptado (arquitectura)
- **Fecha:** 2026-12-16
- **Requerimientos relacionados:** RF-AN-02, RF-LP-01 a RF-LP-07, RF-LP-10, RF-LP-11, RF-LP-17, RF-LP-18; RNF-01

## Contexto
Cada proveedor manda su planilla en su formato (.xlsx, .xls o .csv, RF-LP-10). Para un formato nuevo, el
usuario toca «Pedir el parser nuevo» en la anomalía y el sistema abre un *issue* en GitHub para que un agente genere el parser, y se guarda **solo la última
planilla de cada proveedor**, descargable (RF-LP-18) (decisiones del responsable). El repositorio es
**público**, los precios de lista son internos (RF-LP-17) y una planilla puede traer datos de personas (el
contacto del proveedor, su CUIT): una planilla real no puede quedar publicada (Constitución 11.1).
Supuesto (RNF-20): `suppliers.withList` = 20.

## Alternativas consideradas
| Tema | Alternativa | A favor | En contra |
|---|---|---|---|
| Qué es un formato | **Parser en código generado por IA** | Determinista, con prueba | Un formato nuevo necesita un despliegue |
| | IA en cada importación | Sin código por formato | Resultado no repetible, costo por importación, difícil de verificar |
| | Mapeo de columnas en pantalla | Inmediato | Carga manual (art. 6); no cubre filas de grupo ni metadatos |
| Librería | **SheetJS (edición comunitaria)** | Lee .xlsx, .xls y .csv con una sola API; Apache-2.0 | La versión vigente se instala desde el sitio de SheetJS, no desde npm |
| | ExcelJS | MIT, en npm | No lee .xls |
| Dónde corre | **Servidor** | Ninguna librería en el celular; el archivo se sube una vez | La planilla viaja por la red (cientos de KB) |
| | Navegador | Sin subir el archivo | Cientos de KB de librería en el cliente |
| Pedir un parser | **Issue con muestra anonimizada, abierto desde la anomalía** | El administrador solo aprueba el PR; no se pide para una planilla que se descarta | Un permiso del servidor hacia GitHub |
| | Issue con la planilla real | El agente ve el archivo exacto | Publica precios internos en un repositorio público |
| | Pedido a mano | Sin permisos | El administrador baja la planilla y arma el pedido |

## Decisión
1. **Parsers en código** en `src/backend/lists/parsers/<proveedor>.ts`, con el contrato en
   `src/backend/lists/parserContract.ts`: `recognize(sheet, fileName)` sin efectos y
   `parse(sheet, fileName)` al modelo común. Cada uno con su muestra y su prueba (tabla de control).
2. **SheetJS** lee los tres formatos, **en el servidor**. Su instalación desde el sitio de SheetJS se
   anota en `TERCEROS.md` (Constitución 8.6).
3. **Planilla sin parser:** queda **pendiente** + anomalía (RF-LP-02). Al tocar «Pedir el parser nuevo»
   en la anomalía (RF-AN-02), el servidor abre un *issue* con:
   - una **muestra anonimizada**, como mucho 50 filas por hoja, con las mismas hojas, filas y celdas vacías.
     Ante la duda, una celda se tacha (`[quitado]`):
     - **Encabezados:** la fila más ancha solo de textos (al menos dos) que no nombra un contacto; si empatan,
       la última. Queda tal cual.
     - **Notas de arriba:** quedan las que hablan de la lista (lista, precio, IVA, neto, vigencia, fecha,
       oferta, descuento, alícuota…) o son solo una fecha; las demás, y los teléfonos, se tachan.
     - **Productos:** filas de abajo con un precio o un código que no parece un teléfono (un número entero de
       7 cifras o más, o cifras con guiones). Quedan sus códigos, descripciones y unidades; un texto en una
       columna sin encabezado se tacha.
     - **Números:** cada dígito cambia por otro (mismo formato). En un texto que queda, un número de 7 cifras
       o más que no es una fecha (teléfono, CUIT, CUIL, DNI) se tacha, también dentro de una descripción.
     - **Se tacha entera** toda fila que nombra un contacto (un correo, una web o palabras como contacto,
       vendedor, atte., tel., celular, WhatsApp, fax, mail, CUIT, CUIL, DNI, dirección, domicilio, av.,
       calle) y toda fila de abajo que no es un producto: el bloque del proveedor, las filas de grupo, el
       pie, las notas;
   - el nombre del archivo y el contrato a cumplir.
   El agente genera el parser con esa muestra como prueba y abre el PR; el administrador lo aprueba. Al
   desplegar, el servidor reintenta las pendientes con la planilla real (RF-LP-04): si el parser no la
   reconoce, la anomalía sigue abierta con «El parser nuevo no la reconoce» (RF-LP-04) y se comenta en
   el *issue*.
4. **Permiso:** token *fine-grained* de GitHub limitado a **este repositorio** y a **Issues (lectura y
   escritura)**, guardado como secreto en el servidor, nunca en el repo.
5. **Qué se guarda:** solo la **última planilla importada de cada proveedor** (la nueva borra la
   anterior), descargable desde Planillas (RF-LP-18), y las pendientes hasta que se importan o se
   descartan. El historial de precios queda en la base (RF-LP-07).

## Justificación
- **Seguridad:** los precios reales y los datos de personas no salen del servidor (RF-LP-17, Constitución
  11.1).
- **Batería y datos:** el celular solo sube el archivo; no baja librerías.
- **Agentes:** un parser = un archivo + su prueba; el *issue* trae todo lo necesario, sin datos reales.
- **Disco:** una planilla por proveedor (unos 20 archivos de cientos de KB).

## Lo que se pierde
- La muestra anonimizada puede no mostrar un caso raro de la planilla real: se descubre al reintentar y
  queda en la anomalía.
- La muestra llega con `[quitado]` en las filas de grupo (marca o rubro), en el nombre del proveedor y en
  las notas sin palabras de la lista: el parser se prueba con eso en su lugar.
- El servidor necesita salida a la API de GitHub y un token que se renueva cuando vence.
- No se puede volver a bajar una planilla vieja de un proveedor.

## Se revisa si
`suppliers.withList` > 40 (más formatos que mantener: evaluar un parser genérico).
