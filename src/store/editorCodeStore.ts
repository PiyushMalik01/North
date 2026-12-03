import { create } from 'zustand';

/** The code in the editor on screen right now, for Nor to read when the learner allows it. */
export interface EditorCode {
  language: string;
  source: string;
}

interface EditorCodeState {
  /** Which editor published it, so one editor unmounting cannot clear another's code. */
  owner: string | null;
  code: EditorCode | null;
  publish: (owner: string, code: EditorCode) => void;
  clear: (owner: string) => void;
}

// Held in memory only: it must never outlive the editor that wrote it.
export const useEditorCodeStore = create<EditorCodeState>()((set) => ({
  owner: null,
  code: null,
  publish: (owner, code) => set({ owner, code }),
  clear: (owner) => set((s) => (s.owner === owner ? { owner: null, code: null } : s)),
}));
