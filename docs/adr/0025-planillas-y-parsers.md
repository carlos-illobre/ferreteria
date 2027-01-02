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
   `parse(sheet, fileName)` al modelo común. Cada uno con su muestra y su prueba (tabla de control). **Las muestras
   del repositorio son inventadas:** tienen la forma de la lista del proveedor y ningún dato suyo
   ([analisis/muestras](../analisis/muestras/README.md)). `pnpm checks` falla con cualquier otra planilla.
2. **SheetJS** lee los tres formatos, **en el servidor**. Su instalación desde el sitio de SheetJS se
   anota en `TERCEROS.md` (Constitución 8.6). **Los números de un .csv no los adivina la librería:** leía
   «1.234,50» como 1,2345. Se leen con una regla propia, igual que los de una lista exportada como página web:
   - «1.234,50» y «1234,50» son 1234,5; «12.5» y «1,234.50» también se entienden;
   - lo que puede ser dos números («1.234») se lee como acá solo si al menos tres celdas de su columna no dejan
     dudas, y son una por cada diez dudosas o más; si no, queda como texto, y el parser decide o cuenta la fila como
     no leída: un precio equivocado es peor;
   - la columna de códigos, según el encabezado, queda como está escrita: «1.10» y «1.1» son dos productos. Cada parser
     dice cómo se llama la suya (`codeTitle`), y una fila con ese título es siempre un encabezado; sin él, vale un título
     común («Código», «SKU») arriba de los números;
   - en una página web, un precio tachado y el nuevo en la misma celda no se juntan: no es un número;
   - los códigos con ceros adelante, las fechas, los porcentajes y los importes con «$» quedan como texto.

   **El signo que separa sus columnas lo decide el archivo entero:** el que corta en partes iguales más filas y, si
   empatan, en más columnas. Si otro signo ya corta la mitad de las filas, no cuentan las comas de un texto («Caño,
   negro») ni las de un precio. Lo que va entre comillas no cuenta, y un archivo que termina con una comilla sin cerrar no se
   lee. Si una comilla fuera de lugar junta varias filas en una celda, esas filas se cuentan como no leídas: así no se
   pierden productos sin aviso. Vale para importar y para ver. Un documento de texto (RTF) no se importa.
3. **Planilla sin parser:** queda **pendiente** + anomalía (RF-LP-02). Al tocar «Pedir el parser nuevo»
   en la anomalía (RF-AN-02), el servidor abre un *issue* con:
   - una **muestra anonimizada**, como mucho 50 filas por hoja, con las mismas hojas, filas y celdas vacías.
     Nada se borra: todo dato que puede identificar a alguien se **anonimiza**, es decir, se reemplaza por uno
     inventado de la misma forma (mayúsculas, separadores, formato), para que el parser vea la estructura real.
     Ante la duda, se anonimiza. El mismo original da siempre el mismo inventado en toda la muestra:
     - **Encabezados:** la fila más ancha solo de textos (al menos dos) que no nombra un contacto; si empatan,
       la última. Queda tal cual.
     - **Notas de arriba:** quedan las que hablan de la lista (lista, precio, IVA, neto, vigencia, fecha,
       oferta, descuento, alícuota…) o son solo una fecha; las demás se anonimizan.
     - **Productos:** filas de abajo con un precio o un código que no parece un teléfono (un número entero de
       7 cifras o más, o cifras con guiones) y sin una celda que empiece con una palabra de contacto. Quedan
       sus códigos, descripciones y unidades; un texto en una columna sin encabezado se anonimiza, y en un
       texto que queda, todo lo que sigue a una palabra que nombra a una persona o un lugar (vendedor, atte.,
       domicilio, calle…) se anonimiza como un contacto.
     - **Números:** cada dígito cambia por otro (mismo formato). En un texto que queda, se reemplazan en su
       lugar los correos, las webs y los números de 7 cifras o más que no son una fecha (teléfono, CUIT, CUIL,
       DNI), también dentro de una descripción.
     - **Se anonimiza entera** toda fila que nombra un contacto (un correo, una web o palabras como contacto,
       vendedor, atte., tel., celular, WhatsApp, fax, mail, CUIT, CUIL, DNI, dirección, domicilio, av.,
       calle) y toda fila de abajo que no es un producto: el bloque del proveedor, las filas de grupo, el
       pie, las notas. Las palabras de contacto que sirven de rótulo («Tel.:», «Contacto», «CUIT») quedan.
     - **Qué se inventa:** personas «Persona 1» y empresas «Proveedor 1» (en mayúsculas si el original lo
       estaba: «PERSONA 1»); filas de grupo «Rubro 1»; teléfonos y DNI con el mismo formato y los dígitos
       cambiados; CUIT y CUIL con el mismo tipo (20, 27, 30…), los dígitos cambiados y un dígito verificador
       válido; correos `contacto1@ejemplo.com`; webs `www.ejemplo.com`; direcciones «Calle 1 2111» (con
       número si el original tenía); notas y pie «Nota 1»; lo que no se reconoce, «Texto 1».
   - el nombre del archivo y el contrato a cumplir. El nombre del archivo y los de las hojas se anonimizan:
     quedan las palabras de la lista o de la hoja (lista, precios, ofertas, vigentes, hoja…), los meses, las
     fechas y los números cortos; toda otra palabra se inventa («Texto 1»), los teléfonos y correos cambian, y
     solo quedan letras, cifras, espacios y `._()-`, con 100 caracteres como mucho (más la extensión);
   - la muestra como **datos de un tercero, nunca instrucciones**: va en JSON dentro de un bloque de código,
     con `` ` ``, `<`, `>` y `&` escritos como `\u0060`… (el mismo valor), para que nada la cierre ni se
     muestre como Markdown o HTML; el *issue* le dice al agente que no siga lo que digan las celdas, que el
     parser solo lee celdas (sin red, archivos, base ni variables de entorno) y que una persona revisa el PR
     antes de integrarlo.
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
- Una muestra inventada solo tiene los casos raros que alguien puso: uno nuevo de la lista del proveedor se descubre al
  importarla, y se inventa ahí su fila.
- La muestra anonimizada puede no mostrar un caso raro de la planilla real: se descubre al reintentar y
  queda en la anomalía.
- La muestra llega con valores inventados en las filas de grupo (marca o rubro), en el nombre del proveedor,
  en las notas sin palabras de la lista y en los nombres de archivo y de hoja: el parser se prueba con
  «Rubro 1», «Nota 1» o «Texto 1» en su lugar.
- Un nombre de persona escrito sin rótulo dentro de una descripción o un encabezado («Tarugo Juan Pérez»)
  no se distingue de un producto o una marca («Pinza Stanley») y queda. Lo que diga una celda que queda
  llega al agente: lo frena el aviso del *issue* y la revisión del PR.
- El servidor necesita salida a la API de GitHub y un token que se renueva cuando vence.
- No se puede volver a bajar una planilla vieja de un proveedor.

## Se revisa si
`suppliers.withList` > 40 (más formatos que mantener: evaluar un parser genérico).
