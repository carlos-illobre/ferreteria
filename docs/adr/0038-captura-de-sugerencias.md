# ADR-0038 — Captura de Sugerencias: la pantalla dibujada en el navegador

- **Estado:** Aceptado (arquitectura)
- **Fecha:** 2026-12-16
- **Requerimientos relacionados:** RF-EM-01, RF-EM-02, RF-EM-03, RF-EM-04, CU-17; RNF-12, RNF-13, RNF-14; ADR-0006,
  ADR-0026

## Contexto
El botón de reportar abre el formulario con la **captura de la pantalla actual** ya adjunta (RF-EM-02):
en el celular, de la pantalla; en la laptop, de la ventana de la aplicación (CU-17). Reportar nunca
interrumpe la tarea. Supuesto (RNF-20): `js.firstLoad` < 100 KB.

## Alternativas consideradas
| Alternativa | A favor | En contra |
|---|---|---|
| **Dibujar el DOM en una imagen** (`modern-screenshot`, MIT), cargada al tocar el botón | Sin permisos ni diálogos; igual en Android y Windows; no suma a la primera carga | Aproxima algunos efectos de CSS; no captura el video de la cámara |
| API de captura de pantalla (`getDisplayMedia`) | Imagen exacta | Pide permiso y elegir ventana cada vez; no está en Android |
| Captura del sistema adjuntada a mano | Sin código | Varios pasos: contradice RF-EM-02 |
| Guardar el estado de la pantalla y dibujarla en el servidor | Exacta | Navegador en el servidor; mucha memoria y código |

## Decisión
1. Al tocar el botón, la aplicación carga `modern-screenshot` con `import()` (fuera de la primera carga;
   `pnpm size` lo verifica) y dibuja `document.body` antes de abrir el formulario.
2. La imagen se achica en el dispositivo (WebP, tamaño y calidad de la tabla de ADR-0026) y viaja con
   el reporte.
3. Las capturas se guardan **mientras el reporte las tenga** (RF-EM-03, RF-EM-06). Un reporte nombra solo capturas que subió la misma cuenta en el
   último día (`shotUploads`, en memoria): quien lo mandó las ve sin permiso, y nombrar un archivo ajeno se lo abriría (RF-EM-07).
4. El video de la cámara (lectura de códigos, fotos) no sale en la captura: queda su recuadro oscuro; se acepta.
5. Nada de la captura se pide al sitio como estilo en línea ni se vuelve a leer de una dirección `blob:`: la
   Content-Security-Policy (ADR-0043 §3) lo bloquea. Las letras van con sus archivos adentro (`captureFonts`) y las
   imágenes hechas en el dispositivo se dibujan de nuevo (`captureLocalImage`).
6. **Marcar la captura (RF-EM-04)** es una pieza del kit, `MarkPicture`, sin librería de dibujo: un `<canvas>` con los puntos de la
   propia imagen, que la página solo muestra más grande o más chica. Todo lo dibujado se guarda en puntos de la imagen: el tamaño de la
   ventana, el zoom, la densidad de la pantalla y girar el celular no lo mueven, y lo que se ve es lo que se manda.
7. El reporte guarda en memoria la captura sin marcas y los pasos del dibujo; «Listo» hace una imagen nueva desde la captura sin marcas (WebP, la
   misma medida y la calidad de ADR-0026). Al servidor llega solo esa imagen: no cambian ni el pedido ni sus límites.
8. `MarkPicture` se baja la primera vez que se abre una captura, no antes: fuera de la primera carga y de lo que se adelanta.

## Justificación
- **Batería, datos y velocidad:** la librería se baja solo al reportar.
- **Agentes y KISS:** una función `captureScreen()` en `src/frontend/lib/`; sin permisos que explicar.

## Lo que se pierde
- La captura puede diferir en detalles (sombras, desenfoques) de lo que se ve.

- Una vez mandado el reporte, las marcas no se separan de la captura.

## Se revisa si
Los reportes traen capturas que no sirven para entender el error.
