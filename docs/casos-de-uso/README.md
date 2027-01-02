# Casos de uso

Cada caso de uso (CU) es una **unidad de trabajo para un agente**: agrupa requisitos fuertemente
relacionados y es lo bastante chico para que varios agentes trabajen en paralelo. Un agente lee solo
su archivo de CU, los requisitos que cita y la [Constitución](../constitucion.md).

**Cobertura:** cada RF está en un solo CU, salvo RF-VE-04 (medios de pago), repartido entre CU-09 y
CU-14 (cuenta corriente). Los RNF aplican a todos los CU (RNF-06: todo CU funciona en celular y laptop, salvo CU-24).

## Casos de uso

| CU | Nombre | Requisitos | Depende de (dura) | Depende de (blanda) |
|---|---|---|---|---|
| [CU-01](CU-01-acceso-y-usuarios.md) | Acceso y usuarios | US-01, 02, 05, 08 a 14 | — | — |
| [CU-02](CU-02-parametros-y-preferencias.md) | Parámetros y preferencias | CF-01 a 04, 16, 17 | — | CU-01 |
| [CU-03](CU-03-anomalias.md) | Anomalías | AN-01 a 09 | CU-19 | CU-01, CU-02 |
| [CU-04](CU-04-importacion-de-listas.md) | Importación de listas (core) | LP-01 a 07, 09, 10, 12, 14, 18 | CU-03 | CU-02 |
| [CU-05](CU-05-parsers-iniciales.md) | Lectura de las listas de muestra | LP-11, 13, 20 | CU-04 (motor de recetas) | — |
| [CU-06](CU-06-busqueda-de-productos.md) | Búsqueda y códigos de barras | LP-08, LP-19, VE-01, VE-10, US-04, 06, 07, IN-11, 14 | CU-04 | CU-01 |
| [CU-07](CU-07-calculo-de-precio.md) | Cálculo del precio | PR-01 a 04, 07 a 09, 11, 12, LP-17 | CU-04 | CU-02, CU-12 |
| [CU-08](CU-08-stock.md) | Stock y valorización | IN-01 a 03, 09 | CU-04 | — |
| [CU-09](CU-09-venta.md) | Venta en mostrador | VE-02 a 04, 06, 07, PR-05, 06, 10, 13 | CU-03, CU-06, CU-07, CU-08 | — |
| [CU-10](CU-10-postventa-y-caja.md) | Postventa y caja | VE-05, 08, 09, 12, 13 | CU-09 | — |
| [CU-11](CU-11-conteo-y-ajustes.md) | Conteo y ajustes | IN-04 a 08, 10, 12, 13 | CU-03, CU-06, CU-08 | — |
| [CU-12](CU-12-pedidos.md) | Pedidos a proveedores | CO-01, 05, 06, LP-15, 16 | CU-04, CU-06 | — |
| [CU-13](CU-13-recepcion.md) | Recepción de mercadería | CO-02, 03, 07 a 09 | CU-03, CU-08, CU-12 | — |
| [CU-14](CU-14-cuenta-corriente.md) | Cuenta corriente | CC-01 a 07, VE-04 (parcial) | CU-07, CU-09 | — |
| [CU-15](CU-15-egresos.md) | Facturas de proveedores y costos fijos | CO-04, RE-03 | — | CU-02, CU-13 |
| [CU-16](CU-16-reportes.md) | Reportes y panel | RE-01, 02, 04, 05 | — | CU-09 a CU-15 |
| [CU-17](CU-17-errores-y-mejoras.md) | Sugerencias | EM-01 a 08 | — | CU-01 |
| [CU-18](CU-18-comportamiento-comun.md) | Comportamiento común | GE-01 a 09 | — | CU-01 |
| [CU-19](CU-19-roles-y-permisos.md) | Roles y permisos (ampliación del MVP) | US-03, 15 a 30 | CU-01 | Todos (cada uno declara sus permisos) |
| [CU-20](CU-20-copias-de-seguridad.md) | Copias de seguridad (ampliación) | CF-05 a 15, 18 a 20 | CU-19 | CU-02 |
| [CU-21](CU-21-auditoria.md) | Auditoría: quién hizo qué (ampliación) | AU-01 a 22 | CU-19, CU-20 | CU-02, CU-03; todos (cada ruta que cambia algo declara su acción) |
| [CU-22](CU-22-procesos-del-negocio.md) | Procesos del negocio: diagramas BPMN (ampliación) | PN-01 a 21 | CU-19 | CU-02, CU-20, CU-21 |
| [CU-23](CU-23-preproduccion.md) | Preproducción (ampliación) | CF-21 a 26 | CU-20 | — |
| [CU-24](CU-24-teclado.md) | Usar la aplicación con el teclado (ampliación) | TE-01 a 38 | — | CU-02, CU-19, CU-21 |
| [CU-25](CU-25-sin-internet.md) | Seguir vendiendo sin internet (ampliación) | SC-01 a 35 | CU-03, CU-06, CU-09 | CU-02, CU-10 a 14, CU-18, CU-21 |
| [CU-27](CU-27-ver-planillas.md) | Ver la planilla de un proveedor (ampliación) | VP-01 a 31 | CU-04 | CU-06, CU-07, CU-19, CU-24 |
| [CU-26](CU-26-recibos-de-sueldo.md) | Recibos de sueldo (ampliación) | RS-01 a 63 | CU-19, CU-21 | CU-15, CU-18, CU-20, CU-28 |
| [CU-28](CU-28-correo-del-negocio.md) | Correo del negocio (ampliación) | CR-01 a 14 | CU-19, CU-21 | CU-03, CU-20 |

