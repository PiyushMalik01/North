/** True while the learner is typing: no shortcut may act then. */
export function isTyping(e: KeyboardEvent): boolean {
  const t = e.target as HTMLElement | null;
  return !!t?.closest('input,textarea,select,[contenteditable]:not([contenteditable=false])');
}
