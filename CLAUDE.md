# Agent entry point

- Project rules (Spanish, highest priority): `docs/constitucion.md`.
- Specification: `docs/` (requirements, use cases, ADRs). The approved app in `src/frontend`
  (desktop view) is the visual source of truth; the mockup it was built from no longer exists.
- Code (`src/frontend`, `src/shared`, later `src/backend`): read `src/CONVENTIONS.md` before touching `src/`.
- `proceso-sdd/` is raw data kept for the owner, to be processed when the project ends. Do not
  read, search or cite it unless the owner asks. Only the agent talking directly with the owner
  writes to it, without being asked and straight to `main`: what the owner likes, their
  corrections and their regrets about the process. It only appends; to number an entry it reads
  just the last `## Entrada` heading. Subagents never touch it.
- Talk to the project owner in Spanish (rioplatense). Code and code comments in English.
