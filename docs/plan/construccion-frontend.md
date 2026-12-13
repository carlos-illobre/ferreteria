# Plan de construcción del frontend

- **Estado:** propuesta, para aprobar (Constitución 2.1.4).
- **Objetivo:** las 20 pantallas de la maqueta, hechas con componentes de Preact, idénticas a la
  maqueta de computadora y navegables con datos de prueba (Constitución 2.1.2).
- **Marco:** ADR-0006 a ADR-0012 y `src/CONVENTIONS.md`.

## Cómo se divide el trabajo

- **Una tarea es un PR** de una o dos pantallas que van juntas, con las piezas que esas pantallas
  usan por primera vez. Así cada PR se revisa mirando pantallas, no componentes sueltos.
- **Una pieza se construye con la primera pantalla que la necesita**, ya en su lugar definitivo:
  - `lib/ui` si es genérica;
  - `domain/` si es del negocio y la usan varias pantallas (ADR-0012);
  - la carpeta de la pantalla si es solo suya.

  Nada se construye antes de que una pantalla lo use (YAGNI).
- **Cada tarea incluye el celular** de sus pantallas, con los mismos componentes. Las diferencias
  con la maqueta del celular que salgan de compartir componentes se aceptan (ADR-0009).
- **El orden va de lo que usa todo a lo que usa poco.** Primero el tema y el marco, porque los usan
  las 20 pantallas. Después Vender, que es lo más importante y estrena la mayoría de las piezas del
  negocio. Después, cada pantalla reutiliza lo anterior y suma poco.
- **Se trabaja de a una tarea por vez.** Mientras el responsable revisa un PR, el agente arranca la
  tarea siguiente en un branch nuevo, siempre que no dependa de lo que se está revisando.

## Las tareas

| # | Tarea | Depende de | Qué entra |
|---|---|---|---|
| T0 | Infraestructura | — | Revisión automática, publicación y formato (ADR-0011); comparador con la maqueta (`tools/mockup-diff`, ADR-0010) y `?case=`; esqueleto de la aplicación (arranque y rutas); regla de ESLint de `domain/`. Sin pantallas. |
| T1 | Tema, marco y **Configuración** (CU-02) | T0 | Ver el detalle abajo. |
| T2 | **Vender**: armar la venta y cobrarla (CU-09, CU-07) | T1 | Renglones, total y cobro. Ver el detalle abajo. |
| T3 | **Vender**: las ventanas (CU-06, CU-09) | T2 | Escanear con la cámara o con el celular (código conocido y desconocido); la ficha del producto; actualizar el código de barras. |
| T4 | **Productos** y **Ficha de producto** (CU-06, CU-07, CU-08) | T3 | Piezas nuevas: el selector de proveedor (20 o más); la ubicación y el stock mínimo; dar de baja unidades; mandar un producto al pedido. |
| T5 | **Planillas** e **Historial de precios** (CU-04, CU-05) | T4 | Usa el selector de proveedor. |
| T6 | **Inventario** (CU-11) | T3, T4 | Usa el buscador, escanear, dar de baja y la ubicación. |
| T7 | **Pedidos** y **Pedido** (CU-12) | T3, T4 | Pieza nueva: el calendario. |
| T8 | **Recepción** y **Facturas** (CU-13, CU-15) | T4, T7 | Usa el selector de proveedor y el calendario. |
| T9 | **Ventas del día y caja** (CU-10) | T7 | Usa el calendario. |
| T10 | **Clientes** y **Cliente** (CU-14) | T2 | Pieza nueva: el formulario de cliente, con su logo. |
| T11 | **Costos fijos** y **Reportes** (CU-15, CU-16) | T1 | Pieza nueva: el comprobante que se sube y se lee. |
| T12 | **Anomalías**, **Administración** y **Sugerencias** (CU-03, CU-02, CU-17) | T1 | — |
| T13 | **Ingreso** (CU-01) | T2 | Va última porque su muestra viva es Vender en el celular. |

```mermaid
graph LR
  T0 --> T1 --> T2 --> T3 --> T4
  T4 --> T5
  T3 --> T6
  T4 --> T6
  T3 --> T7
  T4 --> T7
  T7 --> T8
  T4 --> T8
  T7 --> T9
  T2 --> T10
  T1 --> T11
  T1 --> T12
  T2 --> T13
```

Desde T4 el orden puede cambiar si el responsable prefiere ver antes otra pantalla. Las
dependencias de la tabla son las que no se pueden saltear.

### Detalle de T1 — Tema, marco y Configuración

