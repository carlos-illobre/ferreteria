# ADR-0024 — Métricas de los supuestos: tabla horaria propia y muestras dentro de los pedidos

- **Estado:** Aceptado (arquitectura)
- **Fecha:** 2026-12-16
- **Requerimientos relacionados:** RNF-20 (todos sus indicadores), RNF-13, RNF-14

## Contexto
Cada número que dio el responsable es un supuesto que hay que **medir desde el MVP** (RNF-20) para
reajustar la arquitectura cuando cambie. La pantalla de indicadores está fuera del MVP: el MVP solo
guarda. Medir no puede gastar batería, datos ni mucho código.

## Alternativas consideradas
| Alternativa | A favor | En contra |
|---|---|---|
| Prometheus + Grafana | Estándar, gráficos listos | Dos servicios más en la VPS; otro lenguaje de consultas; la pantalla futura no podría leerlos fácil |
| OpenTelemetry | Estándar completo | SDK pesado en el cliente (rompe `js.firstLoad`); mucha configuración para 20 números |
| Analítica externa (Google Analytics y similares) | Cero código propio | Un tercero (RNF-05), pedidos extra desde el celular, datos fuera del sistema |
| Leer los registros del servidor más tarde | Nada nuevo en el código | Difícil de consultar; no ve lo que pasa en el dispositivo |
| **Tabla horaria propia en SQLite + datos que ya existen + muestras del dispositivo dentro de los pedidos normales** | Sin servicios ni librerías; sin pedidos extra; la pantalla futura solo lee una tabla y unas vistas | Código propio (unas 150 líneas); percentiles aproximados |

## Decisión
1. **Derivadas (costo cero):** lo que ya está en las tablas del negocio (ventas por día, renglones por
   venta, proveedores, productos, gasto y correcciones de IA) se calcula con **vistas SQL** `kpi_*`.
   No se guarda nada extra. Las lecturas con IA dejan un registro chico (tipo, día, bytes, segundos,
   costo, corregida) aunque la foto se borre (ADR-0026).
2. **Servidor:** un acumulador en memoria por indicador y por hora (cantidad, suma, máximo e
   histograma de cubetas fijas para el p95) que se vuelca **una vez por hora** (y al apagar) a la
   tabla `metric_hour (name, hour, count, sum, max, buckets)`. Lo usan: `devices.concurrent`,
   `time.server`, `time.photoRead`, `data.cellularPerMonth` (bytes de cada pedido según el tipo de
   conexión informado), `activity.byHour`, `uptime.window` y `downtime.restore` (un contador `uptime.minutes` que suma 1
   por minuto: un hueco dentro de la ventana de servicio es una caída, y su largo es el tiempo de
   restauración), `backup.lag`, `backup.restoreTest` (resultado y duración de la prueba diaria,
   ADR-0021), `storage.used`, `catalog.bytes`.
3. **Dispositivo:** el navegador mide con la API `performance` (`time.search`, `time.screenOpen`,
   `time.save`, `time.appStart`) y suma minutos en pantalla, con cámara y con conexión en tiempo real
   (`battery.proxies`), junto con el tipo de conexión (`navigator.connection`). Guarda las muestras en
   memoria y las manda **dentro del pedido siguiente** en una cabecera `X-Metrics` de menos de 200
   bytes. **Nunca** un pedido propio, nada en segundo plano. Si la pestaña se cierra, esas muestras se
   pierden (son muestras).
4. Los nombres de los indicadores son los de RNF-20, iguales en el código y en la especificación.
5. Se guardan para siempre (unas 50.000 filas por año).
6. **Pantalla futura:** solo lee `metric_hour` y las vistas `kpi_*` desde un pedido de lectura;
   comparar con los umbrales de RNF-20 es trabajo de esa pantalla.

## Justificación
- **Batería y datos:** cero pedidos extra; unos bytes por pedido; nada corre con la pantalla apagada.
- **Agentes y KISS:** un módulo `src/backend/app/metrics.ts`, uno en el cliente y una tabla; sin
  herramientas nuevas que aprender.
- **Costo:** nada.

## Lo que se pierde
- Percentiles aproximados (por cubetas) y muestras perdidas si se cierra la pestaña: alcanzan para
  decidir si se pasó un umbral.
- `battery.proxies` no mide la batería: mide lo que la gasta.
- Si la máquina se pierde, los minutos sin marca se ven igual: la base restaurada conserva las marcas
  anteriores y el hueco queda a la vista.
- Un corte de internet del local no se ve como caída del servidor: se ve como pedidos fallidos que el
  dispositivo informa al volver.
