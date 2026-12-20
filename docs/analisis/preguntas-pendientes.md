# Preguntas pendientes

> Documento vivo: cuando una pregunta se responde, se pasa al requerimiento correspondiente y se
> **borra de aquí**. Responder por ID con **SI / OK / NO** o con texto. Entre paréntesis, la
> propuesta del analista. Nada se da por aceptado sin respuesta (Constitución, art. 4).
> Los IDs no se reutilizan (último usado: Q-119).

## Auditoría (CU-21, ADR-0050)

- **Q-111** Datos personales en el registro: ¿se guardan cifrados con una clave por persona, que se borra cuando la
  persona pide la supresión (RF-AU-14)? (Sí. Desventaja: una tabla de claves y cifrar al guardar; después de la
  supresión, ese antes y después ya no se puede leer, tampoco ante un reclamo. Alternativa: guardarlos como están y
  que la supresión no llegue al registro.)
- **Q-112** ¿Se guarda la IP de cada acción, cifrada con la clave de la persona (RF-AU-15)? (Sí. Desventaja: es dato
  personal y se guarda tanto como el registro. Alternativas: no guardarla, o solo en ingresos y cambios de poder.)
- **Q-113** Cuánto se guarda (RF-AU-16): ¿inicial 5 años, mínimo 2 y máximo 10, y bajarlo rige a los 7 días? (Sí.
  Desventaja: ~240 MB a los 5 años; el responsable lo confirma con su contador o abogado.)
- **Q-114** Lecturas (RF-AU-08): ¿solo el propio registro, las planillas bajadas y las capturas de Sugerencias? (Sí.
  Desventaja: no queda quién miró una cuenta corriente o un reporte.)
- **Q-115** ¿Ver el registro es un permiso exclusivo del SuperAdministrador (RF-AU-19)? (Sí. Desventaja: nadie más
  puede revisarlo; un permiso común lo podría tener un Administrador de confianza.)
- **Q-116** Ingreso de una cuenta no autorizada (RF-AU-07): ¿se registra sin su correo? (Sí. Desventaja: no se sabe
  quién intentó entrar, solo desde dónde.)
- **Q-117** Cambios masivos y libros (RF-AU-03): ¿pasado 200 registros de una tabla se guarda solo el conteo, y de los
  libros solo qué se agregó? (Sí. Desventaja: el valor de cada producto de una lista importada no queda en el registro,
  solo en el historial de precios.)
- **Q-118** Lo hecho por la terminal (RF-AU-11): ¿`sql.sh` deja la sentencia sin los valores y se registra al
  arrancar o en las tareas del día? (Sí. Desventaja: no se ven los valores, y puede pasar un día hasta que aparece.)
- **Q-119** Tipos: ¿los requerimientos RF-AU-01 a RF-AU-23 quedan con el tipo propuesto (`[SI?]` → `[SI]`, `[OK?]` →
  `[OK]`)? (Sí.)
