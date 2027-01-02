import { useEffect, useState } from 'react';

type Highlighter = typeof import('./highlighter');

let loaded: Highlighter | undefined;

/**
 * A block of code, colored by language with the theme's `--code-*` tokens (#194). Use it for every code block.
 * The highlighter is downloaded the first time a page shows code. Until then, or if it fails, the code is plain.
 */
export function CodeBlock({ code, language, label, className }: { code: string; language: string; label: string; className?: string }) {
  const [highlighter, setHighlighter] = useState(loaded);

  useEffect(() => {
    if (highlighter) return;
    let mounted = true;
    import('./highlighter').then((module) => {
      loaded = module;
      if (mounted) setHighlighter(module);
    }, () => { /* Plain code is still readable. */ });
    return () => { mounted = false; };
  }, [highlighter]);

  return <pre className={className ? `code-sample ${className}` : 'code-sample'} tabIndex={0} role="region" aria-label={label}><code>
    {highlighter ? highlighter.colorCode(language, code).map(({ text, token }, index) => token ? <span className={`code-${token}`} key={index}>{text}</span> : text) : code}
  </code></pre>;
}

/** The language of a guide's code, from the stack the guide is for. */
export const guideLanguage = (stackKey: string) => ({ 'csharp-dotnet': 'csharp', swift: 'swift', shell: 'bash' })[stackKey] ?? 'plain';
