# ADR-0024 — Métricas de los supuestos: tabla horaria propia y muestras dentro de los pedidos

- **Estado:** Aceptado (arquitectura)
- **Fecha:** 2026-12-16
- **Requerimientos relacionados:** RNF-20 (todos sus indicadores), RNF-13, RNF-14, RNF-27

## Contexto
Cada supuesto de RNF-20 se mide desde el MVP para reajustar la arquitectura cuando cambie. La pantalla de
indicadores está fuera del MVP: el MVP solo guarda. Medir no puede gastar batería, datos ni mucho código.

## Alternativas consideradas
| Alternativa | A favor | En contra |
|---|---|---|
| Prometheus + Grafana | Estándar, gráficos listos | Dos servicios más en la VPS; otro lenguaje de consultas; la pantalla futura no podría leerlos fácil |
| OpenTelemetry | Estándar completo | SDK pesado en el cliente (rompe `js.firstLoad`); mucha configuración para 20 números |
| Analítica externa | Cero código propio | Un tercero (RNF-05), pedidos extra desde el celular, datos fuera del sistema |
| Leer los registros del servidor | Nada nuevo en el código | Difícil de consultar; no ve lo que pasa en el dispositivo |
| **Tabla horaria propia + datos que ya existen + muestras del dispositivo dentro de los pedidos** | Sin servicios ni librerías; sin pedidos extra; la pantalla futura lee una tabla y unas vistas | Código propio (unas 150 líneas); percentiles aproximados |

## Decisión
1. **Derivadas (costo cero):** lo que ya está en las tablas del negocio (ventas por día, renglones por
   venta, proveedores, productos, gasto y correcciones de IA) sale de **vistas SQL** `kpi_*`. Las
   lecturas con IA dejan un registro chico (tipo, día, bytes, segundos, costo, corregida) aunque la foto
   se borre (ADR-0026).
2. **Servidor, sin temporizadores:** un acumulador en memoria por indicador y por hora (cantidad, suma,
   máximo e histograma de cubetas fijas para el p95). Se vuelca a
   `metric_hour (name, hour, count, sum, max, buckets)` **con el primer pedido de una hora nueva** y al
   apagar el proceso, nunca por reloj. Indicadores:
   - `devices.concurrent`, `time.server`, `time.photoRead`, `data.cellularPerMonth` (bytes de cada pedido
     según el tipo de conexión informado), `activity.byHour`; `catalog.bytes`, en cada importación;
   - al volcar: memoria del proceso (`server.rssIdle` en las horas sin pedidos, `server.rssBusy` en las
     demás) y su CPU (`server.cpuPerRequest`, `server.cpuIdle`);
   - en el primer pedido del día: `storage.used` y el tamaño de la base (`db.growthPerMonth`).
   `image.bytes` lo mide CI y `host.engineOverhead`, el administrador (ADR-0045).
3. **Caídas (`uptime.window`, `downtime.restore`), sin latido periódico:**
   - el servidor anota cada arranque y cada apagado ordenado; un arranque sin apagado previo es una caída,
     desde el último pedido atendido hasta ese arranque;
   - el dispositivo anota cuándo empezó a fallar y cuándo volvió a responder el servidor, y lo informa en
     el primer pedido que anda (punto 4): es lo que vio el local.
4. **Dispositivo:** el navegador mide con la API `performance` (`time.search`, `time.screenOpen`,
   `time.save`, `time.appStart`) y suma minutos en pantalla, con cámara y con conexión en tiempo real
   (`battery.proxies`), junto con el tipo de conexión (`navigator.connection`). Guarda las muestras en
   memoria y las manda **dentro del pedido siguiente** en una cabecera `X-Metrics` de menos de 200 bytes.
   Nunca un pedido propio ni nada en segundo plano. El servidor anota esas muestras, los bytes de
   `data.cellularPerMonth` y `devices.concurrent` solo en un pedido con sesión válida: quien no ingresó no
   puede cargar muestras.
5. Los nombres de los indicadores son los de RNF-20, iguales en el código y en la especificación.
6. Se guardan para siempre (unas 50.000 filas por año).
7. **Pantalla futura:** solo lee `metric_hour` y las vistas `kpi_*`; compara con los umbrales de RNF-20.

## Justificación
- **Batería y datos:** cero pedidos extra; unos bytes por pedido; nada corre con la pantalla apagada.
- **Agentes y KISS:** un módulo `src/backend/app/metrics.ts`, uno en el cliente y una tabla; sin
  herramientas nuevas.
- **Memoria, CPU y costo:** sin servicios extra en la VPS.

## Lo que se pierde
- Percentiles aproximados y muestras perdidas si se cierra la pestaña: alcanzan para ver si se pasó un
  umbral.
- `battery.proxies` no mide la batería: mide lo que la gasta.
- Si el proceso muere, se pierden las muestras de la hora en curso.
- Una caída sin pedidos (fuera de horario) solo se ve por el arranque siguiente.
- Un corte de internet del local se ve como pedidos fallidos que el dispositivo informa al volver, no
  como caída del servidor.
