// CU-04 RF-LP-02 RF-LP-03 ADR-0025 §1: every parser the import tries. A new format adds its parser here.
import type { ParserContract } from "./parserContract";
import { erpa } from "./parsers/erpa";
import { ixnova } from "./parsers/ixnova";
import { parser3ge } from "./parsers/parser3ge";

export const parsers: ParserContract[] = [parser3ge, erpa, ixnova];
