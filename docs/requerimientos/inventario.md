# IN — Inventario

- **RF-IN-01** `[ORIG]` El stock se mueve por ventas (resta), recepciones (suma) y conteos del empleado.
  *Los conteos son una excepción temporal a la carga manual:* hacen falta hasta que el stock del
  sistema coincida con el real.
- **RF-IN-02** `[OK]` Un producto está **no inventariado** (stock desconocido) hasta su primer conteo;
  desde entonces está **inventariado**. Vender un producto no inventariado no es anomalía.
- **RF-IN-03** `[SI]` El inventario se valoriza a **costo de reposición actual** (último costo conocido).

Pendientes: → Q-31 a Q-37.
