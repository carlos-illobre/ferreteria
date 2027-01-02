# Ampliaciones pedidas

Ampliaciones que el responsable pidió sobre la aplicación ya construida. **El orden de la lista es de prioridad, no
de dependencia ni de secuencia:** una ampliación de más abajo puede empezar cuando haya capacidad libre, siempre que no
dependa de trabajo sin terminar, no cause retrabajo y no se superponga en archivos ni en tareas con lo que está en
curso. Cada ítem dice sus dependencias reales. Cada una sigue el proceso de una ampliación (Constitución 2.4): análisis → diseño → planificación → construcción →
auditoría de seguridad. Una ampliación sale de esta lista cuando sus tarjetas entran al
[plan de construcción](construccion.md).

## 1. Lectores de planillas generados solos

La reemplazan las **recetas** ([ADR-0067](../adr/0067-recetas-de-planillas.md)): una IA escribe datos que lee el motor de la aplicación, sin
*issue*, sin PR y sin despliegue.

## 2. Todo número se configura en Administración

- **Dependencias:** toca los ajustes que crean otras ampliaciones (por ejemplo, los de las copias): su inventario
  incluye los números de las que ya estén construidas, y no se superpone con una que esté creando sus ajustes. Los de
  las copias los crean sus tarjetas C5 y C6, el de los secretos, T1, y el de los diagramas («Versiones anteriores», con su
  campo en «Parámetros»), W4 ([plan de construcción](construccion.md)); los campos de los que no muestra «Copias de
  seguridad» ni el horario del local son de esta ampliación. Los tres números de seguridad de los diagramas van en el
  archivo de configuración de seguridad, sin campo.
- **Diseño:** [ADR-0049](../adr/0049-secretos-y-numeros-desde-administracion.md) §6 (aceptado), RF-CF-03, RF-CF-17.
- **Primer paso:** un inventario de los números fijos del código, cada uno clasificado como del negocio, de seguridad
  o técnico, y los del negocio con sus límites propuestos (mínimo y máximo); el responsable lo aprueba antes de
  construir.
- **Inventario:** [inventario-de-numeros.md](../analisis/inventario-de-numeros.md).
- **Qué agrega:** cada número del negocio en Administración, con su mínimo y su máximo. Los de seguridad no se editan
  desde Administración: viven todos en el archivo de configuración de seguridad,
  `src/shared/security/securityLimits.ts`, que se cambia por PR (tarjeta F1 del [plan](construccion.md)). Entre
  ellos, los límites de roles de ADR-0047 §2, `noticeDays`, cuántos días dura un aviso de «Avisos por permiso» (7), y
  los pisos y techos de los ajustes de las copias y de la actividad, que siguen en Administración.

## Ideas a futuro, sin planificar

No son ampliaciones pedidas: quedan anotadas para cuando el responsable las quiera evaluar.

- **Notificaciones del navegador (Web Push)** a los dispositivos de quienes tienen el permiso de cada aviso, para que
  un aviso (una copia rota, un secreto cambiado) llegue sin abrir la aplicación. Necesita su propia llave (VAPID) y
  que cada persona lo acepte en su dispositivo. Hoy los avisos se ven recién al abrir la aplicación (ADR-0048 §11.10,
  ADR-0049).
- **Alertas por correo** al responsable desde el Gmail del negocio ([CU-28](../casos-de-uso/CU-28-correo-del-negocio.md)),
  después del MVP. Cambia RNF-24 (no se mandan alertas) y RF-CR-06 (cada correo lo pide una persona).
- **Pedidos a proveedores por correo** desde el Gmail del negocio (CU-28), después del MVP. Cambia RF-CO-01 (el sistema
  no se comunica con el proveedor) y pide guardar el correo de cada proveedor.
