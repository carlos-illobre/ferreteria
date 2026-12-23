// Types for saxen 12.1.0, which ships none: only the part the module's XML reader uses (ADR-0051 §2, §6).
declare module "saxen" {
  type Decode = (text: string) => string;
  type Attributes = () => Record<string, string>;

  export class Parser {
    ns(uriToPrefix: Record<string, string>): this;
    on(event: "openTag", handler: (name: string, attrs: Attributes, decode: Decode) => void): this;
    on(event: "closeTag", handler: (name: string) => void): this;
    on(event: "text", handler: (text: string, decode: Decode) => void): this;
    on(event: "cdata" | "attention" | "question", handler: (text: string) => void): this;
    on(event: "error" | "warn", handler: (error: Error) => void): this;
    parse(xml: string): Error | null;
    stop(): void;
  }
}
