// CU-18 RF-GE-07 RF-GE-08 RF-GE-09: the photo box of a reading in its states.
import type { JSX } from "preact";
import { ReadProblem } from "@domain/ReceiptUpload/ReadProblem";
import { ReceiptUpload } from "@domain/ReceiptUpload/ReceiptUpload";
import { SpendNear } from "@domain/ReceiptUpload/SpendNear";
import { mockDelay } from "@lib/dev/mockDelay";
import { Stack } from "@modules/ui-kit/client/ui/index";

const noop = (): void => undefined;

// The first one reads; the second fails, to see «No se pudo leer la foto» (Reintentar fails again).
export const ReceiptUploadSample = (): JSX.Element => (
  <Stack>
    <ReceiptUpload photoOf="receipt" spend="ok" onRead={() => mockDelay(900)} />
    <ReceiptUpload
      photoOf="receipt"
      spend="near"
      onRead={() => mockDelay(900).then(() => Promise.reject(new Error("read")))}
    />
    <ReceiptUpload spend="over" onRead={() => mockDelay(900)} />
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
