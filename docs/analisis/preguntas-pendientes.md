# Preguntas pendientes

> Documento vivo: cuando una pregunta se responde, se pasa al requerimiento correspondiente y se
> **borra de aquí**. Responder por ID con **SI / OK / NO** o con texto. Entre paréntesis, la
> propuesta del analista. Nada se da por aceptado sin respuesta (Constitución, art. 4).
> Los IDs no se reutilizan (último usado: Q-91).

- **Q-87 — Auditoría fuera del MVP contra requisitos que piden «quién».** Sin auditoría (RNF-25), estos
  requisitos y pantallas aprobadas quedan en conflicto:
  - RF-PR-10 y CU-09 (precio a mano: «se registra quién lo hizo»); glosario «Precio a mano»; la fórmula
    muestra «fecha · usuario» del último precio a mano;
  - RF-EM-01 y CU-17 (Sugerencias guarda y muestra quién mandó cada reporte);
  - CU-03 (cada anomalía registra el usuario; la pantalla muestra quién);
  - CU-08 (cada movimiento de stock guarda el usuario);
  - RF-VE-13 y RF-VE-09 (la caja muestra quién la abrió y quién la cerró).

  (Sacar el «quién» de esos requisitos y de esas pantallas, y conservar el «cuándo» que es dato del
  negocio: hora de la venta, fecha del precio a mano, fecha de la anomalía y del reporte, hora de
  apertura y cierre de caja. Sacar el «quién» cambia pantallas aprobadas: se muestran antes con
  capturas.) La otra opción es guardar solo el usuario en esos cinco casos, sin auditoría general.
- **Q-88 — Tipo de las respuestas sin tipo.** Confirmar SI u OK de: RNF-10 (volúmenes), RNF-13 (el
  objetivo de **100 MB por mes** de datos móviles lo propuso el arquitecto: ¿sirve?), RNF-14 (batería:
  nada en segundo plano), RNF-16 (caída de hasta una semana), RNF-19 (sesiones), RNF-20 (medir los
  supuestos), RNF-24 (solo Oracle y DuckDNS), y RNF-01 «todo en Oracle». (OK en todos, salvo RNF-20: SI.)
- **Q-89 — Respaldos solo en Oracle.** Si Oracle cierra o reclama la cuenta, se pierden el servidor y
  todos los respaldos juntos. (Aceptarlo para el MVP, tipo OK, y revisarlo antes de cargar datos
  reales que no estén también en papel.)
- **Q-90 — RF-LP-18: descargar la última planilla.** Planillas suma un botón «Descargar» en cada
  proveedor: es un cambio visual sobre lo aprobado y se muestra antes con capturas. ¿Tipo? (OK)
- **Q-91 — Ambiente único con datos reales.** Sin ambiente de producción (RNF-18), cuando el local
  empiece a usar el sistema sus datos reales van a vivir en el ambiente de pruebas, y las pruebas de
  cada PR nunca pueden tocarlos. (Las pruebas automáticas usan siempre datos inventados en una base
  aparte; el servidor de `main` tiene los datos reales y sus respaldos. ¿OK?)
