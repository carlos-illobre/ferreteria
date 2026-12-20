# Preguntas pendientes

> Documento vivo: cuando una pregunta se responde, se pasa al requerimiento correspondiente y se
> **borra de aquí**. Responder por ID con **SI / OK / NO** o con texto. Entre paréntesis, la
> propuesta del analista. Nada se da por aceptado sin respuesta (Constitución, art. 4).
> Los IDs no se reutilizan (último usado: Q-126).

## Diagramas BPMN ([plan de construcción](../plan/construccion.md#ampliación-diagramas-bpmn))

- **Q-126** RF-PN-13 y RF-CF-04 dicen que los tres números de seguridad de los diagramas (tamaño máximo, elementos
  máximos y lugar total) cambian en Administración «con su permiso exclusivo», pero ninguno de los permisos de Procesos
  es exclusivo (RF-PN-12). ¿Los cambia `security.limits` («Números de seguridad», si se aprueba como lo propone el inventario
  de «Todo número se configura en Administración»), en su tarjeta de Administración, grupo «Tamaños de lo que se
  recibe», con el campo que construye «Todo número se configura en Administración»; y hasta entonces rigen sus
  iniciales (512 KB, 1000 elementos, 50 MB)? (Sí: son tamaños de lo que se recibe, como los de las fotos y las
  planillas, y nada se construye dos veces. Desventaja: hasta esa tarjeta nadie los puede cambiar, ni siquiera el
  SuperAdministrador. Alternativa: un permiso exclusivo propio, `processes.limits` «Números de los procesos», con su
  campo, su confirmación y su aviso hechos en esta ampliación: se pueden cambiar antes, pero suma un permiso, una
  tarjeta M y un aviso de número de seguridad que la ampliación de los números después tiene que juntar con los suyos.)
