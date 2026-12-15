# Architecture Decision Records (ADR)

Cada decisión técnica relevante se registra como un ADR numerado. Un ADR aceptado no se edita:
si cambia la decisión, se crea uno nuevo que lo **reemplaza**.

Estados: `Preliminar (OK)` → `Aceptado` | `Rechazado` | `Reemplazado por ADR-XXXX`.

Los ADR 0001–0005 son **preliminares** (tipo OK, Constitución art. 2.3): la fase de arquitectura
general los revisa. Los ADR 0006–0011 salen del **diseño arquitectónico de UI** (art. 2.1.1); el 0012, de la
**planificación** (art. 2.1.4).

| ADR | Título | Estado |
|---|---|---|
| [0000](0000-plantilla.md) | Plantilla | — |
| [0001](0001-especificacion-como-fuente-de-verdad.md) | Especificación en Markdown dentro del repo como fuente de verdad (SDD) | Preliminar (OK) |
| [0002](0002-aplicacion-web-progresiva.md) | Aplicación web progresiva (PWA) única para laptop y celular | Preliminar (OK) |
| [0003](0003-autenticacion-google-y-passkeys.md) | Login con Google + passkeys (huella) y login en laptop por QR | Preliminar (OK) |
| [0004](0004-lectura-de-remitos-con-ia.md) | Lectura de remitos y facturas con un modelo de IA con visión | Preliminar (OK) |
| [0005](0005-parsers-como-codigo-generado-por-ia.md) | Parsers de listas de precios como código generado por IA | Preliminar (OK) |
| [0006](0006-ui-preact-signals-typescript.md) | UI con Preact, Signals y TypeScript | Aceptado (diseño de UI) |
| [0007](0007-ui-css-tokens-y-temas.md) | CSS: tokens, capas y CSS Modules | Aceptado (diseño de UI) |
| [0008](0008-ui-estructura-de-src.md) | Estructura de `src/` y regla de dependencias | Aceptado (diseño de UI) |
| [0009](0009-ui-celular-y-computadora.md) | Un componente para celular y computadora | Aceptado (diseño de UI) |
| [0010](0010-ui-comparacion-visual-provisoria.md) | Comparación visual provisoria contra la maqueta | Reemplazado por ADR-0015 |
| [0011](0011-ui-verificacion-publicacion-y-formato.md) | Revisión automática, publicación del frontend y formato del código | Aceptado (diseño de UI); punto 2 reemplazado por ADR-0015 |
| [0012](0012-ui-piezas-del-negocio-compartidas.md) | Piezas del negocio compartidas entre funcionalidades | Aceptado (planificación) |
| [0013](0013-ui-iconos-de-la-maqueta.md) | Íconos: los SVG de la maqueta | Aceptado (construcción) |
| [0014](0014-ui-animaciones-sin-limite-de-propiedades.md) | Animaciones: cualquier propiedad que mejore la experiencia | Aceptado (construcción) |
| [0015](0015-ui-sin-maqueta.md) | Sin maqueta: la aplicación aprobada es la referencia visual | Aceptado (construcción) |
| [0016](0016-ui-pruebas-visuales.md) | Pruebas visuales: capturas de la aplicación aprobada | Propuesto (construcción) |
