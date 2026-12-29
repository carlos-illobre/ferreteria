// RF-LP-10, ADR-0025 §2: what SheetJS has to be told of a list that is text (a .csv, a web page) so it does not guess. It
// runs in the process apart (sheetApart), for importing it and for seeing it.
const signs = [";", "\t", "|", ","];

const isBreak = (char) => char === "\n" || char === "\r";
const isDigit = (char) => char >= "0" && char <= "9";

// The most common number of columns a sign cuts, and how many rows it cuts so.
const mostCommon = (rowsByCuts) =>
  [...rowsByCuts]
    .filter(([cuts]) => cuts > 0)
    .reduce(
      (best, [cuts, rows]) =>
        rows > best.rows || (rows === best.rows && cuts > best.cuts) ? { cuts, rows } : best,
      {
        cuts: 0,
        rows: 0,
      },
    );

// What each sign cuts, and how many rows there are; outside the quotes. A quote opens only at the start of a cell: the
// inches of «1/2"» open nothing. The last count is of the commas that are neither of a text («Caño, negro») nor of a price
// («1,5»).
const cutsOf = (text) => {
  const counted = [...signs, "bare comma"].map(() => new Map());
  let [rows, cuts, isEmpty, isStart, isInside, isQuoted] = [0, [0, 0, 0, 0, 0], true, true, false, false];
  const endRow = () => {
    if (isEmpty) return;
    rows += 1;
    counted.forEach((many, at) => many.set(cuts[at], (many.get(cuts[at]) || 0) + 1));
    [cuts, isEmpty] = [[0, 0, 0, 0, 0], true];
  };
  for (let at = 0; at < text.length; at += 1) {
    const char = text[at];
    const sign = signs.indexOf(char);
    if (char === '"') {
      isQuoted = isQuoted || isStart;
      if (isQuoted) isInside = !isInside;
    }
    const isEnd = !isInside && (isBreak(char) || sign >= 0);
    if (isEnd) isQuoted = false;
    if (isEnd && isBreak(char)) endRow();
    else {
      isEmpty = false;
      if (isEnd) cuts[sign] += 1;
      if (isEnd && char === "," && text[at + 1] !== " " && !(isDigit(text[at - 1]) && isDigit(text[at + 1])))
        cuts[4] += 1;
    }
    isStart = isEnd;
  }
  endRow();
  return {
    rows,
    signs: signs.map((sign, at) => ({ sign, ...mostCommon(counted[at]) })),
    bare: mostCommon(counted[4]),
  };
};

const isBetter = (one, other) => one.rows > other.rows || (one.rows === other.rows && one.cuts > other.cuts);
const bestOf = (cut) => cut.reduce((best, one) => (isBetter(one, best) ? one : best));

// The sign that separates the columns: the one that cuts more rows alike, and more columns on a tie. SheetJS counts them at
// the start of the file, and the commas of the descriptions win over the «;» Excel saves in Spanish; here the whole file
// decides, and against another sign that cuts half of the rows only the bare commas count.
const separatorOf = (text) => {
  const { rows, signs: cut, bare } = cutsOf(text);
  const other = bestOf(cut.slice(0, -1));
  if (other.rows * 2 < rows || other.rows === 0) return bestOf(cut).sign;
  return isBetter(bare, other) ? "," : other.sign;
};

// Whether the text ends inside a cell's quotes, as SheetJS cuts it: everything after them would be one cell, and its
// products lost without notice.
const endsInQuotes = (text, separator) => {
  let [start, isInside] = [0, false];
  for (let at = 0; at < text.length; at += 1) {
    const char = text[at];
    if (char === '"' && text[start] === '"') isInside = !isInside;
    else if (!isInside && (char === separator || isBreak(char))) start = at + 1;
  }
  return isInside;
};

const cutText = (text) => {
  // A file may say it itself, in its first line.
  const [, own] = /^sep=(.)[\r\n]/.exec(text) || [];
  const separator = own || separatorOf(text);
  if (endsInQuotes(text, separator)) throw new Error("A quote that is not closed.");
  return { data: text, type: "string", separator };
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
    : cutText(text);
