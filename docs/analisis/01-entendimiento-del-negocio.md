# 01 — Entendimiento del negocio (borrador v0.1)

> Documento del Business Analyst. Resume lo relevado en la primera entrevista y lo que se
> interpretó de ella. Todo lo marcado con **[SUPUESTO]** está pendiente de validación en
> [`02-preguntas-abiertas.md`](02-preguntas-abiertas.md).

## 1. Situación actual (AS-IS)

- Ferretería de barrio, **una sucursal**, **un empleado** que atiende clientes y proveedores.
- Condición fiscal: **Responsable Inscripto** → puede emitir Factura A y B.
- **No hay sistema ni planillas propias.** Las ventas se anotan a mano en un cuaderno.
- **No hay registro de inventario.** No se sabe cuánto hay de cada producto.
- **Precio de venta** se calcula en el mostrador:
  1. se busca el producto en la planilla Excel del proveedor (lista de precios);
  2. se toma el precio de lista menos los descuentos que hizo el proveedor en la compra;
  3. se le suma un porcentaje de ganancia que depende del valor del producto
     (productos baratos ~ porcentajes altos; productos caros ~ porcentajes bajos);
  4. se redondea **hacia arriba** a múltiplo de $1000 para evitar vueltos.
- Hardware disponible: laptop con wifi en el local, celular del empleado, VPS en Oracle Cloud.

## 2. Objetivo (TO-BE)

Que en **~6 meses** de uso el inventario registrado coincida con el real, de forma
**incremental**, sin parar el negocio para hacer un inventario completo:

- las **ventas** descuentan stock (aunque el producto todavía no haya sido contado);
- las **recepciones de mercadería** suman stock;
- en los tiempos muertos el empleado **cuenta y registra** productos de a poco.

Además: conocer las ventas de cada día/semana/mes/año y si el negocio es rentable.

**Principio rector de UX:** al empleado le tiene que resultar **más fácil usar el sistema que el
cuaderno**. Se evita la carga manual de datos; cada excepción debe estar justificada.

## 3. Actores

| Actor | Descripción | Dispositivos |
|---|---|---|
| **Vendedor** (empleado) | Vende, recibe mercadería, cuenta stock, arma pedidos. Sin conocimientos informáticos. | Laptop + celular |
| **Administrador** | Instala y mantiene el sistema, da de alta usuarios, crea parsers de listas, configura reglas globales. | Laptop |
| **Consultor / Dueño** | Solo lectura de indicadores del negocio: ventas, compras, pagos, cobros, rentabilidad. | Cualquiera |
| **Cliente con cuenta corriente** | No usa el sistema. Es una entidad que se registra. | — |
| **Proveedor** | No usa el sistema. Entrega listas de precios Excel, remitos y facturas. | — |
| **Google** (sistema externo) | Proveedor de identidad (login). | — |

## 4. Módulos identificados

| # | Módulo | Prioridad declarada |
|---|---|---|
| M1 | **Listas de precios de proveedores**: importación de Excel, parsers por proveedor/formato, creación de parsers nuevos, catálogo buscable | **CORE** |
| M2 | **Ventas**: búsqueda (texto, código de barras, voz), cálculo de precio con fórmula visible, precio manual, factura A/B, medio de pago | Alta |
| M3 | **Inventario**: stock por producto, alta incremental, conteos | Alta |
| M4 | **Compras / Pedidos a proveedores**: registro interno de pedidos y fecha esperada de llegada | Media |
| M5 | **Recepción de mercadería**: foto de remito/factura → lectura automática → verificación del empleado → ingreso de stock | Alta |
| M6 | **Clientes con cuenta corriente**: alta, deuda, historial, cancelación de deuda | Media |
| M7 | **Reportes**: ventas por día/semana/mes/año con gráficos; indicadores para el dueño | Media |
| M8 | **Anomalías**: registro de eventos extraños (ej. vender con stock cero) | Media |
| M9 | **Usuarios y acceso**: login con Google, alta de correos autorizados, huella vía celular, login en desktop por QR | Alta |
| M10 | **Configuración** (preferencias del usuario) y **Administración** (parámetros globales) | Media |

## 5. Reglas de negocio relevadas (versión inicial)

- **RN-01** El precio de venta sugerido = costo × (1 + % ganancia), redondeado hacia arriba al
  múltiplo configurado (por defecto $1000).
