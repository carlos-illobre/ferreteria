// RF-US-34: advice for a common domain mistyped, and silence for every domain that may be right.
import { describe, expect, it } from "vitest";
import { domainAdvice } from "./domainAdvice";

describe("domainAdvice", () => {
  it.each([
    ["gmial.com", "gmail.com"],
    ["gamil.com", "gmail.com"],
    ["gmal.com", "gmail.com"],
    ["gmai.com", "gmail.com"],
    ["gmaill.com", "gmail.com"],
    ["gnail.com", "gmail.com"],
    ["gmail.con", "gmail.com"],
    ["gmail.cm", "gmail.com"],
    ["gmail.om", "gmail.com"],
    ["gmail.cmo", "gmail.com"],
    ["gmail.vom", "gmail.com"],
    ["gmail.comm", "gmail.com"],
    ["gmial.con", "gmail.com"],
    ["GMIAL.COM", "gmail.com"],
    ["goglemail.com", "googlemail.com"],
    ["hotmial.com", "hotmail.com"],
    ["hotmal.com", "hotmail.com"],
    ["hormail.com", "hotmail.com"],
    ["hotmial.com.ar", "hotmail.com.ar"],
    ["outlok.com", "outlook.com"],
    ["yaho.com", "yahoo.com"],
    ["yahooo.com.ar", "yahoo.com.ar"],
    ["yahoo.con.ar", "yahoo.com.ar"],
    ["iclud.com", "icloud.com"],
    ["live.con", "live.com"],
  ])("RF-US-34: «%s» advises «%s»", (typed, meant) => {
    expect(domainAdvice(`usuario1@${typed}`)).toEqual({ address: `usuario1@${meant}`, isUnfinished: false });
  });

  it.each(["gmail.co", "yahoo.co"])("RF-US-34: «%s» may still be being typed", (typed) => {
    expect(domainAdvice(`usuario1@${typed}`)).toEqual({ address: `usuario1@${typed}m`, isUnfinished: true });
  });

  it("RF-US-34: what goes before the «@» stays as it was written", () => {
    expect(domainAdvice("Usuario.1+x@gmial.com")?.address).toBe("Usuario.1+x@gmail.com");
  });

  // The common ones, and those that look like them but are somebody's.
  it.each(
    `gmail.com googlemail.com hotmail.com hotmail.com.ar outlook.com outlook.com.ar yahoo.com yahoo.com.ar live.com
    live.com.ar icloud.com
    mail.com ymail.com email.com gmx.com gmx.net gmx.es fmail.com zmail.com hmail.com rocketmail.com fastmail.com
    fastmail.fm protonmail.com proton.me pm.me zoho.com aol.com me.com mac.com msn.com tutanota.com yandex.com
    mail.ru inbox.com hushmail.com usa.com
    hotmail.es hotmail.fr hotmail.it hotmail.co.uk hotmail.com.br outlook.es outlook.cl outlook.com.br outlook.com.au
    yahoo.es yahoo.ca yahoo.co.uk yahoo.co.in yahoo.com.br yahoo.com.au yahoo.com.mx yahoo.com.ae yahoo.com.sg
    yahoo.de live.cl live.co.uk live.com.mx live.co live.cam live.nl
    life.com line.com like.com love.com give.com olive.com alive.com cloud.com icloud.net grail.com gmall.com
    gemail.com mailbox.org look.com
    ejemplo.com ejemplo.com.ar ejemplo.net.ar ejemplo.org ejemplo.gob.ar ejemplo.edu.ar mail.ejemplo.com
    gmail.ejemplo.com fibertel.com.ar speedy.com.ar arnet.com.ar ciudad.com.ar ferreteria.com.ar ferreteria.co
    gmail g gmail. gmail.c hotmail.com.a`.split(/\s+/),
  )("RF-US-34: «%s» gets no advice", (domain) => {
    expect(domainAdvice(`usuario1@${domain}`)).toBeNull();
  });

  it.each(["", "usuario1", "@gmial.com", "gmial.com", "usuario1@"])(
    "RF-US-34: «%s», no whole address, gets no advice",
    (typed) => {
      expect(domainAdvice(typed)).toBeNull();
    },
  );
});
