# ADR-0038 — Captura de Sugerencias: la pantalla dibujada en el navegador

- **Estado:** Aceptado (arquitectura)
- **Fecha:** 2026-12-16
- **Requerimientos relacionados:** RF-EM-01, RF-EM-02, RF-EM-03; RNF-13, RNF-14; ADR-0026, ADR-0018

## Contexto
El botón de reportar abre el formulario con la **captura de la pantalla actual** ya adjunta (RF-EM-02);
en el celular, de la pantalla; en la laptop, de la ventana de la aplicación (CU-17). Reportar nunca
interrumpe la tarea. Supuestos (RNF-20): `js.firstLoad` < 100 KB.

## Alternativas consideradas
| Alternativa | A favor | En contra |
|---|---|---|
| **Dibujar el DOM en una imagen** (`modern-screenshot`, MIT), cargada al tocar el botón | Sin permisos ni diálogos; anda igual en Android y Windows; no suma a la primera carga | Aproxima algunos efectos de CSS; no captura el video de la cámara |
| API de captura de pantalla (`getDisplayMedia`) | Imagen exacta | Pide permiso y elegir ventana cada vez; en Android no está disponible |
| Captura del sistema y adjuntarla a mano | Sin código | Varios pasos: contradice RF-EM-02 |
| Guardar el estado de la pantalla y dibujarla en el servidor | Exacta | Navegador en el servidor; mucha memoria y código |

## Decisión
1. Al tocar el botón, la aplicación carga `modern-screenshot` con `import()` (fuera de la primera
   carga, `pnpm size` lo verifica) y dibuja `document.body` antes de abrir el formulario.
2. La imagen se achica como las fotos de documentos (WebP, lado mayor 1600 px, ADR-0026) en el
   dispositivo y viaja con el reporte.
3. Las capturas se guardan **mientras exista el reporte** (son parte de RF-EM-03).
4. El video de la cámara (lectura de códigos, fotos) sale en negro en la captura; se acepta.

## Justificación
- **Rendimiento:** la librería se baja solo al reportar; ni batería ni datos en el uso normal.
- **KISS y agentes:** una función `captureScreen()` en `src/frontend/lib/`; sin permisos que explicar.

## Lo que se pierde
- La captura puede diferir en detalles (sombras, desenfoques) de lo que se ve.
- **Se revisa si** los reportes traen capturas que no sirven para entender el error.
