// CU-18 RF-GE-07 RF-GE-08 RF-GE-09: the photo box of a reading in its states.
import type { JSX } from "preact";
import { formReading } from "@domain/LiveReading/formReading";
import { ReadProblem } from "@domain/ReceiptUpload/ReadProblem";
import { ReceiptReading, type ReceiptReadingProps } from "@domain/ReceiptUpload/ReceiptReading";
import { ReceiptUpload } from "@domain/ReceiptUpload/ReceiptUpload";
import { SpendNear } from "@domain/ReceiptUpload/SpendNear";
import { mockDelay } from "@lib/dev/mockDelay";
import { Stack } from "@modules/ui-kit/client/ui/index";

const noop = (): void => undefined;

const sample = (read: () => Promise<{ readingId: null }>) =>
  formReading<File, { readingId: null }>({ read, discard: async () => undefined, onRead: noop });
const reads = sample(() => mockDelay(900, { readingId: null }));
const fails = sample(() => mockDelay(900).then(() => Promise.reject(new Error("read"))));

const Box = ({ reading, spend }: Pick<ReceiptReadingProps, "reading" | "spend">): JSX.Element => (
  <ReceiptReading
    reading={reading}
    {...(spend && { spend })}
    onFile={(file) => void reading.read(file)}
    onRemove={() => reading.leave()}
    onManual={() => reading.leave()}
  />
);

// The first one reads; the second fails, to see «No se pudo leer la foto» (Reintentar fails again).
export const ReceiptUploadSample = (): JSX.Element => (
  <Stack>
    <Box reading={reads} spend="ok" />
    <Box reading={fails} spend="near" />
    <ReceiptUpload spend="over" onFile={noop} />
  </Stack>
);

export const ReadProblemSample = (): JSX.Element => (
  <Stack>
    <ReadProblem kind="failed" onRetry={noop} onManual={noop} />
    <ReadProblem kind="failed" onManual={noop} />
    <ReadProblem kind="over" />
    <div style={{ height: "320px" }}>
      <ReadProblem kind="failed" isPanel onRetry={noop} onManual={noop} />
    </div>
    <div>
      <SpendNear spend="near" />
    </div>
  </Stack>
);
