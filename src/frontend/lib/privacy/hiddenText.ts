// Money («$ 10.258» → «$ ****») and percentages («50%» → «** %»); a bare number right after a raised
// «$» (Amount) is money too.
const MONEY = /\$\s?\d[\d.]*(,\d+)?/g;
const PERCENT = /\d+(,\d+)?\s?%/g;
const BARE = /^(\s*)\d[\d.]*(,\d+)?(\s*)$/;
// Text inside these stays as it is: what the customer pays (data-keep) and the bubbles.
const KEEP = "[data-keep], [role='tooltip'], script, style, template";

const originals = new WeakMap<Text, string>();

const followsCurrency = (node: Text): boolean =>
  node.previousSibling instanceof HTMLElement && node.previousSibling.hasAttribute("data-currency");

const masked = (node: Text): string => {
  const text = node.data.replace(MONEY, "$ ****").replace(PERCENT, "** %");
  return text === node.data && followsCurrency(node) ? node.data.replace(BARE, "$1****$3") : text;
};

// The text nodes of the page whose numbers the eye hides, and what they said before.
export const hiddenText = {
  mask: (node: Text): void => {
    if (node.parentElement?.closest(KEEP)) return;
    const text = masked(node);
    if (text === node.data) return;
    originals.set(node, node.data);
    node.data = text;
  },
  // The page wrote new text into a hidden node: the old original no longer applies.
  forget: (node: Text): void => {
    originals.delete(node);
  },
  restore: (node: Text): void => {
    const text = originals.get(node);
    if (text === undefined) return;
    originals.delete(node);
    node.data = text;
  },
};
