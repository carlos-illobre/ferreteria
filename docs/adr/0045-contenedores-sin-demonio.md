# ADR-0045 — Contenedores sin demonio: Podman sin root con Quadlet en lugar de Docker sin root

- **Estado:** Aceptado (arquitectura)
- **Fecha:** 2026-12-16
- **Requerimientos relacionados:** RNF-27, RNF-16, RNF-20; ADR-0032, ADR-0041, ADR-0043, ADR-0044
- **Revisa:** ADR-0032 puntos 2, 3 y 5 (cómo corre el contenedor; el resto no cambia)

## Contexto
ADR-0032 eligió **Docker sin root por aplicación**, la convención de la máquina. Cada usuario con Docker
sin root tiene **sus propios procesos residentes** (el demonio, containerd y la red sin root).
**Medido por el responsable en la VPS** (2026-12-16), el Docker sin root de la otra aplicación ocupa
**247 MB** de memoria residente: el demonio 108 MB, containerd 57, rootlesskit 26, cuatro procesos
*shim* unos 52, la red sin root 3 y el proxy de puertos 6. La memoria residente cuenta dos veces las
páginas compartidas, así que lo real es algo menos. Es casi cuatro veces el propio proceso de
Ferrebress (60–70 MB, ADR-0044) y **se repetiría con cada aplicación** que se sume a la VPS (RNF-27).

## Alternativas consideradas
| Criterio (en orden) | Docker sin root por usuario (hoy) | **Podman sin root + Quadlet** | Node directo como servicio de systemd del usuario | Un Docker con root compartido |
|---|---|---|---|---|
| 1. Seguridad y disponibilidad | Sin root; un demonio con su socket por usuario | Sin root y **sin demonio ni socket** que atacar; systemd lo reinicia (`Restart=on-failure`) | Sin aislamiento de contenedor; se suple con el aislamiento de systemd (`ProtectSystem`, `NoNewPrivileges`…) | Un demonio con root para todas: un fallo compromete la máquina |
| 2–3. Batería, datos, velocidad | Igual | Igual | Igual | Igual |
| 4. Agentes | Un solo motor en la máquina; opciones de `docker run` en un script | Un archivo declarativo (`ferrebress.container`) que se lee entero; los mismos comandos que Docker; la misma imagen. **Dos motores en la máquina** mientras la otra aplicación siga con Docker | Una unidad de systemd; sin imagen: volver atrás es guardar dos versiones del build | Un motor; configuración compartida entre aplicaciones |
| 5. Disco | Imagen + almacenamiento de Docker del usuario | Igual (la misma imagen) | Sin imagen: el build y Node por usuario | Imágenes compartidas |
| 6. Memoria | **247 MB medidos** por aplicación | Sin demonio: por contenedor, `conmon` (~1–2 MB) más la red sin root (`slirp4netns` o `pasta`, ~3 MB, como la medida en Docker) y el reenvío del puerto publicado (`rootlessport`, ~10 MB); unos 15 MB en total (**sin verificar**) | Nada extra | Un demonio para todas |
| 7. CPU | El demonio despierta poco | Nada residente | Nada extra | Igual |

## Decisión
1. **Condición cumplida:** `host.engineOverhead` medido en la VPS = 247 MB (más de 20 MB). Al instalar
   se mide también el de Podman y se anota.
2. Ferrebress corre con **Podman sin root** (paquete de Ubuntu 24.04, sin verificar la
   versión; Quadlet necesita 4.4 o más) y un archivo **Quadlet** en
   `deploy/ferrebress.container`, que systemd convierte en un servicio del usuario `ferrebress`:
   - la misma imagen de GHCR fijada por digest; `Restart=on-failure`; `linger` para arrancar con la
     máquina;
   - las mismas protecciones y topes de ADR-0032: puerto solo en `127.0.0.1`, `NoNewPrivileges`,
     `DropCapability=ALL`, usuario `node`, 1 CPU y 768 MB;
   - **registros con tope propio** (aprobado: unos 30 MB en total), sin usar el journald de la máquina:
     de otro modo Ferrebress compartiría su presupuesto (hasta el 10 % del disco, 4 GB como mucho) y
     podría desplazar los registros de otras aplicaciones. En el archivo Quadlet: `LogDriver=k8s-file` y
     `PodmanArgs=--log-opt max-size=30mb` (Podman achica el archivo al llegar al tope). **Sin
     verificar** en Podman 4.9 de Ubuntu 24.04: la clave `PodmanArgs` y el comportamiento exacto del
     tope; se comprueban al instalar y, si no anda, se usa la opción equivalente de esa versión. Se leen
     con `podman logs ferrebress`;
   - **sin** la actualización automática de Podman (sería un temporizador): despliega `switch.sh`, que
     cambia el digest del archivo y reinicia el servicio.
3. El webhook firmado, `switch.sh`, la instalación y la restauración siguen como en ADR-0032, con
   `podman` en lugar de `docker`.
4. **La otra aplicación** sigue con Docker. Pasarla a Podman (un solo motor en la máquina y su demonio
   menos) es una **decisión posterior del responsable, fuera de este proyecto**.

## Justificación
- **Seguridad:** sin demonio ni socket por usuario; systemd hace lo que hacía el demonio.
- **Memoria:** lo que el motor agrega por aplicación baja de 247 MB medidos a unos 15 MB (sin
  verificar); el ahorro, unos 230 MB, **se repite por cada aplicación** que pase a Podman.
- **Agentes:** el contenedor se describe en un archivo declarativo; los comandos y la imagen no cambian.

## Lo que se pierde
- Mientras la otra aplicación siga con Docker, la máquina tiene dos motores de contenedores.
- **Se revisa si** `host.engineOverhead` > 50 MB.
