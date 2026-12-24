# Plan de construcción del frontend

- **Estado:** terminado y aprobado. Las 20 pantallas están hechas con componentes de Preact, con datos
  de prueba, y las cuidan las pruebas visuales (ADR-0016). La aplicación aprobada (`src/frontend`) es la
  referencia visual (Constitución 2.1.2, ADR-0015).
- **Marco:** ADR-0006 a ADR-0016 y `src/CONVENTIONS.md`.
- Los cambios de pantalla pendientes de diseño están en
  [`../ux/mapa-de-pantallas.md`](../ux/mapa-de-pantallas.md#cambios-pendientes-de-diseño).

## Cómo se organizó

- **Una tarea, un PR** de una o dos pantallas que van juntas, con las piezas que esas pantallas usan por
  primera vez, cada una en su lugar definitivo: `ui-kit/client/ui` si es genérica; `domain/` si es del negocio y
  la usan varias pantallas (ADR-0012); la carpeta de la pantalla si es solo suya.
- **Cada tarea incluye el celular** de sus pantallas, con los mismos componentes (ADR-0009).
- **De lo que usa todo a lo que usa poco:** tema y marco, después Vender, después el resto.

## Las tareas

| # | Tarea | Depende de | Qué entra |
|---|---|---|---|
| T0 | Infraestructura | — | Revisión automática, publicación y formato (ADR-0011), con el control de peso de la primera carga (menos de 100 KB gzip de JS, ADR-0006); esqueleto de la aplicación (arranque, y las 20 rutas y el menú ya registrados, cada pantalla con un aviso provisorio); regla de ESLint de `domain/`. Sin pantallas. |
| T1 | Tema, marco y **Configuración** (CU-02) | T0 | Ver el detalle abajo. |
| T2 | **Vender**: armar la venta y cobrarla (CU-09, CU-07) | T1 | Renglones, total y cobro. Ver el detalle abajo. |
| T3 | **Vender**: las ventanas (CU-06, CU-09) | T2 | Escanear con la cámara o con el celular (código conocido y desconocido); la ficha del producto; actualizar el código de barras; la foto agrandada con el botón para actualizarla. |
| T4 | **Productos** y **Ficha de producto** (CU-06, CU-07, CU-08) | T3 | Piezas nuevas: el selector de proveedor (20 o más); la ubicación y el stock mínimo; dar de baja unidades; mandar un producto al pedido. |
| T4b | Piezas genéricas que faltan | T4 | Completa `ui-kit/client/ui` con lo que usan las pantallas que faltan, antes del trabajo en paralelo. |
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


## Cómo se verifica un cambio del frontend

Ningún cambio de pantallas se da por terminado sin todo esto, y el resultado va en el PR:

1. **Revisión automática en verde:** lint, tipos, formato, build y peso de la primera carga (ADR-0011, ADR-0006).
2. **Igual a lo aprobado (ADR-0015):** capturas en claro y en oscuro, a 1366 × 768. Todo cambio
   visual que se aparte de lo aprobado se muestra antes al responsable con capturas de «actual»
   contra «con cambios».
3. **El celular:**
   - capturas en claro y en oscuro, a 390 × 844;
   - se revisa que tenga todo lo de la computadora (salvo las ayudas «?» y la cámara);
   - las diferencias que queden se listan en el PR;
   - todo cambio en el celular que se aparte de lo aprobado o de la computadora se consulta antes con
     capturas de «actual» contra «con cambios».
4. **Las animaciones** (son muy importantes): las de la aplicación aprobada se mantienen, en
   computadora y celular (entradas, números que cuentan, titileos, capas que abren y cierran, realces),
   y se suman las que mejoren la experiencia (ADR-0014), sin View Transitions (ver «Reglas que siguen vigentes»).
5. **Funciona como la aplicación:** un script de Playwright recorre los clics del cambio: abrir y
   cerrar cada capa, Esc, Enter y Deshacer donde corresponde (RNF-08) (sin atajos con Alt: lineamientos
   [SI]). No queda como prueba permanente.
6. **Sin errores en la consola ni scroll horizontal**, en computadora y celular.
7. **Publicada:** el PR trae el link a la versión navegable de su rama.
8. **Trazable:**
   - el PR lista los requisitos y los casos de uso que cubre;
   - cada pantalla los cita en su primera línea (Constitución 1.3).

## Reglas que siguen vigentes

- **El celular tiene todo lo de la computadora**, adaptado al celular, salvo las ayudas «?» y la
  cámara (Constitución 2.1.3). Lo que se aparte de lo aprobado en el celular se muestra al responsable
  con capturas de «actual» contra «con cambios» y se sube al PR solo cuando lo aprueba.
- **Las animaciones son muy importantes:** entradas escalonadas, números que cuentan, titileo del número
  que cambia (se agranda y toma el color de la marca), apertura y cierre de ventanas, hojas, globos y
  avisos, realces y brillos. Se suman las que mejoren la experiencia; las nuevas se muestran en video y
  se suben cuando el responsable las aprueba.
- **Sin View Transitions:** no quedan bien. Se usan animaciones comunes de CSS o de JavaScript. La única
  excepción es el fundido al cambiar el modo o la paleta.
- **Todo se apaga** con el interruptor de Animaciones y con «reducir movimiento».
- **Las piezas del negocio** se reusan de `domain/` (escanear, ficha, código de barras, foto); una pieza
  nueva que van a usar otras pantallas va ahí.
- **Lo compartido** (`lib/`, el marco, `domain/`, el glosario) se cambia en un PR chico propio, no dentro
  del PR de una pantalla.
- **Una pieza se comporta distinto en dos pantallas:** manda la vista de computadora; si hay que elegir,
  se pregunta antes de unificarla.
- **Licencias:** se revisan solo si el cambio agrega una librería nueva (Constitución 8.6).
- **Fuera de este plan:** las pruebas unitarias (ADR-0046) y el backend: están en el
  [plan de construcción](construccion.md).
