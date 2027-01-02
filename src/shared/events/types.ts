// What the server tells a user's open screens through GET /api/events (ADR-0030): event name → data. A
// feature that sends an event adds its line here.
import type { SheetStep } from "../lists/sheetPathTypes";
import type { PhotoAskId } from "../phonePhoto/types";

export interface ServerEvents {
  // «Celular conectado» on the computer (ADR-0030 §3): the user's phone has the channel open; on the phone, the
  // computer it works for (RF-US-06).
  presence: { isPhoneConnected: boolean; isComputerConnected: boolean };
  // RF-US-31: this session's account was taken away; the device forgets what it kept and opens Ingreso.
  accountRemoved: Record<string, never>;
  // RF-US-24, ADR-0047 §4: this user's roles, or the permissions of one of them, changed; the screen asks for its
  // account again and redraws.
  permissionsChanged: Record<string, never>;
  // RF-US-38: somebody's roles, or what one of them gives, or who may sign in, changed; «Qué puede hacer» asks again.
  userAccessChanged: Record<string, never>;
  // ADR-0029 §3: product rows changed; a visible screen with a finder asks for what changed since its version.
  catalogChanged: { version: number };
  // CU-10 RF-VE-13: a sale was recorded, which may have opened or closed a cash register; Ventas del día asks for its day again.
  saleRecorded: Record<string, never>;
  // RF-US-06, ADR-0030 §2: a code the user's phone read, for the screen open on their computer.
  scan: { code: string };
  // RF-US-06, ADR-0030 §2: the computer asks the user's phone to open its camera for it, or to close it.
  phoneScan: { isOpen: boolean };
  // RF-GE-19, RF-US-04, ADR-0030 §2: the computer asks the user's phone to open its camera for a photo, or ends that ask.
  // productName: whose photo, only of a product.
  photoAsk: PhotoAskId & { isOpen: boolean; productName: string | null };
  // RF-GE-19, RF-US-04, ADR-0030 §2: the photo the phone took for that ask (WebP, base64), or null: its camera was
  // closed without one.
  phonePhoto: PhotoAskId & { photo: string | null };
  // CU-20 RF-CF-12: a copy or a restore test ended; «Copias de seguridad» asks for its state again.
  backupChanged: Record<string, never>;
  // CU-04, ADR-0067 §7: a sheet on its way is in another step; who has it open asks for it again, and Planillas and the menu for their
  // numbers. notice: what to tell whoever is in another screen («Una pregunta sobre la lista de …», «Contestar»); null: nothing.
  listSheetChanged: {
    sheetId: string;
    step: SheetStep["kind"];
    notice: { text: string; action: string } | null;
  };
  // RF-CF-33: a copy is being put in place: every screen waits for the server to come back; or it was left, and goes on.
  recovering: { isOn: boolean };
  // RF-RS-67: the employee's phone read the QR this person shows, or was linked.
  employeePhone: { employeeId: string; step: "read" | "linked" };
  // CU-22 RF-PN-08: a diagram was created, saved, renamed, set back or deleted, and who did it (their name, as the
  // list shows it); Procesos asks for it again.
  processesChanged: { id: string; by: string };
}
