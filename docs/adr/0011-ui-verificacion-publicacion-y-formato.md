# ADR-0011 — Revisión automática, publicación del frontend y formato del código

- **Estado:** Aceptado (diseño de UI). Aprobado por el responsable (SI); se implementa en la primera
  tarea de la construcción. El punto 2 lo reemplaza ADR-0015 (2026-12-15): sin maqueta, `main` se
  publica en la raíz y cada rama en `ramas/<rama>/`.
- **Fecha:** 2026-12-13
- **Requerimientos relacionados:** Constitución 2.1.2 y art. 12; ADR-0008, ADR-0010

## Contexto
El artículo 12 pide que los límites del código los verifique una herramienta, pero `pnpm lint` y
`pnpm typecheck` solo corren donde alguien los ejecute. El responsable revisa la maqueta
abriéndola publicada, no leyendo código, y quiere revisar el frontend de la misma forma.

## Decisión
1. **Revisión automática en cada PR:** una acción de GitHub corre `pnpm lint`, `pnpm typecheck`,
   la verificación de formato y `pnpm build` en cada PR que toque código. Si algo falla, el PR
   queda en rojo antes de la revisión.
2. **Publicación del frontend:** cada push publica la aplicación navegable en GitHub Pages, al lado
   de la maqueta. `main` va en `app/`; cada rama, en una carpeta propia. Así se compara el frontend
   con la maqueta en el navegador. La publicación de la maqueta se ajusta para no borrar la de la
   aplicación. Al recargar una pantalla interna, se vuelve a la misma pantalla.
3. **Formato automático:** Prettier deja todo el código con el mismo estilo. El código que no
   respeta el formato no pasa la revisión del punto 1. No toca `docs/` ni los Markdown.

## Alternativas consideradas
| Alternativa | Pros | Contras |
|---|---|---|
| Revisar solo en la máquina del agente | Sin configuración | Una regla que nadie hace cumplir se termina rompiendo |
| Revisar el frontend con capturas en el PR | No hay que publicar | No se puede navegar ni probar como la aplicación real |
| Formato a mano según las convenciones | Una herramienta menos | Diferencias de espacios que ensucian los diffs y gastan tokens |

## Consecuencias
- Un PR en verde ya cumple los límites del artículo 12: la revisión del responsable se concentra
  en lo visual y en el comportamiento.
- Cada PR de construcción trae el link a la versión publicada.