Empieza por **Configuración** porque es la pantalla más chica: valida el marco sin otras piezas.
Además, ahí se elige la paleta, el modo y el movimiento, que es justo lo que usan todas las demás.

- **Tema:**
  - los tokens de la maqueta;
  - las cuatro paletas y el modo claro y oscuro, con el fundido;
  - las fuentes locales;
  - apagar las animaciones (por preferencia del sistema o desde Configuración).
- **Piezas básicas de `lib/ui`:**
  - Icon, Button, Pill, Segmented, Field, Input y Select;
  - Card, Notice, Empty y Disclosure;
  - la ayuda «?» con su globo y la tecla que aparece con Alt;
  - la tostada con Deshacer;
  - Overlay (ventana en la computadora, hoja en el celular), Menu y Popover.
- **AppFrame:**
  - en la computadora: menú lateral con «Más» y cabecera (título, volver, acciones y «…»);
  - siempre a la vista: el sol y la luna, el ojito que tapa los números internos, el botón de
    reportar con su ventana, y el aviso de celular conectado;
  - en el celular: barra de abajo.

### Detalle de T2 — Vender: armar la venta y cobrarla

- **La lista:**
  - el buscador de productos;
  - los renglones, con la ganancia, la cantidad, el precio a mano y el costo;
  - sacar un renglón, con Deshacer.
- **El panel de cobro:**
  - el total y «Cómo sale el total»;
  - la factura A o B y el cliente;
  - el medio de pago y Cobrar;
  - la venta cobrada, con Deshacer.
- **Las reglas, en `shared/`:** el precio (costo, IVA, ganancia y descuento), el recargo del medio
  de pago y el redondeo.
- **Los datos de prueba:** productos y clientes.

Vender es la pantalla más grande de la maqueta. Por eso se reparte en dos tareas: T2 tiene lo que
se ve en la pantalla y T3 las ventanas que se abren desde ella. Así cada PR se revisa en un tamaño
razonable.

## Cómo se verifica cada tarea

Ninguna tarea se da por terminada sin todo esto, y el resultado va en el PR:

1. **Revisión automática en verde:** lint, tipos, formato y build (ADR-0011).
2. **Igual a la maqueta de computadora (ADR-0010):**
   - se compara cada caso del panel «Estados» de las pantallas de la tarea;
   - en claro y en oscuro, a 1366 × 768, píxel por píxel;
   - con las animaciones congeladas y las fuentes ya cargadas.

   El objetivo es 0 píxeles distintos fuera de la tolerancia. Lo que no llegue a 0 se corrige o se
   explica en el PR con la captura de la diferencia.
3. **El celular:**
   - capturas en claro y en oscuro, a 390 × 844, puestas al lado de la maqueta del celular;
   - las diferencias que queden se listan en el PR.
4. **Funciona como la aplicación:** un script de Playwright recorre los clics de la tarea: abrir y
   cerrar cada capa, Esc, Enter, las teclas con Alt, y Deshacer en todo lo que cambia datos. Es
   provisorio, como la comparación: no queda como prueba permanente.
5. **Sin errores en la consola ni scroll horizontal**, en computadora y celular.
6. **Publicada:** el PR trae el link a la versión navegable de su rama.
7. **Trazable:**
   - el PR lista los requisitos y los casos de uso que cubre;
   - cada pantalla los cita en su primera línea (Constitución 1.3).

## Fuera de este plan

- Las pruebas unitarias: se escriben después de aprobar los componentes (ADR-0010).
- El backend, la instalación como aplicación en el celular (PWA) y el modo sin conexión.
- Los anchos intermedios y los navegadores que no sean Chrome.
- Borrar la maqueta, el comparador y `?case=`: se hace cuando el responsable apruebe los
  componentes.

## Riesgos

| Riesgo | Qué se hace |
|---|---|
| El suavizado de las letras o una animación impide llegar a 0 píxeles | Se congelan las animaciones, se espera a las fuentes y la tolerancia acepta 2 de diferencia por canal. Si igual queda algo, se explica en el PR. |
| El CSS de la maqueta es grande (más de 1.000 líneas) | Se porta pieza por pieza, cada una a su componente, y nunca entero: así no queda CSS sin usar. |
| Una pieza de la maqueta se comporta distinto en dos pantallas | Manda la maqueta de computadora. Si hay que elegir, se pregunta antes de unificarla. |
| Un PR queda demasiado grande para revisar | Se divide antes de abrirlo, como Vender en T2 y T3. |
