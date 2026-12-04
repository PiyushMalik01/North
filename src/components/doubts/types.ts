export interface Person {
  id: string;
  name: string | null;
}

export interface DoubtItem {
  id: string;
  title: string;
  excerpt: string;
  resolvedAt: string | null;
  createdAt: string;
  asker: Person;
  answerCount: number;
}

export interface DoubtPage {
  items: DoubtItem[];
  nextCursor: string | null;
}

export interface AnswerRow {
  id: string;
  body: string;
  helpfulAt: string | null;
  createdAt: string;
  author: Person;
  authorRole: string | null;
}

export interface DoubtDetail {
  id: string;
  title: string;
  body: string;
  resolvedAt: string | null;
  createdAt: string;
  asker: Person;
  answers: AnswerRow[];
}
