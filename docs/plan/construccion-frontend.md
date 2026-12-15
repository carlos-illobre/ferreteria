# Plan de construcción del frontend

- **Estado:** aprobado por el responsable (Constitución 2.1.4).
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
- **Cada tarea incluye el celular** de sus pantallas, con los mismos componentes. El celular tiene
  todo lo que tiene la computadora, adaptado al celular, salvo las ayudas «?» y la cámara
  (lineamientos, «Computadora y celular»). Las diferencias con la maqueta del celular que salgan de
  esa regla o de compartir componentes se aceptan (ADR-0009).
- **El orden va de lo que usa todo a lo que usa poco.** Primero el tema y el marco, porque los usan
  las 20 pantallas. Después Vender, que es lo más importante y estrena la mayoría de las piezas del
  negocio. Después, cada pantalla reutiliza lo anterior y suma poco.
- **Primero de a una tarea, después en paralelo.** De T0 a T4 trabaja un solo agente, de a una tarea
  por vez. Desde T5, todos los agentes que puedan trabajar a la vez sin pisarse (ver «Trabajo en
  paralelo»).

## Las tareas

| # | Tarea | Depende de | Qué entra |
|---|---|---|---|
| T0 | Infraestructura | — | Revisión automática, publicación y formato (ADR-0011), con el control de peso de la primera carga (menos de 60 KB gzip de JS, ADR-0006); comparador con la maqueta (`tools/mockup-diff`, ADR-0010) y `?case=`; esqueleto de la aplicación (arranque, y las 20 rutas y el menú ya registrados, cada pantalla con «todavía no está»); regla de ESLint de `domain/`. Sin pantallas. |
| T1 | Tema, marco y **Configuración** (CU-02) | T0 | Ver el detalle abajo. |
| T2 | **Vender**: armar la venta y cobrarla (CU-09, CU-07) | T1 | Renglones, total y cobro. Ver el detalle abajo. |
| T3 | **Vender**: las ventanas (CU-06, CU-09) | T2 | Escanear con la cámara o con el celular (código conocido y desconocido); la ficha del producto; actualizar el código de barras; la foto agrandada con el botón para actualizarla. |
| T4 | **Productos** y **Ficha de producto** (CU-06, CU-07, CU-08) | T3 | Piezas nuevas: el selector de proveedor (20 o más); la ubicación y el stock mínimo; dar de baja unidades; mandar un producto al pedido. |
| T4b | Piezas genéricas que faltan | T4 | Completa `lib/ui` con lo que usan las pantallas que faltan, antes del trabajo en paralelo. |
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
  T0 --> T1 --> T2 --> T3 --> T4 --> T4b
  T4b --> A["Ola A: T5 · T6 · T7 · T10 · T11 · T12 · T13"]
  A --> B["Ola B: T8 · T9 (después de T7)"]
