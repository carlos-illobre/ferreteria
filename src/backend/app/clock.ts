// The server's clock (ADR-0023 §5): one place to ask the time, so tests fix it (ADR-0046).
export type Clock = () => Date;
