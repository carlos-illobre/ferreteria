# RNF — Requisitos no funcionales

Definidos en la fase de arquitectura general. Marcas de tipo: ver [README](README.md).
Cada número es un **supuesto medido** (RNF-20): si la medición se aparta, se revisa la decisión que
depende de él.

## Producto
- **RNF-02** `[SI]` La interfaz debe estar **terminada y validada antes de entregarla al vendedor**;
  después, los cambios visibles se minimizan para no incomodarlo. No hay fecha objetivo: se prioriza
  acotar la funcionalidad.
- **RNF-03** `[SI]` Español rioplatense; moneda: pesos argentinos.
- **RNF-04** `[SI]` Dispositivos: una **laptop con Windows** y Chrome, con cámara; un **celular
  Android** con Chrome (modelo sin definir). Solo Chrome: no se prueba otro navegador.
- **RNF-05** `[SI]` En el MVP no hay integración con terceros del negocio (proveedores, Mercado
  Pago, bancos, ARCA, clientes): el sistema es de uso interno. ARCA, facturación electrónica y
  obligaciones fiscales quedan fuera.
- **RNF-06** `[SI]` **Todas** las funciones están disponibles en el celular y en la laptop.
- **RNF-07** `[OK]` En el MVP **no se imprime nada**: la ferretería no tiene impresora. Ninguna pantalla
  ofrece imprimir (ni comprobantes, ni pedidos, ni resúmenes, ni reportes).
- **RNF-08** `[SI]` **Deshacer solo donde tiene sentido:** las acciones que no se revierten con el mismo
  control (cancelar un pedido, bloquear un cliente, anular una venta, cobrar, sacar un renglón, dar de
  baja, guardar un conteo) se pueden **deshacer** durante unos segundos, desde el aviso que confirma la
  acción. Los cambios que se revierten con el mismo control (una cantidad, un porcentaje, un precio, una
  preferencia) no llevan Deshacer: llenarían la pantalla de avisos. `[OK]` No es obligatorio en el MVP;
  se mantiene porque no cuesta código en el servidor (ADR-0027).
- **RNF-09** `[OK]` Accesibilidad: alcanza con lo que tiene la interfaz aprobada (contraste, tamaños,
  reducir movimiento).

## Uso y volumen
- **RNF-10** `[OK]` Uso a la vez: **1 laptop + 1 celular**. Local abierto de **lunes a viernes, de 9 a
  17**. Una venta cada 10 minutos (unas **50 por día**), **7 renglones** por venta. **20 proveedores**
  con lista; productos sin límite conocido (supuesto: hasta **50.000**, 20 listas del tamaño promedio de
  las muestras). **10 fotos** de documentos por día.

## Velocidad, datos y batería
- **RNF-11** `[OK]` Tiempos de respuesta (percentil 95, medidos en el dispositivo):
  | Acción | Objetivo |
  |---|---|
  | Resultado de la búsqueda de un producto mientras se escribe | < 0,1 s |
  | Abrir una pantalla | < 1 s con wifi; < 2 s con 4G |
  | Cobrar una venta, guardar un conteo y toda acción que guarda | < 1 s |
  | Abrir la aplicación ya instalada | < 1,5 s |
  | Leer la foto de un documento | < 15 s |
- **RNF-12** `[SI]` Primera carga (marco + pantalla de entrada): **< 100 KB gzip de JS** (ADR-0006).
- **RNF-13** `[OK]` Datos móviles: el plan es **del empleado**. El celular usa el wifi del local
  (estable; el 4G también anda bien adentro). Objetivo: **< 100 MB por mes** de la aplicación fuera
  del wifi.
- **RNF-14** `[OK]` Batería: el celular se carga en el local y su uso depende del empleado. La
  aplicación **no trabaja en segundo plano**: sin conexiones abiertas ni consultas periódicas cuando no
  está en pantalla, y apaga la cámara apenas deja de usarla. *Por qué:* cuesta poco cumplirlo y evita
  que la batería dependa del diseño.

## Disponibilidad y actualizaciones
- **RNF-15** `[SI]` Sin modo offline: si el servidor o internet se caen, se vende en papel y se carga
  después (RF-VE-05). Se tolera que **internet del local** esté caído **hasta una semana**.
- **RNF-16** `[OK]` Disponibilidad del **servidor** en la **ventana de servicio**, el horario del local
  con una hora de margen (lunes a viernes de **8 a 18**, hora de Argentina). Un solo servidor con
  **restauración automática**: si se cae, vuelve solo, en otra máquina si hace falta. Cada caída dura
  como máximo **2 horas** (`downtime.restore`). La disponibilidad del mes (`uptime.window`) se mide,
  **sin un porcentaje fijo como objetivo**. Los dos valores se miden (RNF-20) y se ajustan con el uso.
  Fuera de la ventana se hace el mantenimiento.
