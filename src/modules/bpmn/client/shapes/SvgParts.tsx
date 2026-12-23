// RF-PN-02, RF-PN-19: draws the parts of an element (svgPart), each with its part's class; a text part is a text node.
import { createElement, type JSX } from "preact";
import type { SvgPart } from "./svgPart";

export const SvgParts = ({ parts }: { parts: SvgPart[] }): JSX.Element => (
  <>
    {parts.map(({ tag, part, attrs, text }, at) =>
      createElement(tag, { key: at, class: part, ...attrs }, text),
    )}
  </>
);
