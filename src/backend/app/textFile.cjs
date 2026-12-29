// RF-LP-10, ADR-0025 §2: what SheetJS has to be told of a list that is text (a .csv, a web page) so it does not guess. It
// runs in the process apart (sheetApart), for importing it and for seeing it.
const signs = [";", "\t", "|", ","];

// How many rows there are, and how many of them each sign cuts in the same number of columns, the most common one; outside
// the quotes. A quote opens only at the start of a cell: the inches of «1/2"» open nothing.
const cutsOf = (text) => {
  const rowsByCuts = signs.map(() => new Map());
  let [rows, cuts, isEmpty, isStart, isInside, isQuoted] = [0, [0, 0, 0, 0], true, true, false, false];
  const endRow = () => {
    if (isEmpty) return;
    rows += 1;
    rowsByCuts.forEach((many, at) => many.set(cuts[at], (many.get(cuts[at]) || 0) + 1));
    [cuts, isEmpty] = [[0, 0, 0, 0], true];
  };
  for (const char of text) {
    const sign = signs.indexOf(char);
    const isBreak = char === "\n" || char === "\r";
    if (char === '"') {
      isQuoted = isQuoted || isStart;
      if (isQuoted) isInside = !isInside;
    }
    const isEnd = !isInside && (isBreak || sign >= 0);
    if (isEnd) isQuoted = false;
    if (isEnd && isBreak) endRow();
    else {
      isEmpty = false;
      if (isEnd) cuts[sign] += 1;
    }
    isStart = isEnd;
  }
  endRow();
  rowsByCuts.forEach((many) => many.delete(0));
  return {
    rows,
    alike: rowsByCuts.map((many) => [...many.values()].reduce((most, one) => Math.max(most, one), 0)),
  };
};

// The sign that separates the columns. SheetJS counts them at the start of the file, and the commas of the descriptions
// win over the «;» Excel saves in Spanish; here the whole file decides. The comma goes last: it is also in the texts and
// in the prices, while another sign that cuts half the rows alike is not there by chance (the rest may be a letterhead).
const separatorOf = (text) => {
  const { rows, alike } = cutsOf(text);
  const clear = alike.findIndex((many, at) => signs[at] !== "," && many > 0 && many * 2 >= rows);
  return signs[clear >= 0 ? clear : alike.indexOf(Math.max(...alike))];
};

// SheetJS takes the tags out of a cell and joins what they had apart: a crossed-out price and the new one
// («<s>1500</s> 1200») would be 15001200. A space stays between them, and they are not a number.
const withNumbersApart = (page) =>
  page.replace(
    /([\d.,])((?:\s*<(?!\/?(?:t[dhr]|table|tbody|thead|tfoot)\b)[^<>]*>)+\s*)(?=[\d.,])/gi,
    "$1&nbsp;$2",
  );

globalThis.textFile = (text) =>
  /^\s*</.test(text) && /<t[dh]\b/i.test(text)
    ? { data: withNumbersApart(text), type: "string" }
    : { data: text, type: "string", separator: separatorOf(text) };
