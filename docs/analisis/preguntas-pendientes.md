# Preguntas pendientes

> Documento vivo: cuando una pregunta se responde, se pasa al requerimiento correspondiente y se
> **borra de aquí**. Responder por ID con **SI / OK / NO** o con texto. Entre paréntesis, la
> propuesta del analista. Nada se da por aceptado sin respuesta (Constitución, art. 4).
> Los IDs no se reutilizan (último usado: Q-125).

## Todo número se configura en Administración ([inventario](inventario-de-numeros.md))

- **Q-120** «Vencimiento del QR» está en «Parámetros» pero no hace nada: el servidor y la pantalla usan su 60 s fijo.
  ¿Pasa a número de seguridad (`security.limits`, de 30 a 300 s) y lo usan los dos? (Sí. Desventaja: el Administrador
  deja de poder cambiarlo; solo el SuperAdministrador, con confirmación. Alternativa: queda en «Parámetros», acotado
  de 30 a 300 s, sin confirmación ni aviso.)
- **Q-121** ¿Un permiso exclusivo nuevo, `security.limits` «Números de seguridad», para los números de seguridad sin
  pantalla propia; los de las copias, la actividad, los procesos y los errores usan el de su pantalla? (Sí.
  Desventaja: una fila más en el catálogo; como todo lo exclusivo es del SuperAdministrador, separar no cambia quién lo
  tiene. Alternativa: un permiso por área (ingreso, tamaños, roles), más filas para las mismas personas.)
- **Q-122** ¿Los topes de formato de RNF-30 (largo de los textos, elementos de las listas, montos máximos) quedan fijos
  en el código, como en RF-PN-13, también el nombre (40) y la descripción (200) de un rol, mientras que la cantidad de
  roles (100 en total, 50 por persona) pasa a número de seguridad y ADR-0047 §2 se reescribe? (Sí. Desventaja:
  RF-CF-03 dice «todo número» y la ampliación nombra «los límites de roles»: los largos quedan afuera. Alternativa:
  exponer también los largos, como números de seguridad que solo pueden bajar.)
- **Q-123** Caddy corta los pedidos antes que el servidor (100 KB, fotos 5 MB, planillas 20 MB) y la aplicación no
  puede cambiarlo. ¿Administración solo puede bajar esos tamaños (el máximo es el de Caddy)? (Sí. Desventaja: aceptar
  una planilla de más de 20 MB pide cambiar `deploy/site.caddy` y volver a instalar. Alternativa: no exponerlos.)
- **Q-124** RF-CF-03 nombra la memoria y el disco. ¿La memoria y la CPU del contenedor y los demás números de
  `deploy/` quedan fuera de Administración (ADR-0049 §5), y la memoria del lector de planillas se acota por debajo de
  la del contenedor? (Sí. Desventaja: cambiarlos sigue pidiendo SSH. Alternativa: mostrarlos en Administración solo
  para leer.)
- **Q-125** ¿Bajar los días de la sesión del celular o de la computadora rige también para las sesiones abiertas
  (se cuentan desde que se abrieron)? (Sí: así se corta una sesión robada. Desventaja: una baja grande saca a todos y
  tienen que volver a entrar. Alternativa: rige solo para las sesiones nuevas.)
