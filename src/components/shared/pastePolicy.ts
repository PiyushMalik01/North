interface Refusable {
  preventDefault(): void;
  stopPropagation(): void;
  clipboardData?: DataTransfer | null;
  dataTransfer?: DataTransfer | null;
}

/**
 * Refuses a paste or drop and reports how many characters it carried.
 * This is a deterrent, not a guarantee: a determined user can still type the text in.
 */
export function refusePaste(e: Refusable, onAttempt?: (chars: number) => void): void {
  e.preventDefault();
  e.stopPropagation();
  const data = e.clipboardData ?? e.dataTransfer;
  onAttempt?.(data?.getData('text').length ?? 0);
}