- **RN-02** El costo = precio de lista del proveedor − descuentos del proveedor. **[SUPUESTO: falta definir IVA y origen de los descuentos]**
- **RN-03** El % de ganancia se elige de un conjunto fijo según tramos de precio. **[CONTRADICCIÓN: se mencionó 200/100/50/25 y también 300% para tornillos]**
- **RN-04** La fórmula completa del precio debe estar a la vista del vendedor.
- **RN-05** El vendedor puede ingresar un precio manual (excepción temporal, a eliminar cuando la fórmula esté validada).
- **RN-06** Se recuerda por producto el último % elegido y el último precio manual, y se proponen en la siguiente venta.
- **RN-07** Se puede vender un producto con stock 0 o no inventariado; la venta se registra, el stock se actualiza y se genera una **anomalía**.
- **RN-08** Medios de pago: efectivo, Mercado Pago, débito, crédito, cuenta corriente. Nunca se guardan datos de tarjeta.
- **RN-09** Cuenta corriente solo para clientes previamente dados de alta (con compromiso de pago demostrado).
- **RN-10** Solo pueden ingresar los correos Gmail autorizados por el administrador. El primer administrador se carga en la instalación.
- **RN-11** Configuración = afecta solo al usuario logueado. Administración = afecta a todos.

## 6. Interpretaciones y correcciones detectadas

| # | Texto original | Interpretación |
|---|---|---|
| I-1 | "registrar pedidos a los clientes" (sección compras) | Se interpreta como **pedidos a proveedores**. |
| I-2 | Porcentajes 200/100/50/25 vs. "tornillo usa 300%" | Contradicción: ver pregunta P-PR-03. |
| I-3 | "listas Excel" | Se asume .xlsx y .xls; ver si también llegan CSV/PDF. |
| I-4 | "huella digital para loguearse" | Se interpreta como **passkeys (WebAuthn)**, que usan el lector biométrico del celular. Ver ADR-0003. |
| I-5 | "productos disponibles para vender aunque no estén en el inventario" | El **catálogo** (lo que venden los proveedores) y el **inventario** (lo que hay en el local) son conceptos separados. Un producto del catálogo puede no tener stock registrado. |

## 7. Concepto clave propuesto: stock "desconocido" vs. stock "cero"

Al inicio **ningún producto está contado**. Proponemos distinguir tres estados de inventario por producto:

| Estado | Significado | ¿Vender genera anomalía? |
|---|---|---|
| **No inventariado** | Nunca se contó; la cantidad real es desconocida. Las ventas y recepciones igual se registran como movimientos. | A definir (P-IN-01) |
| **Inventariado** | Se contó al menos una vez; la cantidad del sistema se considera confiable. | Solo si la cantidad queda negativa |
| **Inventariado en cero** | Se contó y no hay. | Sí |

Esto permite medir el **avance hacia el objetivo de 6 meses** (% de productos/valor inventariado)
sin llenar la pantalla de anomalías el primer día. Ver P-IN-01 a P-IN-04.

## 8. Glosario (borrador)

| Término | Definición |
|---|---|
| **Lista de precios** | Archivo Excel entregado por un proveedor con sus productos y precios. |
| **Parser** | Regla que sabe leer un formato particular de lista de precios y convertirlo al modelo de Ferrebress. |
| **Catálogo** | Conjunto de productos que ofrecen los proveedores, obtenido de las listas importadas. |
| **Producto** | Artículo que la ferretería vende. Puede estar vinculado a uno o más ítems de catálogo. **[SUPUESTO]** |
| **Inventario / Stock** | Cantidad de cada producto presente físicamente en el local. |
| **Costo** | Precio de lista menos descuentos del proveedor. |
| **% de ganancia (markup)** | Porcentaje que se suma al costo para obtener el precio de venta. |
| **Pedido** | Registro interno de una compra solicitada a un proveedor. |
| **Recepción** | Ingreso de mercadería al local, respaldado por remito o factura. |
| **Remito** | Documento del proveedor que acompaña la mercadería entregada. |
| **Cuenta corriente** | Modalidad de venta a crédito para clientes autorizados. |
| **Anomalía** | Evento registrado por el sistema que se aparta de lo esperado y merece revisión. |
| **Configuración** | Preferencias del usuario logueado. |
| **Administración** | Parámetros globales del sistema. |
