type Answers = (number | null)[];

/** The choices a quiz starts from: the server's saved ones when they fit this section, else blanks. Stored ones in the tab win over both. */
export function seedAnswers(saved: unknown, n: number): Answers {
  return Array.isArray(saved) && saved.length === n && saved.every((x) => x === null || Number.isInteger(x))
    ? (saved as Answers)
    : Array<null>(n).fill(null);
}