- **RNF-17** `[OK]` Se despliega al aprobar un PR; dentro de la ventana de servicio (RNF-16), **sin
  corte**. Los cambios grandes de base de datos, fuera de la ventana. En los dispositivos, la versión nueva se toma **al abrir la
  aplicación**, nunca a mitad de una venta.
- **RNF-18** `[SI]` Por ahora hay un **único ambiente** (`main`, pruebas), sin ambiente de producción
  (Constitución 8.1). `[OK]` Cuando el local lo use, sus datos reales viven en el servidor de `main`,
  con sus respaldos. Las pruebas automáticas usan siempre **datos inventados en una base aparte** y
  nunca tocan la del servidor.

## Resguardo de los datos
- **RNF-01** `[SI]` Los datos son muy valiosos y deben estar bien resguardados.
  - `[OK]` Pérdida máxima ante una rotura: **1 minuto** de datos.
  - `[OK]` Respaldos: uno por día los últimos 30 días, uno por mes los últimos 12 meses, uno por año
    para siempre.
  - `[OK]` Dentro del sistema: ventas, movimientos y precios para siempre.
  - Fotos de remitos y facturas (y las demás fotos de documentos que lee la IA): **solo hasta
    procesarlas**; confirmada o descartada la lectura, se borran (ADR-0026).
  - Planillas: **solo la última de cada proveedor** (la nueva reemplaza a la anterior) y las pendientes
    (RF-LP-18, ADR-0025).
  - Fotos de productos: guardadas para ocupar poco (ADR-0026).
  - `[OK]` En el MVP todo vive en **Oracle Cloud**, sin otro proveedor y sin copia en manos del
    responsable. *Riesgo aceptado para el MVP:* si Oracle cierra o reclama la cuenta, se pierden el
    servidor y los respaldos a la vez. **Se revisa antes de pasar a producción** (ADR de respaldos).

## Acceso, privacidad y costos
- **RNF-19** `[OK]` Sesiones: en el celular, la huella **una vez por día**; en la laptop, la sesión
  queda abierta **hasta que se apaga la computadora** (RF-US-05).
- **RNF-21** `[OK]` Las preferencias de Configuración quedan **en cada dispositivo**.
- **RNF-22** `[OK]` Las fotos de remitos, facturas, hojas del cuaderno y comprobantes se pueden mandar
  al proveedor de IA. Datos personales: solo clientes (nombre, CUIT, deuda) y correos de los usuarios,
  guardados en el servidor propio.
- **RNF-23** `[OK]` Gasto en IA: tope de **USD 10 por mes**, configurable en Administración; al 80 % se
  avisa; al 100 % la foto no se lee y se carga a mano.
- **RNF-24** `[OK]` Infraestructura del MVP: solo el servidor de Oracle Cloud y el subdominio gratuito
  de DuckDNS del responsable. Las alertas van **por correo al responsable**. Si una decisión necesita un
  servicio pago o de otro proveedor (por ejemplo, para cumplir RNF-16 o RNF-01), **no hay tope de
  costo**, siempre que el ADR lo justifique.
- **RNF-25** Auditoría **fuera del MVP**: ninguna operación guarda quién la hizo ni cuándo con fines de
  auditoría; el diseño deja agregarla después sin rehacer (ADR-0023). Los cinco casos en que la
  funcionalidad muestra quién hizo algo (precio a mano, Sugerencias, anomalías, movimientos de stock,
  apertura y cierre de caja) guardan el usuario como **dato del negocio**, no como auditoría. `SI`

## Portabilidad de la base
- **RNF-26** `[SI]` Todo lo que toca SQLite se escribe para que **pasar a PostgreSQL sea rápido y sin
  riesgos**. Se verifica con herramientas, no con cuidado (reglas en ADR-0021 y ADR-0022):
  - **sin riesgos:** cada PR que toca el backend corre **todas** las pruebas del backend también contra
    PostgreSQL, y la herramienta que copia los datos de SQLite a PostgreSQL se prueba en cada uno;
  - **rápido:** la copia de una base del tamaño de 3 años de uso termina en menos de 30 minutos
    (`db.copyToPostgres`), y lo que no es portable está contado (`db.nonPortablePoints`).

## RNF-20 — Supuestos medidos

`[SI]` Cada número de arriba es un **supuesto**: la aplicación lo **mide desde el MVP** (cómo, en
ADR-0024) para volver a ajustar la arquitectura cuando cambie. La **pantalla de indicadores** que los
muestra está fuera del MVP; el MVP solo los guarda.

Origen de la medición: **derivada** = sale de los datos que el sistema ya guarda (no cuesta nada);
**servidor** = la toma el servidor; **dispositivo** = la toma el navegador y viaja dentro del pedido
siguiente (sin pedidos extra).

