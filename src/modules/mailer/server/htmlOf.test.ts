// RF-CR-07: the HTML part says what the text says, and no name can add anything to it.
import { expect, it } from "vitest";
import { htmlOf } from "./htmlOf";

const bodyOf = (text: string): string | undefined => /<body>(.*)<\/body>/s.exec(htmlOf(text))?.[1];

it("RF-CR-07: paragraphs and lines, and an address alone on its line is its own link", () => {
  expect(bodyOf("Hola:\n\nEntrá acá:\nhttps://ejemplo.com/recibo#a1")).toBe(
    '<p>Hola:</p><p>Entrá acá:<br><a href="https://ejemplo.com/recibo#a1">https://ejemplo.com/recibo#a1</a></p>',
  );
});

it("RF-CR-07: a hostile name is only text, also with an address inside", () => {
  expect(bodyOf('Hola, <img src="x"> & https://otro.ejemplo.com:')).toBe(
    "<p>Hola, &lt;img src=&quot;x&quot;&gt; &amp; https://otro.ejemplo.com:</p>",
  );
  expect(bodyOf('https://a.ejemplo.com/"onclick="x')).not.toContain('"onclick');
  expect(bodyOf("javascript:alert(1)")).toBe("<p>javascript:alert(1)</p>");
});
