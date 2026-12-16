# Preguntas pendientes

> Documento vivo: cuando una pregunta se responde, se pasa al requerimiento correspondiente y se
> **borra de aquí**. Responder por ID con **SI / OK / NO** o con texto. Entre paréntesis, la
> propuesta del analista. Nada se da por aceptado sin respuesta (Constitución, art. 4).
> Los IDs no se reutilizan (último usado: Q-92).

- **Q-92 — Datos de la VPS de Oracle ya creada** (ADR-0032). Responder con texto:
  - forma (Ampere A1 ARM o AMD), núcleos, memoria y disco;
  - sistema operativo y versión;
  - región;
  - tipo de cuenta: solo capa gratuita o pago por uso (se recomienda pago por uso con alerta de
    presupuesto en USD 1, para que Oracle no reclame la máquina por «ociosa»: ¿OK?);
  - si la IP pública está reservada;
  - qué tiene instalado (Docker, nginx, Caddy, Node, otro);
  - si el subdominio de DuckDNS ya apunta a ella;
  - quién entra por SSH y cómo (usuario, clave). No pegar claves ni secretos acá.
