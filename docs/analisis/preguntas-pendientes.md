# Preguntas pendientes

> Documento vivo: cuando una pregunta se responde, se pasa al requerimiento correspondiente y se
> **borra de aquí**. Responder por ID con **SI / OK / NO** o con texto. Entre paréntesis, la
> propuesta del analista. Nada se da por aceptado sin respuesta (Constitución, art. 4).
> Los IDs no se reutilizan (último usado: Q-126).

## Todo número se configura en Administración ([inventario](inventario-de-numeros.md))

- **Q-126** Las copias de seguridad (ADR-0048 §8) y cuánto se guarda la actividad (RF-AU-15, RF-AU-16) son ajustes de
  Administración con un piso de seguridad en el código, con permiso exclusivo y confirmación. ¿Siguen así, con su piso
  pasado a `securityLimits.ts`? (Sí: el piso que protege no se puede bajar desde una pantalla, y lo que está por encima
  es una decisión del negocio, como la retención. Desventaja: una sesión robada y confirmada puede llevarlos hasta el
  piso (por ejemplo, guardar la actividad 2 años en vez de 10). Alternativa: que también queden fuera de
  Administración, en el archivo, y se cambien por PR.)
