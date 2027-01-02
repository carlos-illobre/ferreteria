// RF-VE-19 ADR-0066: the browser's own dictation (Web Speech API), as much of it as the app uses; TypeScript does not bring it.
export interface RecognitionResult {
  readonly length: number;
  // The ways it may have been said, the likeliest first.
  readonly [way: number]: { readonly transcript: string };
}

export interface Recognition {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onstart: (() => void) | null;
  onresult: ((event: { readonly results: ArrayLike<RecognitionResult> }) => void) | null;
  onerror: ((event: { readonly error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  // What was said up to now is still understood; abort drops it.
  stop: () => void;
  abort: () => void;
}

export const newRecognition = (): Recognition =>
  new (globalThis as unknown as { webkitSpeechRecognition: new () => Recognition }).webkitSpeechRecognition();