- **Dura:** el CU necesita el código o los datos del otro para funcionar.
- **Blanda:** se puede desarrollar con un sustituto (usuario simulado, valores por defecto, datos de
  prueba) y se integra cuando el otro CU existe.

## Grafo de dependencias

```mermaid
graph LR
  CU01[CU-01 Acceso] -.-> CU02[CU-02 Parámetros]
  CU01 -.-> CU03[CU-03 Anomalías]
  CU19 --> CU03
  CU02 -.-> CU03
  CU03 --> CU04[CU-04 Importación]
  CU04 --> CU05[CU-05 Listas de muestra]
  CU04 --> CU06[CU-06 Búsqueda]
  CU04 --> CU07[CU-07 Precio]
  CU04 --> CU08[CU-08 Stock]
  CU03 --> CU09[CU-09 Venta]
  CU06 --> CU09
  CU07 --> CU09
  CU08 --> CU09
  CU09 --> CU10[CU-10 Postventa y caja]
  CU06 --> CU11[CU-11 Conteo]
  CU08 --> CU11
  CU06 --> CU12[CU-12 Pedidos]
  CU12 -.-> CU07
  CU12 --> CU13[CU-13 Recepción]
  CU08 --> CU13
  CU07 --> CU14[CU-14 Cuenta corriente]
  CU09 --> CU14
  CU13 -.-> CU15[CU-15 Egresos]
  CU15 -.-> CU16[CU-16 Reportes]
  CU14 -.-> CU16
  CU10 -.-> CU16
  CU11 -.-> CU16
  CU01 -.-> CU17[CU-17 Sugerencias]
  CU01 -.-> CU18[CU-18 Comportamiento común]
  CU01 --> CU19[CU-19 Roles y permisos]
  CU19 --> CU20[CU-20 Copias de seguridad]
  CU02 -.-> CU20
  CU19 --> CU21[CU-21 Auditoría]
  CU20 --> CU21
  CU20 --> CU23[CU-23 Preproducción]
```
Línea continua: dependencia dura. Punteada: blanda.

## Olas de trabajo en paralelo

Según las dependencias duras. Dentro de una ola, los CU se pueden hacer en paralelo.

| Ola | CU en paralelo |
|---|---|
| 1 | CU-01, CU-02, CU-03, CU-15, CU-17, CU-18 |
| 2 | CU-04 (el **contrato de parser** primero, porque destraba CU-05) |
| 3 | CU-05 (3 parsers en paralelo), CU-06, CU-07, CU-08 |
| 4 | CU-09, CU-11, CU-12 |
| 5 | CU-10, CU-13, CU-14 |
| 6 | CU-16 |
| Ampliación | CU-19, sobre la aplicación ya construida |
| Ampliación | CU-20, después de CU-19 |
| Ampliación | CU-21, después de las copias de seguridad (CU-20) |
| Ampliación | CU-22, en cualquier momento: CU-19 ya está |
| Ampliación | CU-23, con CU-20 construido (su restauración por SSH) |
| Ampliación | CU-24, en cualquier momento: las flechas primero y los atajos después |

**Condición previa al paralelismo:** el **modelo de datos común** (producto, lista, movimiento de stock,
venta, pedido, anomalía, parámetro) lo deja completo la tarea B2 del
[plan de construcción](../plan/construccion.md), con los servicios comunes de B3, antes de las rebanadas
en paralelo. Con el modelo y los datos inventados ya hechos, las olas del plan reemplazan a las de esta
tabla.

## Responsabilidades compartidas
- **Anomalías:** CU-03 da el mecanismo; cada CU registra las suyas (sección "Anomalías que genera").
- **Parámetros:** CU-02 da el mecanismo; cada CU registra los suyos (sección "Parámetros").
- **Buscador:** CU-06 lo provee para venta, conteo y compra.
- **Fórmula explicada:** CU-07 la provee para venta y cuenta corriente.
- **Errores, conexión, versión, cámara y lectura de fotos:** CU-18 los provee para todos.