| Indicador (nombre en el código) | Supuesto | Cómo se mide | Revisar si | Decisión afectada |
|---|---|---|---|---|
| `devices.concurrent` | 2 (1 laptop + 1 celular) | Servidor: máximo de sesiones con actividad en una misma ventana de 5 min | > 10 | ADR-0021 |
| `sales.perDay` | 50 | Derivada | Promedio del mes > 500 | ADR-0021; ADR de reportes |
| `sales.linesPerSale` | 7 | Derivada | Promedio del mes > 30 | ADR de la API |
| `suppliers.withList` | 20 | Derivada | > 40 | ADR del catálogo en el dispositivo; ADR-0025 |
| `products.total` | ≤ 50.000 | Derivada | > 100.000 | ADR-0021; ADR del catálogo en el dispositivo |
| `catalog.bytes` | ≤ 3 MB comprimido | Servidor, en cada importación | > 5 MB | ADR del catálogo en el dispositivo |
| `photos.perDay` | 10 | Derivada (registro de cada lectura, ADR-0024) | Promedio del mes > 50 | ADR-0026; ADR de lectura con IA |
| `activity.byHour` | Lunes a viernes, 9 a 17 | Derivada (ventas) y servidor (pedidos por hora) | > 5 % de la actividad fuera de horario | ADR de despliegue |
| `time.search` | < 0,1 s | Dispositivo | p95 por encima 3 días hábiles seguidos | ADR-0018; ADR del catálogo en el dispositivo |
| `time.screenOpen` | < 1 s wifi; < 2 s 4G | Dispositivo, con el tipo de conexión | Igual | ADR-0018; ADR de la API |
| `time.save` | < 1 s | Dispositivo | Igual | ADR de la API; ADR-0021 |
| `time.appStart` | < 1,5 s | Dispositivo | Igual | ADR-0018; ADR de PWA |
| `time.photoRead` | < 15 s | Servidor | Igual | ADR de lectura con IA |
| `time.server` | p95 < 0,2 s por ruta | Servidor | Igual | ADR-0019; ADR-0021; ADR-0022 |
| `js.firstLoad` | < 100 KB gzip | Build (`pnpm size`, ya existe) | Lo supera (falla el PR) | ADR-0018 |
| `data.cellularPerMonth` | < 100 MB por celular | Servidor: bytes de cada sesión, separados por tipo de conexión que informa el dispositivo | > 100 MB | ADR de la API; ADR del catálogo en el dispositivo; ADR-0026 |
| `battery.proxies` | Sin supuesto numérico | Dispositivo: minutos en pantalla, con cámara encendida y con conexión en tiempo real | Cámara > 60 min/día, o queja del empleado | ADR de tiempo real; ADR de lectura de códigos |
| `uptime.window` | Sin objetivo fijo: se mide en la ventana de servicio | Servidor: una marca por minuto (los huecos dentro de la ventana son caídas); dispositivo: pedidos fallidos | Cae dos meses seguidos | ADR de servidor y despliegue; ADR-0021 |
| `downtime.restore` | ≤ 2 h por caída | Servidor: duración de cada hueco, de la primera marca perdida a la primera recuperada | Una caída > 2 h, o la mediana > 15 min | ADR de servidor y despliegue; ADR de respaldos; ADR-0021 |
| `backup.lag` | ≤ 1 min | Servidor: atraso de la copia continua | p95 de una hora > 1 min | ADR-0021; ADR de respaldos |
| `backup.restoreTest` | Pasa todos los días; tarda < 15 min | Servidor: la prueba diaria de restauración (ADR-0021) | Falla una vez, o tarda > 30 min | ADR-0021; ADR de respaldos |
| `db.nonPortablePoints` | ≤ 10 | CI: funciones del único módulo no portable (ADR-0022) | > 10 | ADR-0021; ADR-0022 |
| `db.copyToPostgres` | < 30 min para 3 años de datos (RNF-10) | CI, una vez por semana: copia una base generada de ese tamaño | > 30 min, o falla | ADR-0022 |
| `storage.used` | Dentro de lo gratuito de Oracle | Servidor, una vez por día (disco y almacenamiento de respaldos) | > 70 % | ADR-0026; ADR de respaldos |
| `ai.spendMonth` | ≤ USD 10 | Derivada (costo de cada lectura) | > 80 % | ADR de lectura con IA |
| `ai.correctedShare` | Sin supuesto | Derivada (lecturas corregidas por el empleado) | > 30 % | ADR de lectura con IA |

«ADR de …» = ADR todavía no escrito de [la lista de decisiones](../adr/README.md#decisiones-de-arquitectura-pendientes).
