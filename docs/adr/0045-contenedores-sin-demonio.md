# ADR-0045 — Contenedores sin demonio: Podman sin root con Quadlet

- **Estado:** Aceptado (arquitectura)
- **Fecha:** 2026-12-16
- **Requerimientos relacionados:** RNF-16, RNF-20, RNF-27; ADR-0019, ADR-0032, ADR-0041, ADR-0043

## Contexto
La convención de la VPS es un motor de contenedores sin root por aplicación (ADR-0032). Docker sin root
deja **procesos residentes por usuario** (demonio, containerd, red sin root). Medido en la VPS, el de la
otra aplicación ocupa **247 MB** de memoria residente (`host.engineOverhead`): demonio 108 MB,
containerd 57, rootlesskit 26, cuatro *shim* unos 52, red sin root 3, proxy de puertos 6 (la memoria
residente cuenta dos veces las páginas compartidas: lo real es algo menos). Es casi cuatro veces el
proceso de Ferrebress (60–70 MB, ADR-0019) y se repetiría con cada aplicación que se sume (RNF-27).

## Alternativas consideradas
| Criterio (en orden) | Docker sin root por usuario | **Podman sin root + Quadlet** | Node directo como servicio de systemd del usuario | Un Docker con root compartido |
|---|---|---|---|---|
| 1. Seguridad y disponibilidad | Sin root; un demonio con su socket por usuario | Sin root y **sin demonio ni socket** que atacar; systemd lo reinicia (`Restart=on-failure`) | Sin aislamiento de contenedor; se suple con el de systemd (`ProtectSystem`, `NoNewPrivileges`…) | Un demonio con root para todas: un fallo compromete la máquina |
| 2–3. Batería, datos, velocidad | Igual | Igual | Igual | Igual |
| 4. Agentes | Un solo motor en la máquina; opciones de `docker run` en un script | Un archivo declarativo (`deploy/app.container`) que se lee entero; mismos comandos que Docker; misma imagen. Dos motores en la máquina mientras la otra aplicación siga con Docker | Una unidad de systemd; sin imagen: volver atrás es guardar dos versiones del build | Un motor; configuración compartida entre aplicaciones |
| 5. Disco | Imagen + almacenamiento del usuario | Igual (la misma imagen) | Sin imagen: el build y Node por usuario | Imágenes compartidas |
| 6. Memoria | **247 MB medidos** por aplicación | Por contenedor, `conmon` y red sin root (`slirp4netns` o `pasta`), solo para la salida a internet: **5 MB medidos** con el socket de Caddy (ADR-0043 §3), sin el reenvío de puertos (`rootlessport`); con un puerto publicado eran 11 MB | Nada extra | Un demonio para todas |
| 7. CPU | El demonio despierta poco | Nada residente | Nada extra | Igual |

## Decisión
1. Ferrebress corre con **Podman sin root** (paquete de Ubuntu 24.04; Quadlet necesita 4.4 o más) y un
   archivo **Quadlet**, la plantilla `deploy/app.container` completada con `deploy/app.conf`, que systemd convierte en un servicio del usuario
   `ferrebress`, con la imagen de GHCR fijada por digest y las protecciones y topes de ADR-0032. Al
   instalar se mide y se anota `host.engineOverhead`.
   Lo que entra no pasa por la red sin root: Caddy escribe directo en el socket Unix del contenedor (ADR-0043
   §3), sin el reenvío de puertos de Podman (`rootlessport`, que copia cada pedido entre la máquina y el
   contenedor); la salida a internet sigue por `slirp4netns` o `pasta`. Medido en el servidor de pruebas
   (`deploy/oracle/README.md`, pedido al agente): `host.engineOverhead` **5 MB** (11 MB con un puerto
   publicado); `/api/health` a través de Caddy, 50 pedidos, mediana 32,5 ms y máximo 39,3 ms, igual que con
   el puerto dentro del margen de medición (33,1 ms y 36,7 ms). El socket ahorra memoria, no tiempo.
2. **Registros con tope propio** de unos 30 MB en total, sin usar el journald de la máquina (Ferrebress
   compartiría su presupuesto, hasta el 10 % del disco y 4 GB como mucho, y podría desplazar los registros
   de otras aplicaciones): `LogDriver=k8s-file` y `PodmanArgs=--log-opt max-size=30mb` (Podman achica el
   archivo al llegar al tope). **Sin verificar** en Podman 4.9 de Ubuntu 24.04: la clave `PodmanArgs` y el
   comportamiento exacto del tope; se comprueban al instalar y, si no anda, se usa la opción equivalente
   de esa versión. Se leen con `podman logs ferrebress`.
3. **Sin** la actualización automática de Podman (sería un temporizador): despliega `deploy/switch.sh`,
   que cambia el digest del archivo y reinicia el servicio (ADR-0032).
4. La otra aplicación sigue con Docker; pasarla a Podman es una decisión del responsable fuera de este
   proyecto.

## Justificación
- **Seguridad:** sin demonio ni socket por usuario; systemd hace lo que hacía el demonio.
- **Agentes:** el contenedor se describe en un archivo declarativo; los comandos y la imagen son los de
  Docker.
- **Memoria (RNF-27):** lo que el motor agrega por aplicación baja de 247 MB a 5 MB, los dos medidos;
  el ahorro, unos 240 MB, se repite por cada aplicación que use Podman.

## Lo que se pierde
- Mientras la otra aplicación siga con Docker, la máquina tiene dos motores de contenedores.

## Se revisa si
`host.engineOverhead` > 50 MB.
