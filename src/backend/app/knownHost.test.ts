// ADR-0068 §5: with the installation's addresses known, no other opens the app: a link it mails never carries one that whoever
// asked made up, whatever the web server in front lets through.
import { describe, expect, it } from "vitest";
import { testApp } from "./testApp";

const hosts = ["tienda.example", "antes.example"];
const statusOf = async (url: string, own: readonly string[] = hosts): Promise<number> => {
  const { app } = await testApp({ hosts: own });
  return (await app.request(url)).status;
};

describe("knownHost", () => {
  it.each([
    "http://tienda.example",
    "http://antes.example",
    "http://TIENDA.example:443",
    "http://tienda.example.",
  ])("ADR-0068 §5: %s is the installation's", async (origin) =>
    expect(await statusOf(`${origin}/api/nothing`)).toBe(401),
  );

  it.each([
    "http://otra.example",
    "http://127.0.0.1:8081",
    "http://tienda.example.otra.example",
    "http://tienda.example..",
  ])("ADR-0068 §5: %s is not: neither a screen nor the API, and it says what to look at", async (origin) => {
    const { app } = await testApp({ hosts });
    for (const path of ["/", "/api/login/installation"]) {
      const response = await app.request(origin + path);
      expect([response.status, response.headers.get("X-Content-Type-Options")]).toEqual([421, "nosniff"]);
      expect(await response.text()).toContain("Host");
    }
  });

  it("ADR-0041 §6: the health check is asked from the machine, with any", async () => {
    expect(await statusOf("http://localhost/api/health")).toBe(200);
  });

  it("without addresses (development, a server installed before), any opens it", async () => {
    expect(await statusOf("http://otra.example/api/nothing", [])).toBe(401);
  });
});
