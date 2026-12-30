// The message handed to Gmail (ADR-0062 §5, RF-CR-07; analisis/correo.md §5): read back as a mail program does, it is what was asked for, and no name nor
// text adds a header, a recipient nor a part.
import { describe, expect, it } from "vitest";
import { buildMessage, type MailAttachment } from "./buildMessage";
import { isMailAddress } from "./isMailAddress";
import { readMessage } from "./mailerFixtures";

const basic = {
  from: "negocio@ejemplo.com",
  to: "usuario1@ejemplo.com",
  subject: "Año nuevo",
  text: "Hola,\nchau",
};
const pdf = (name: string, bytes: Uint8Array = Buffer.from("%PDF")): MailAttachment => ({
  name,
  type: "application/pdf",
  bytes,
});

describe("buildMessage", () => {
  it("RF-CR-07: recipient, subject with accents, text and an attachment with the same bytes", () => {
    const bytes = Uint8Array.from({ length: 5000 }, (_, index) => index % 256);
    const { headers, parts } = readMessage(
      buildMessage({ ...basic, attachment: pdf("Recibo de año", bytes) }),
    );
    expect(headers).toMatchObject({ From: basic.from, To: basic.to, Subject: "Año nuevo" });
    expect(parts[0]?.body.toString()).toBe("Hola,\r\nchau");
    expect(parts[2]?.headers).toMatchObject({
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="Recibo de a_o.pdf"; filename*=UTF-8''Recibo%20de%20a%C3%B1o.pdf`,
    });
    expect(Buffer.compare(parts[2]?.body as Buffer, bytes)).toBe(0);
  });

  it("ADR-0062 §1: without an attachment it is only its text, plain and as HTML", () => {
    const { parts } = readMessage(buildMessage(basic));
    expect(parts.map(({ body }) => body.toString())).toEqual([
      "Hola,\r\nchau",
      expect.stringContaining("<p>Hola,<br>chau</p>"),
    ]);
  });

  it("ADR-0062 §1: the sender's name goes next to the address, and a hostile one is only a name", () => {
    const { From } = readMessage(buildMessage({ ...basic, fromName: "El Tornillo Ñandú" })).headers;
    expect(From).toBe("El Tornillo Ñandú <negocio@ejemplo.com>");
    const evil = buildMessage({ ...basic, fromName: "x <otro@ejemplo.com>\r\nBcc: otro@ejemplo.com" });
    expect(evil.split("\r\n").filter((line) => line.includes("@"))).toEqual([
      " <negocio@ejemplo.com>",
      "To: usuario1@ejemplo.com",
    ]);
  });

  it("RFC 5322: only ASCII and no line past its length, with a long subject and name", () => {
    const long = "ñandú 🦤 ".repeat(60);
    const message = buildMessage({ ...basic, subject: long, attachment: pdf(long) });
    expect(message).toMatch(/^[\x20-\x7e\r\n]+$/);
    expect(Math.max(...message.split("\r\n").map((line) => line.length))).toBeLessThanOrEqual(998);
    expect(readMessage(message).headers["Subject"]).toBe(long.trim());
  });

  it("ADR-0062 §5: a line break in the subject or in the name adds no header, no recipient and no part", () => {
    const evil = 'x\r\nBcc: otro@ejemplo.com\r\n\r\n--=_mailer_part\r\n"; a/b';
    const plain = Object.keys(readMessage(buildMessage({ ...basic, attachment: pdf("x") })).headers);
    const { headers, parts } = readMessage(
      buildMessage({ ...basic, subject: evil, text: evil, attachment: pdf(evil) }),
    );
    expect(Object.keys(headers)).toEqual(plain);
    expect(parts).toHaveLength(3);
    expect(headers["Subject"]).not.toMatch(/[\r\n]/);
    expect(parts[2]?.headers["Content-Disposition"]).not.toMatch(/["/].*;.*"\s*;.*"/);
  });
});

describe("isMailAddress", () => {
  it.each([
    ["usuario1@ejemplo.com", true],
    ["nombre.apellido+recibo@correo.ejemplo.com", true],
    ["", false],
    ["usuario1", false],
    ["usuario1@ejemplo", false],
    ["usuario1@ejemplo.com\n", false],
    ["usuario1@ejemplo.com\r\nBcc: otro@ejemplo.com", false],
    ["usuario1@ejemplo.com, otro@ejemplo.com", false],
    ["Ana <usuario1@ejemplo.com>", false],
    ["ñandú@ejemplo.com", false],
    [`${"a".repeat(250)}@ejemplo.com`, false],
  ])("ADR-0062 §5: %j is one address: %s", (text, expected) => {
    expect(isMailAddress(text)).toBe(expected);
  });
});
