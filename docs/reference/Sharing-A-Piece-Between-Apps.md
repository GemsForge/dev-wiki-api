# Reference: sharing a piece built in one app

**What this is:** how a feature built inside one GemsForge app becomes a package that any site can install, using the PDF writer (`@gemsforge/pdf`) and the block editor (`@gemsforge/editor`) as worked examples. Added 2026-12-31, editor added 2027-01-01. It follows [platform decision 0019](https://github.com/GemsForge/platform/blob/staging/decisions/0019-build-once-then-share.md).

## 1. The steps

**From an app feature to a shared package**

```mermaid
%%{init: {"theme":"base","themeVariables":{"fontFamily":"Comfortaa, Verdana, sans-serif","fontSize":"15px","background":"#ffffff","textColor":"#1f2a22","primaryColor":"#f4f4f2","primaryTextColor":"#1f2a22","primaryBorderColor":"#365e3c","secondaryColor":"#ffffff","secondaryTextColor":"#1f2a22","secondaryBorderColor":"#5f6b66","tertiaryColor":"#ffffff","tertiaryTextColor":"#1f2a22","tertiaryBorderColor":"#5f6b66","lineColor":"#365e3c","clusterBkg":"#ffffff","clusterBorder":"#5f6b66","titleColor":"#1f2a22","edgeLabelBackground":"#ffffff","nodeTextColor":"#1f2a22","cScale0":"#365e3c","cScaleLabel0":"#ffffff","cScale1":"#e3ede4","cScaleLabel1":"#1f2a22","cScale2":"#f4f4f2","cScaleLabel2":"#1f2a22","cScale3":"#e3ede4","cScaleLabel3":"#1f2a22","cScale4":"#f4f4f2","cScaleLabel4":"#1f2a22","cScale5":"#e3ede4","cScaleLabel5":"#1f2a22","cScale6":"#f4f4f2","cScaleLabel6":"#1f2a22","cScale7":"#e3ede4","cScaleLabel7":"#1f2a22","cScale8":"#f4f4f2","cScaleLabel8":"#1f2a22","cScale9":"#e3ede4","cScaleLabel9":"#1f2a22","cScale10":"#f4f4f2","cScaleLabel10":"#1f2a22","cScale11":"#e3ede4","cScaleLabel11":"#1f2a22","cScalePeer0":"#365e3c","cScalePeer1":"#365e3c","cScalePeer2":"#365e3c","cScalePeer3":"#365e3c","cScalePeer4":"#365e3c","cScalePeer5":"#365e3c","cScalePeer6":"#365e3c","cScalePeer7":"#365e3c","cScalePeer8":"#365e3c","cScalePeer9":"#365e3c","cScalePeer10":"#365e3c","cScalePeer11":"#365e3c","cScaleInv0":"#365e3c","cScaleInv1":"#365e3c","cScaleInv2":"#365e3c","cScaleInv3":"#365e3c","cScaleInv4":"#365e3c","cScaleInv5":"#365e3c","cScaleInv6":"#365e3c","cScaleInv7":"#365e3c","cScaleInv8":"#365e3c","cScaleInv9":"#365e3c","cScaleInv10":"#365e3c","cScaleInv11":"#365e3c"},"flowchart":{"curve":"linear","padding":14,"nodeSpacing":36,"rankSpacing":44,"htmlLabels":true,"wrappingWidth":300,"useMaxWidth":false},"themeCSS":".cluster-label, .cluster-label span, .titleText, .section text, b, strong { font-family: Georgia, 'Times New Roman', serif; } .cluster-label span { font-weight: 700; } .edgeLabel { color: #5f6b66; } .eventWrapper { filter: none; }","timeline":{"useMaxWidth":false,"padding":8}}}%%
flowchart TB
  A["<b>Find site details</b><br/>In the original app"]:::key --> B["<b>Define options</b><br/>Keep plain defaults"]
  B --> C["<b>Share the writer</b><br/>GemsForge/ui package"]
  C --> D{"Results identical?"}
  D -- no --> C
  D -- yes --> E["<b>Approve release</b><br/>Owner decision"]
  E --> F["<b>Switch the site</b><br/>Install released package"]:::done
  %% GemsForge highlight classes. Paste below the diagram body; use at most one done and one todo per diagram section.
  %% key  = the lead box (the one thing the reader starts from)
  %% done = decided or done (green #e3ede4)          todo = to do, waiting or open (yellow #fdf3c4, dashed so it never relies on colour)
  %% muted = context the reader can skip (grey text)
  classDef key fill:#365e3c,stroke:#365e3c,color:#ffffff,font-weight:bold
  classDef done fill:#e3ede4,stroke:#365e3c,color:#1f2a22
  classDef todo fill:#fdf3c4,stroke:#5f6b66,color:#1f2a22,stroke-dasharray:5 3
  classDef muted fill:#ffffff,stroke:#5f6b66,color:#5f6b66
```

**Caption:** the first site switches only after the package gives the same result and is released.

## 2. What moves and what stays

| Part | Package | Site |
|---|---|---|
| **PDF writer** | Pages, boxes, sections, page numbers, character check, logo reader | The words, the colors, where the logo is stored |
| **Block editor** | Blocks, layouts, menus, undo, when to save or retry | Where pages and files are stored, sign-in, theme, mentions, its own blocks |
| **Messages** | Conversation rules, server, screens | Database, email service, theme, sign-in |

**Test for "stays":** if another client would want it different, it is an option or it stays in the site.

## 3. Prove that nothing changed

| Check | How | Example |
|---|---|---|
| **Old against new** | Generate many inputs, run both versions, compare the bytes | The PDF writer comparison covered 1,200 documents and 9,213 pages, all identical |
| **In the package** | A test holds the checksum of a sample | `a file keeps its exact bytes from one version to the next` |
| **In the site** | Write the checksum test on the old code first, then switch | A saved letter's PDF, with and without a logo |

**For a piece with a screen:** move its own tests with it and run them unchanged, compare the source files, then open it in a browser and install the packed file in an empty app.

**Example:** the block editor's 288 tests moved with it and pass in the package. Only the endings of its internal imports changed.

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

## 5. Using the block editor

**What it is:** a React 19 page editor for documents, grid pages and canvases. An **adapter** is the object an app writes to load, save and store files.

**Example:** a page kept in memory, for trying it out.

```tsx
import { BlockEditor, createMemoryAdapter } from '@gemsforge/editor';
import '@gemsforge/editor/editor.css';

// Create it once for each page: a new adapter loads the page again.
const adapter = createMemoryAdapter([
  { id: '1', parentID: null, kind: 'Text', content: { text: 'Sow the beans' }, props: {} },
]);

export const Page = () => <BlockEditor adapter={adapter} label="Page content" />;
```

**For a real site:** write an adapter with `load`, `apply`, `upload` and `readFile`, and check every saved step on the server. The theme is a set of `--block-editor-…` CSS properties; without them the editor uses plain system colors.

**Every option:** see the [package README](https://github.com/GemsForge/ui/blob/staging/packages/editor/README.md).

## 6. Gotchas

- **Fonts:** the writer uses the fonts every PDF reader has, which cover Western European letters. Check the words first; a missing letter prints as `?`.
- **Logo:** make a small JPEG on white in the browser at upload. A free Cloudflare Worker has too little time to unpack a full picture.
- **Colors:** only `#rrggbb` is taken. Anything else throws, because it would break the file.
- **Internal imports:** end them in `.js` (`./model.js`). Without that, a bundler loads the built package but plain Node, and some test runners, can't.
- **Two copies until the switch:** the first app keeps its own copy until it installs the package, so fix a bug in both.
- **Built files:** a new package's `dist/` must be added to `.gitignore` in GemsForge/ui, which lists each one.
- **Release first:** a site installs the released file into `vendor/gemsforge/`, so the package must be released before the site's PR can merge.
