import type { ConceptCard } from '../wiki/types';

/** A preview of the next card in a part's set, in the brief's trading-card frame. Flipping it belongs to the deck (#50). */
export function NextCard({ card, partName, position, total }: { card: ConceptCard; partName: string; position: number; total: number }) {
  return (
    <article className={`next-card rarity-${card.rarity}`} aria-label={`Next card: ${partName}`}>
      <p className="next-card-band"><span>{partName}</span><span className="next-card-number">#{String(card.number).padStart(2, '0')}</span></p>
      <p className="next-card-question">{card.question}</p>
      <p className="next-card-foot"><span>{card.rarity}</span><span>{total === 1 ? '1 card' : `${position} of ${total} cards`}</span></p>
    </article>
  );
}
