# Reference: sharing a piece built in one app

**What this is:** how a feature built inside one GemsForge app becomes a package that any site can install, using the PDF writer (`@gemsforge/pdf`) as the worked example. Added 2026-12-31. The decision is [platform 0019](https://github.com/GemsForge/platform/blob/staging/decisions/0019-build-once-then-share.md).

## 1. The steps

```mermaid
flowchart TB
  A[Find what belongs to the site] --> B[Turn it into options with plain defaults]
  B --> C[Move the rest to a package in GemsForge/ui]
  C --> D{Same result as the old code?}
  D -- no --> C
  D -- yes --> E[Owner approves the release]
  E --> F[The first site switches to the package]
```

**Caption:** the first site switches only after the package gives the same result and is released.

## 2. What moves and what stays

| Part | Package | Site |
|---|---|---|
| **PDF writer** | Pages, boxes, sections, page numbers, character check, logo reader | The words, the colors, where the logo is stored |
| **Messages** | Conversation rules, server, screens | Database, email service, theme, sign-in |

**Test for "stays":** if another client would want it different, it is an option or it stays in the site.

## 3. Prove that nothing changed

| Check | How | Example |
|---|---|---|
| **Old against new** | Generate many inputs, run both versions, compare the bytes | 1,200 PDFs, 9,213 pages, all identical |
| **In the package** | A test holds the checksum of a sample | `a file keeps its exact bytes from one version to the next` |
| **In the site** | Write the checksum test on the old code first, then switch | A saved letter's PDF, with and without a logo |

**Why it matters for PDFs:** a site may save only the words and make the file again on request. A changed writer would then change documents people already signed.

## 4. Using the PDF writer

**Example:** a one-page PDF with a site's own accent color.

```js
import { pdfCanShow, renderPdf } from '@gemsforge/pdf';

const terms = 'These are sample terms.';
if (!pdfCanShow(terms)) throw new Error('These words have letters the PDF fonts lack.');

const file = renderPdf({
  title: 'Sample Agreement', business: 'Sample Studio', subtitle: 'January 5, 2026',
  footer: 'Sample only', colors: { accent: '#7a1f3d' },
  blocks: [{ kind: 'section', number: 1, heading: 'Terms', paragraphs: [terms] }],
});
```

**Every option:** see the [package README](https://github.com/GemsForge/ui/blob/staging/packages/pdf/README.md).

## 5. Gotchas

- **Fonts:** the writer uses the fonts every PDF reader has, which cover Western European letters. Check the words first; a missing letter prints as `?`.
- **Logo:** make a small JPEG on white in the browser at upload. A free Cloudflare Worker has too little time to unpack a full picture.
- **Colors:** only `#rrggbb` is taken. Anything else throws, because it would break the file.
- **Built files:** a new package's `dist/` must be added to `.gitignore` in GemsForge/ui, which lists each one.
- **Release first:** a site installs the released file into `vendor/gemsforge/`, so the package must be released before the site's PR can merge.
