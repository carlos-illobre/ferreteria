// ADR-0034 §9: the data of each event of a provider's stream (server-sent events), as it comes: a chunk may be cut anywhere, also
// inside a letter or an end of line. onChunk hears every chunk, so a sign of life with nothing in it («ping») counts too. An
// event cut by the end of the stream is none, as the standard says.

// RNF-30: more than the 8192 tokens asked for at most take, one by one in events of some 300 bytes.
export const mostStreamBytes = 8 * 1024 * 1024;

const lineEnd = /\r\n|\n|\r(?!$)/;

async function* linesOf(body: ReadableStream<Uint8Array>, onChunk: () => void): AsyncGenerator<string> {
  const decoder = new TextDecoder();
  let bytes = 0;
  let rest = "";
  for await (const chunk of body) {
    onChunk();
    bytes += chunk.byteLength;
    if (bytes > mostStreamBytes) throw new Error("The stream is too long.");
    const lines = (rest + decoder.decode(chunk, { stream: true })).split(lineEnd);
    rest = lines.pop() as string;
    yield* lines;
  }
}

export async function* sseData(
  body: ReadableStream<Uint8Array>,
  onChunk: () => void,
): AsyncGenerator<string> {
  let data: string[] = [];
  for await (const line of linesOf(body, onChunk)) {
    if (line.startsWith("data:")) data.push(line.slice(5).trimStart());
    if (line !== "" || data.length === 0) continue;
    yield data.join("\n");
    data = [];
  }
}
