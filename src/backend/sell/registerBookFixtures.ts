// Tests only (ADR-0046, RF-VE-13, RF-VE-09): each day's cash register kept by hand: it opens with its first sale and closes, uncounted, with the
// first one of a later day, at its last sale. It uses nothing of the application on purpose.
export interface Register {
  openedAt: string;
  isAlone: boolean;
  change: number;
  // By itself: at which time and what it should have had then, in all.
  closedAlone: { at: string; expected: number } | null;
  isCounted: boolean;
}

const isLeftOpen = ({ isCounted, closedAlone }: Register): boolean => !isCounted && closedAlone === null;
const mayChange = ({ isCounted, isAlone }: Register): boolean => isAlone && !isCounted;

export class RegisterBook {
  readonly days: Record<string, Register> = {};
  private readonly lastSales: Record<string, string> = {};
  private lastChange = 0;
  // What a day took and gave, in all, with that change.
  private readonly held: (day: string, change: number) => number;

  constructor(held: (day: string, change: number) => number) {
    this.held = held;
  }

  // Before each sale, whatever it was paid with.
  sale(at: string): void {
    const today = at.slice(0, 10);
    Object.keys(this.days)
      .filter((day) => day < today)
      .forEach((day) => this.leave(day));
    if (!this.days[today]) this.open(at, this.lastChange, true);
    this.lastSales[today] = [this.lastSales[today] ?? "", at].sort().at(-1) as string;
  }

  // Said by a person, before a sale opened it or after: whether it could be.
  sayChange(at: string, change: number): boolean {
    const register = this.days[at.slice(0, 10)];
    if (!register) this.open(at, change, false);
    else if (mayChange(register)) register.change = this.lastChange = change;
    else return false;
    return true;
  }

  // The days a person may still count: the open ones and those that closed by themselves.
  uncounted(): string[] {
    return Object.keys(this.days).filter((day) => !this.days[day]?.isCounted);
  }

  private leave(day: string): void {
    const register = this.days[day] as Register;
    if (!isLeftOpen(register)) return;
    const at = this.lastSales[day] ?? register.openedAt;
    register.closedAlone = { at, expected: this.held(day, register.change) };
  }

  private open(at: string, change: number, isAlone: boolean): void {
    this.days[at.slice(0, 10)] = { openedAt: at, isAlone, change, closedAlone: null, isCounted: false };
    this.lastChange = change;
  }
}
