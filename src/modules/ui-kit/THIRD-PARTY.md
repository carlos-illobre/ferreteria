# Third-party material of the UI kit

What the kit copies from others, with its notices. A project that copies the kit keeps this file and serves these
notices with its app (Ferrebress: `src/frontend/public/LICENSES.txt`, with the same texts;
`tools/vite/licenseNotices.test.ts` compares them). The packages it imports (`preact`, `@preact/signals`; `valibot` through
`es-ar`, all MIT) are not in this folder: whoever installs and bundles them adds their notices.

## Lucide icons 0.460 (ISC)

Copied SVG paths: `client/ui/Icon/iconPaths.ts`, `morePaths.ts` and `auditPaths.ts`; the calendar of
`client/ui/Calendar/DateField.tsx` and the check of `client/ui/PalettePicker/PalettePicker.tsx`.

```text
ISC License

Copyright (c) for portions of Lucide are held by Cole Bemis 2013-2022 as part of Feather (MIT). All other copyright (c) for Lucide are held by Lucide Contributors 2022.

Permission to use, copy, modify, and/or distribute this software for any purpose with or without fee is hereby granted, provided that the above copyright notice and this permission notice appear in all copies.

THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES WITH REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR ANY SPECIAL, DIRECT, INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES WHATSOEVER RESULTING FROM LOSS OF USE, DATA OR PROFITS, WHETHER IN AN ACTION OF CONTRACT, NEGLIGENCE OR OTHER TORTIOUS ACTION, ARISING OUT OF OR IN CONNECTION WITH THE USE OR PERFORMANCE OF THIS SOFTWARE.
```

## Fonts Kanit and Manrope (SIL Open Font License 1.1)

`client/theme/fonts/*.woff2`. The whole license is next to them, in
[`OFL.txt`](client/theme/fonts/OFL.txt): it goes with every copy, and the fonts are not sold on their own.

```text
Kanit: Copyright 2020 The Kanit Project Authors (https://github.com/cadsondemak/kanit)
Manrope: Copyright 2018 The Manrope Project Authors (https://github.com/sharanda/manrope)
```
