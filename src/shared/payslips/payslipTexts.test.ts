// RF-RS-09 RF-RS-67: small texts both sides share: a name as people say it, and the address in the QR that links a phone.
import { expect, it } from "vitest";
import { phoneLink } from "./phoneLink";
import { plainName } from "./plainName";

it("RF-RS-09: «Apellido, Nombre» is said «Nombre Apellido»", () => {
  expect([plainName("Ejemplo, Ana"), plainName("Ana")]).toEqual(["Ana Ejemplo", "Ana"]);
});

it("RF-RS-67 RF-RS-70: the code goes after the «#», which no browser sends", () => {
  const { hash, pathname, search } = new URL(phoneLink.of("https://ejemplo.com/", "abc"));
  expect([pathname, search, hash]).toEqual(["/recibo", "", "#vincular=abc"]);
});
