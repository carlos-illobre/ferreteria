# CU-09 — Venta en mostrador

**Objetivo:** registrar una venta más rápido que en el cuaderno.
**Actores:** vendedor.
**Requisitos:** RF-VE-02, RF-VE-03, RF-VE-04 (salvo cuenta corriente), RF-VE-06, RF-VE-07, RF-VE-15, RF-VE-18, RF-VE-19, RF-PR-05, RF-PR-06, RF-PR-10, RF-PR-13.
**Dependencias:** CU-06, CU-07, CU-08 (duras); CU-03 (dura).

## Flujo principal
1. El vendedor busca o escanea un producto (CU-06) y lo agrega con su cantidad (respetando el paso de venta si es fraccionable).
2. El sistema muestra el precio sugerido y la fórmula (CU-07); el vendedor elige el % de ganancia, o escribe otro (RF-PR-02).
   El total de la venta se redondea hacia arriba al final (RF-PR-06).
3. Repite por cada producto.
4. Si quiere, indica el cliente (opcional, RF-VE-03); si no está cargado y tiene «Cambiar clientes», toca «Nuevo cliente», lo
   carga ahí mismo y queda elegido, sin salir de la venta. Elige **un** medio de pago (cuenta corriente,
   solo con un cliente que puede llevar a cuenta). La factura viene elegida (B; A si el cliente es responsable inscripto
   con CUIT, RF-VE-03) y se puede cambiar.
5. Toca «Cobrar», revisa la ventana «¿Cobrar $ 95.000?» y confirma (RF-VE-15): se registra la venta con quién la cobró (RF-VE-19), se descuenta el stock (CU-08) y se guardan % y precios para la próxima vez. La primera venta del día, antes,
   cierra la caja que haya quedado abierta y abre la de hoy (RF-VE-13).

## Flujos alternativos
- **Precio manual:** el vendedor escribe el precio; se guarda como referencia para próximas ventas,
  con el usuario que lo cargó.
- **Elegir la unidad** (RF-VE-18): en el renglón, «Unidades ▾» → Metros, Kilos o Litros; dice cuánto trae y acepta. El renglón queda con el
  número que tenía, en el paso de la unidad nueva.
- **La unidad cambia desde otra pantalla** con la venta empezada: el renglón se convierte (1 un. → 25 kg), por la misma plata, y se avisa.
- **Producto sin stock o no inventariado:** se vende igual.
- **Precio cambiado al cobrar:** si el servidor tiene otro precio, la venta no se cobra; los renglones
  que cambiaron muestran el precio anterior tachado y el nuevo, con el total nuevo, y el vendedor vuelve
  a tocar Cobrar. Los renglones con precio a mano no cambian. Si cambia en los segundos que el cobro espera
  para poder deshacerlo, se cobra al precio que se mostró.
- **Cuenta corriente:** lo agrega CU-14.
- **La venta cambia mientras se comprueban los precios** (se agrega un producto, cambia el pago): no se cobra, queda en
  pantalla y lo dice; se vuelve a tocar Cobrar.
- **La venta cambia con la ventana abierta:** no se cobra; la ventana muestra lo nuevo y pide confirmar otra vez. Si ya se había confirmado, vuelve sola, con la
  marca en «Volver», y no toma lo que se esté escribiendo.
- **Sin confirmación:** quien la apagó en Configuración cobra al tocar «Cobrar».

## Anomalías que genera
Precio manual fuera del umbral · venta por debajo del costo o en $ 0 · descuento del
proveedor lejos del habitual (RF-PR-14) · precio que cambió mientras se cobraba · la caja se abrió sola · la caja de otro día se cerró sola (RF-VE-09, RF-VE-13).

## Parámetros
Umbral de diferencia del precio manual · paso de venta por defecto de cada unidad.