```

Todas las tareas desde T5 esperan a T4b, además de las dependencias de la tabla. Dentro de la
etapa en paralelo, las tareas pueden cambiar de ola si el responsable prefiere ver antes otra
pantalla, siempre que respeten esas dependencias.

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
  - la ayuda «?» con su globo;
  - la tostada con Deshacer;
  - Overlay (ventana en la computadora, hoja en el celular), Menu y Popover.
- **AppFrame:**
  - en la computadora: menú lateral con «Más» y cabecera (título, volver y acciones; sin menú «…»,
    lineamientos [SI]);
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

## Trabajo en paralelo

**De T0 a T4, un solo agente, de a una tarea por vez.** Esas tareas arman la base que usa todo lo
demás (tema, piezas genéricas, marco, Vender y Productos), y es donde más se corrige: al construir
una pantalla y en cada revisión se ajustan piezas de la base. Si otros agentes trabajaran sobre esa
base mientras cambia, habría que rehacer su trabajo. Mientras el responsable revisa un PR, el agente
arranca la tarea siguiente en un branch nuevo, si no depende de lo que se está revisando.

**Antes de pasar a paralelo, un PR chico (T4b)** completa `lib/ui` con las piezas genéricas que usan
las pantallas que faltan y todavía no existen. Desde ahí, las tareas en paralelo solo usan `lib`, no
le agregan nada. Si aparece una pieza que faltó, va en un PR chico propio antes de seguir.

**Desde T5, la mayor cantidad de agentes que puedan trabajar a la vez** sin repetir trabajo ni
rehacer el de otro: arranca toda tarea cuyas dependencias ya están mergeadas. El ritmo de revisión
del responsable no limita cuántos agentes trabajan.

| Ola | Tareas en paralelo | Por qué |
|---|---|---|
| A | T5 · T6 · T7 · T10 · T11 · T12 · T13 | Solo dependen de lo que ya está (T1 a T4b). |
| B | T8 · T9 | Usan el calendario, cuya dueña es T7: arrancan cuando se mergea T7. |

Reglas de la etapa en paralelo:
- **Una tarea por agente**, cada una en su branch y en su propia copia del repositorio. El agente
  coordinador le pasa al resto un brief: qué tarea hace, qué piezas puede usar y qué no puede tocar.
- **Cada pieza de `domain/` tiene una sola tarea dueña** (la tabla de tareas dice cuál). Una tarea que
  la necesita espera a que se mergee la de su dueña.
- **Cada tarea toca solo su carpeta** y la línea de su pantalla en las rutas, que ya existen desde T0.
- **El coordinador corre la comparación con la maqueta** en cada PR antes de pasarlo a revisión.
  Cuando se mergea un PR de la ola, actualiza los otros branches.
- **Lo compartido lo cambia solo el coordinador.** Si una tarea necesita un cambio en `lib/`, en el
  marco, en una pieza de `domain/` que no es suya o en el glosario, no lo hace: lo propone en su
  informe y el coordinador lo resuelve en un PR chico propio.

## Cómo se verifica cada tarea

Ninguna tarea se da por terminada sin todo esto, y el resultado va en el PR:

1. **Revisión automática en verde:** lint, tipos, formato, build y peso de la primera carga (ADR-0011, ADR-0006).
2. **Igual a la maqueta de computadora (ADR-0010):**
   - se compara cada caso del panel «Estados» de las pantallas de la tarea;
   - en claro y en oscuro, a 1366 × 768, píxel por píxel;
   - con las animaciones congeladas y las fuentes ya cargadas.

   El objetivo es 0 píxeles distintos fuera de la tolerancia. Lo que no llegue a 0 se corrige o se
   explica en el PR con la captura de la diferencia.
3. **El celular:**
   - capturas en claro y en oscuro, a 390 × 844, puestas al lado de la maqueta del celular;
   - se revisa que tenga todo lo de la computadora (salvo las ayudas «?» y la cámara);
   - las diferencias que queden se listan en el PR;
   - todo cambio en el celular que se aparte de la maqueta se consulta antes con capturas de
     «actual» contra «con cambios».
4. **Las animaciones** (son muy importantes): cada animación de la maqueta está en la app, en
   computadora y celular (entradas, números que cuentan, titileos, capas que abren y cierran, realces).
   Se revisa con cuadros o videos de la maqueta al lado de la app, y se suman las que mejoren la
   experiencia (ADR-0014), entre ellas las View Transitions (ver «Lo aprendido en T2 y T3»).
5. **Funciona como la aplicación:** un script de Playwright recorre los clics de la tarea: abrir y
   cerrar cada capa, Esc, Enter y Deshacer donde corresponde (RNF-08) (sin atajos con Alt: lineamientos
   [SI]). Es
   provisorio, como la comparación: no queda como prueba permanente.
6. **Sin errores en la consola ni scroll horizontal**, en computadora y celular.
7. **Publicada:** el PR trae el link a la versión navegable de su rama.
8. **Trazable:**
   - el PR lista los requisitos y los casos de uso que cubre;
   - cada pantalla los cita en su primera línea (Constitución 1.3).

## Lo aprendido en T2 y T3 (vale para todas las tareas que siguen)

- **El celular tiene todo lo de la computadora**, adaptado al celular, salvo las ayudas «?» y la
  cámara (Constitución 2.1.3). Lo que se aparte de la maqueta del celular se muestra al responsable
  con capturas de «actual» contra «con cambios» y se sube al PR solo cuando lo aprueba.
- **Las animaciones son muy importantes.** Están todas las de la maqueta: entradas escalonadas,
  números que cuentan, titileo del número que cambia (se agranda y toma el color de la marca),
  apertura y cierre de ventanas, hojas, globos y avisos, realces y brillos. Se suman las que mejoren
  la experiencia; las nuevas se muestran en video y se suben cuando el responsable las aprueba.
- **View Transitions** (`lib/motion/viewTransition`) donde algo cambia de lugar o de forma: un
  elemento que se convierte en otro (la miniatura en la foto grande, un nombre en el título de su
  ficha), listas que se reacomodan al sumar o sacar, el cambio de pantalla con el marco quieto y una
  tarjeta que se transforma en otra. Las capas y barras quedan por encima de lo que se mueve.
- **Todo se apaga** con el interruptor de Animaciones y con «reducir movimiento».
- **Las ventanas se comparan abiertas**, una por una, contra la maqueta (0 píxeles), además de los
  estados quietos; el comparador usa los nombres de caso de la maqueta.
- **Las piezas del negocio** se reusan de `domain/` (escanear, ficha, código de barras, foto); una
  pieza nueva que van a usar otras pantallas va ahí.
- **Licencias:** se revisan solo si la tarea agrega una librería nueva (Constitución 8.7).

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
