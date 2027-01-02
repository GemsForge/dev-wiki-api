import csharp from 'highlight.js/lib/languages/csharp';
import bash from 'highlight.js/lib/languages/bash';
import sql from 'highlight.js/lib/languages/sql';
import swift from 'highlight.js/lib/languages/swift';
import typescript from 'highlight.js/lib/languages/typescript';
import xml from 'highlight.js/lib/languages/xml';
import { createLowlight } from 'lowlight';

/** What a piece of code is. `design/tokens.css` has a `--code-*` color for each. */
export type CodeToken = 'comment' | 'keyword' | 'string' | 'number' | 'function' | 'type' | 'punctuation';

export interface CodePiece {
  text: string;
  token: CodeToken | null;
}

// A new language in the content needs a line here. TypeScript uses `xml` for the tags in TSX.
const library = createLowlight({ bash, csharp, sql, swift, typescript, xml });

/**
 * The library's names for pieces of code, and ours. A name that isn't here looks like what is around it.
 * Copied from `packages/editor/src/codeColours.ts` in GemsForge/ui, so code looks the same here as in Gem Life (#194).
 */
const tokens = new Map<string, CodeToken | null>(
  Object.entries({
    comment: 'comment quote',
    keyword: 'keyword literal meta name selector-tag selector-pseudo template-tag section language_',
    string: 'string regexp char link code',
    number: 'number symbol bullet',
    function: 'title function_',
    type: 'type class_ built_in attr attribute property selector-class selector-id selector-attr template-variable',
    punctuation: 'punctuation operator',
  }).flatMap(([token, names]) => names.split(' ').map((name) => [name, token as CodeToken] as const)),
);
// Code inside a string, and a function's own parameters, are plain again.
for (const name of ['subst', 'params']) tokens.set(name, null);

type Node = ReturnType<typeof library.highlight>['children'][number];

/** The code in pieces, in order. Together they are exactly the code. A language we don't have is one plain piece. */
export function colorCode(language: string, code: string): CodePiece[] {
  if (!library.registered(language)) return [{ text: code, token: null }];
  const pieces: CodePiece[] = [];
  const visit = (node: Node, around: CodeToken | null) => {
    if (node.type === 'text') pieces.push({ text: node.value, token: around });
    if (node.type !== 'element') return;
    const names = [node.properties.className ?? []].flat().map((name) => String(name).replace(/^hljs-/, ''));
    // The library's last name is the closest one, such as a title that is a class.
    const known = names.reverse().find((name) => tokens.has(name));
    const token = known === undefined ? around : tokens.get(known) ?? null;
    for (const child of node.children) visit(child, token);
  };
  for (const node of library.highlight(language, code).children) visit(node, null);
  return pieces;
}
