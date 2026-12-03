/** Stands in for a card kind this build cannot play yet. The player offers the skip. */
export function UnavailableCard() {
  return (
    <p className="text-[15px] font-semibold text-[var(--ink)]">
      This card is not available yet.
    </p>
  );
}
