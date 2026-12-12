# RNF — Requisitos no funcionales

- **RNF-01** `[SI]` Los datos son muy valiosos y deben estar bien resguardados. El cómo (respaldos,
  retención) se define en el diseño arquitectónico.
- **RNF-02** `[SI]` La interfaz debe estar **terminada y validada antes de entregarla al vendedor**;
  después, los cambios visibles se minimizan para no incomodarlo. No hay fecha objetivo: se prioriza
  acotar la funcionalidad.
- **RNF-03** `[SI]` Español rioplatense; moneda: pesos argentinos.
- **RNF-04** `[SI]` Dispositivos: celular Android con Chrome; laptop con Chrome y cámara.
- **RNF-05** `[SI]` En el MVP no hay integración con terceros del negocio (proveedores, Mercado
  Pago, bancos, ARCA, clientes): el sistema es de uso interno.
- **RNF-06** `[SI]` **Todas** las funciones están disponibles en el celular y en la laptop.
- **RNF-07** `[OK]` En el MVP **no se imprime nada**: la ferretería no tiene impresora. Ninguna pantalla
  ofrece imprimir (ni comprobantes, ni pedidos, ni resúmenes, ni reportes).
- **RNF-08** `[OK]` Las acciones que cambian datos (cancelar un pedido, bloquear un cliente, anular
  una venta, dar de baja, guardar un conteo, vaciar la venta) se pueden
  **deshacer** durante unos segundos, desde el aviso que confirma la acción.
