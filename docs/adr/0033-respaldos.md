# ADR-0033 — Respaldos: bucket protegido en Oracle y copia en otro proveedor antes de producción

- **Estado:** Propuesto
- **Fecha:** 2026-12-16
- **Requerimientos relacionados:** RNF-01, RNF-18, RNF-24, RNF-26; ADR-0021, ADR-0026, ADR-0032

## Contexto
ADR-0021 decidió el mecanismo de la base: Litestream a Oracle Object Storage, instantáneas
diarias/mensuales/anuales y prueba de restauración diaria. Falta: cómo se protege el bucket, qué pasa
con los **archivos** (fotos de productos, planillas, capturas) y la **copia fuera de Oracle** antes de
producción (RNF-01: aceptado sin copia externa solo para el MVP). Supuestos (RNF-20): `backup.lag`
≤ 1 min, `backup.restoreTest`, `storage.used` < 70 %.

## Alternativas consideradas
| Tema | Alternativa | A favor | En contra |
|---|---|---|---|
| Archivos | **Sincronizar la carpeta al bucket cada 5 minutos (rclone)** | Simple; los archivos casi no cambian | Hasta 5 min de fotos nuevas sin copia |
| | Guardar los archivos directamente en el bucket | Sin copia aparte | Cada foto pasa por la red; más código |
| Protección | **Bucket con versiones y regla de retención** | Ni un error ni un servidor comprometido pueden borrar respaldos antes de tiempo | Lo borrado ocupa lugar hasta que vence |
| | Bucket común | Simple | Un `rm` equivocado borra todo |
| Copia externa | **Cloudflare R2** | 10 GB gratis; API S3; sin costo de salida | Otra cuenta |
| | Backblaze B2 | Centavos por mes | Otra cuenta; costo de salida |
| | Google Drive del responsable | Gratis, a mano | Cuenta personal; sin retención protegida |

## Decisión
1. **Bucket de respaldos** en Oracle, en un compartimento aparte, con **versiones** y **regla de
   retención** de 30 días (nadie puede borrar una versión antes). Credencial del servidor: solo puede
   escribir y leer ahí.
2. **Base:** como ADR-0021 (réplica continua, instantáneas con la retención de RNF-01, prueba diaria).
3. **Archivos:** `rclone` sincroniza la carpeta de archivos al bucket cada 5 minutos; las fotos de
   documentos no se copian (se borran al procesarlas, ADR-0026). La prueba diaria también verifica que
   los archivos que nombra la base existan en el bucket.
4. **Copia fuera de Oracle — antes de pasar a producción, no en el MVP:** una segunda copia de la base y
   de los archivos en **Cloudflare R2**: la instantánea diaria y la sincronización de archivos (cada
   hora). La pérdida máxima ante la pérdida de la cuenta de Oracle queda en **1 día**. Si el responsable
   quiere 1 minuto también para ese caso, se agrega una segunda réplica continua (Litestream).
5. Restaurar en otro lugar es correr `deploy/install.sh` apuntando a la copia que corresponda (ADR-0032).

## Justificación
- **Resguardo:** protegido contra errores y borrados; probado todos los días; la copia externa cubre el
  único riesgo que queda (la cuenta).
- **Costo:** dentro de lo gratuito de Oracle y de R2.
- **KISS:** dos herramientas estándar (Litestream, rclone) configuradas en el script de instalación.

## Lo que se pierde
- Hasta 5 minutos de fotos de productos nuevas ante una rotura de la máquina.
- En el MVP, perder la cuenta de Oracle es perder todo (riesgo aceptado, RNF-01).
- **Se revisa si** `storage.used` > 70 % o `backup.restoreTest` falla.
