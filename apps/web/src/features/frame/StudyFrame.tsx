import type { ReactNode } from 'react';

interface StudyFrameProps {
  /** Accessible name of the page's main landmark. */
  label: string;
  /** Accessible name of the side rail. */
  railLabel?: string;
  /** Side rail content. Leave it out while a page is loading or has failed. */
  rail?: ReactNode;
  className?: string;
  children: ReactNode;
}

/**
 * The approved layout's page frame (design/DESIGN-BRIEF.md, section 6): one main object with a slim
 * side rail beside it on desktop and below it on a phone. Map, Decks and Check all use it.
 */
export function StudyFrame({ label, railLabel, rail, className, children }: StudyFrameProps) {
  return (
    <main className={className ? `page-content ${className}` : 'page-content'} aria-label={label}>
      <div className={rail ? 'study-frame' : 'study-frame study-frame-single'}>
        <div className="study-main">{children}</div>
        {rail && <aside className="study-rail" aria-label={railLabel}>{rail}</aside>}
      </div>
    </main>
  );
}
