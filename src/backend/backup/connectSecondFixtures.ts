// Tests only (RF-CF-31): a server where several SuperAdministradores connect their own invented Google Drive, one after the other.
import { postJson } from "@backend/app/postJson";
import { connectTestApp, type ConnectTest } from "./connectTestApp";
import { connectThroughGoogle } from "./driveConnectFixtures";
import { addSuperAdmin } from "./severalDrivesFixtures";

export const owner = "usuario1@ejemplo.com";

// connect: with that account at Google; what the browser comes back with.
export type DrivesWorld = ConnectTest & { connect: (email: string) => Promise<string> };

export const drivesWorld = async (): Promise<DrivesWorld> => {
  const made = await connectTestApp();
  for (const n of [2, 3, 4]) await addSuperAdmin(made.test.db, `super-${n}`, `super${n}@ejemplo.com`);
  const connect = async (email: string): Promise<string> => {
    made.google.consent.email = email;
    made.google.drive.revoked = false;
    const { callback } = await connectThroughGoogle(made.test, made.google);
    return String(callback.headers.get("Location")).replace("/backups?drive=", "");
  };
  return { ...made, connect };
};

export const disconnect = (test: ConnectTest["test"], drive: number): Promise<Response> =>
  test.request("/api/backup/drive/disconnect", postJson({ drive }));
