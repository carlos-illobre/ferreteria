# Preguntas pendientes

> Documento vivo: cuando una pregunta se responde, se pasa al requerimiento correspondiente y se
> **borra de aquí**. Responder por ID con **SI / OK / NO** o con texto. Entre paréntesis, la
> propuesta del analista. Nada se da por aceptado sin respuesta (Constitución, art. 4).
> Los IDs no se reutilizan (último usado: Q-120).

## Q-120 · Las anomalías que ya hay de los tres tipos que dejan de serlo (ADR-0052 §2, tarjeta X5)

`saleVoided` (anulación o devolución), `paperSale` (ventas en papel) y `aiExamples` (fotos para la prueba de IA) dejan
de ser anomalías. La base puede tener filas abiertas o revisadas de esos tipos, y la pantalla ya no sabría mostrarlas.

- **Propuesta:** la migración de X5 borra esas filas. Si las 20 fotos ya están, el aviso por permiso «Ya están las
  fotos…» se abre una vez al arrancar, para quien tiene «Parámetros». La única base es la de pruebas (RNF-18); las
  anulaciones y las ventas en papel siguen en Ventas del día, y los ejemplos en Administración mientras existan.
- **Desventaja:** se pierden esas filas, con quién las revisó y su comentario.
- **Alternativa:** dejarlas como «Tipo que ya no se usa», solo para leer y marcar revisadas: un aspecto y una rama más
  que se prueban y que no se borran nunca.
