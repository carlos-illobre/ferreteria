// S3 SRV-13 (RF-CF-16, ADR-0049 §3.4): one change of a secret at a time in this process, so two saves at once read
// what the first left: «cargó» and then «reemplazó», never «cargó» twice. A failed change does not hold the next one.
import type { SecretId } from "@shared/secrets/secretCatalog";

const queues = new Map<SecretId, Promise<unknown>>();

export const secretLock = <T>(id: SecretId, change: () => Promise<T>): Promise<T> => {
  const done = (queues.get(id) ?? Promise.resolve()).then(change);
  queues.set(
    id,
    done.catch(() => undefined),
  );
  return done;
};
