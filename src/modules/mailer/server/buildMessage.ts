// The mail as Google takes it (RFC 5322 and MIME; ADR-0062 §5, RF-CR-07): one sender, one recipient, one text (plain and as HTML, the
// same words: htmlOf.ts) and at most one attachment. Only
// ASCII comes out: the subject and the attachment's name are encoded and the bodies go in base64, so no text can add a header, a recipient nor a part.
// The boundary has characters base64 never has.
import type { AttachmentKind } from "../shared/types";
import { htmlOf } from "./htmlOf";

export const attachmentTypes = {
  "application/pdf": { kind: "pdf", extension: "pdf" },
  "image/png": { kind: "image", extension: "png" },
  "image/jpeg": { kind: "image", extension: "jpg" },
  "image/webp": { kind: "image", extension: "webp" },
} as const satisfies Record<string, { kind: AttachmentKind; extension: string }>;

export interface MailAttachment {
  // Without its extension, which comes from the type.
  name: string;
  type: keyof typeof attachmentTypes;
  bytes: Uint8Array;
}

export interface MailMessage {
  from: string;
  // The name shown for the sender; without one, only the address.
  fromName?: string | undefined;
  to: string;
  subject: string;
  text: string;
  attachment?: MailAttachment | undefined;
}

const newLine = "\r\n";
const boundary = "=_mailer_part";
const textBoundary = "=_mailer_text";
// An encoded word may take 75 characters, the wrapping included: 45 bytes are 60 in base64.
const wordBytes = 45;
// A line may take 998 characters, and each letter of a name up to 12 once encoded.
const nameLetters = 75;

// A line break or any other control character in a name is a space.
const plain = (text: string): string => text.replace(/\p{Cc}+/gu, " ").trim();

const wordsOf = (text: string): string[] => {
  const words = [""];
  for (const letter of text) {
    const last = words.at(-1) + letter;
    if (Buffer.byteLength(last) <= wordBytes) words[words.length - 1] = last;
    else words.push(letter);
  }
  return words;
};

// RFC 2047, folded: one encoded word per line, never cutting a letter.
const encodedHeader = (text: string): string =>
  wordsOf(plain(text))
    .map((word) => `=?UTF-8?B?${Buffer.from(word).toString("base64")}?=`)
    .join(`${newLine} `);

const base64Lines = (bytes: Uint8Array | string): string =>
  Buffer.from(bytes as Uint8Array)
    .toString("base64")
    .replace(/.{76}(?=.)/g, `$&${newLine}`);

// RFC 5987: every byte but letters, digits, «-», «.» and «_».
const percented = (text: string): string =>
  [...Buffer.from(text)]
    .map((byte) => {
      const letter = String.fromCharCode(byte);
      return /[A-Za-z0-9._-]/.test(letter) ? letter : `%${byte.toString(16).toUpperCase().padStart(2, "0")}`;
    })
    .join("");

export const attachmentFileName = ({ name, type }: Pick<MailAttachment, "name" | "type">): string => {
  const safe = [...plain(name).replace(/[/\\]/g, "-")].slice(0, nameLetters).join("");
  return `${safe}.${attachmentTypes[type].extension}`;
};

const wordsPart = (type: "plain" | "html", text: string): string[] => [
  `Content-Type: text/${type}; charset=UTF-8`,
  "Content-Transfer-Encoding: base64",
  "",
  base64Lines(text),
];

// RFC 2046: the same thing twice, the plainest first.
const textPart = (text: string): string[] => [
  `Content-Type: multipart/alternative; boundary="${textBoundary}"`,
  "",
  `--${textBoundary}`,
  ...wordsPart("plain", text.replace(/\r?\n/g, newLine)),
  `--${textBoundary}`,
  ...wordsPart("html", htmlOf(text)),
  `--${textBoundary}--`,
];

// The name goes twice: in ASCII for the oldest readers, and whole.
const attachmentPart = (attachment: MailAttachment): string[] => {
  const fileName = attachmentFileName(attachment);
  return [
    `Content-Type: ${attachment.type}`,
    "Content-Transfer-Encoding: base64",
    `Content-Disposition: attachment; filename="${fileName.replace(/[^A-Za-z0-9 ._-]/g, "_")}";`,
    ` filename*=UTF-8''${percented(fileName)}`,
    "",
    base64Lines(attachment.bytes),
  ];
};

const bodyOf = ({ text, attachment }: MailMessage): string[] =>
  attachment
    ? [
        `Content-Type: multipart/mixed; boundary="${boundary}"`,
        "",
        `--${boundary}`,
        ...textPart(text),
        `--${boundary}`,
        ...attachmentPart(attachment),
        `--${boundary}--`,
      ]
    : textPart(text);

const senderOf = ({ from, fromName }: MailMessage): string =>
  fromName ? `${encodedHeader(fromName)}${newLine} <${from}>` : from;

export const buildMessage = (message: MailMessage): string =>
  [
    `From: ${senderOf(message)}`,
    `To: ${message.to}`,
    `Subject: ${encodedHeader(message.subject)}`,
    "MIME-Version: 1.0",
    ...bodyOf(message),
    "",
  ].join(newLine);
