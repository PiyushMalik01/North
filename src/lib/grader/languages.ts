/**
 * The one list of languages a coding challenge can be solved in.
 * Adding a language is a row here plus a starter in the challenges that offer it.
 * Safe to import from the client: no secrets, no imports.
 */
export interface LanguageConfig {
  label: string;
  /** Piston's name for the language at execute time. */
  runtime: string;
  version: string;
  /** The Piston package to install (gcc provides both C and C++). */
  pkg: string;
  pkgVersion: string;
  /** Source file name sent to the runner. Java needs `Main.java`. */
  file: string;
  /** Monaco language id. */
  monaco: string;
}

export const LANGUAGES = {
  javascript: {
    label: 'JavaScript',
    runtime: 'javascript',
    version: '20.11.1',
    pkg: 'node',
    pkgVersion: '20.11.1',
    file: 'main.js',
    monaco: 'javascript',
  },
  python: {
    label: 'Python',
    runtime: 'python',
    version: '3.12.0',
    pkg: 'python',
    pkgVersion: '3.12.0',
    file: 'main.py',
    monaco: 'python',
  },
  java: {
    label: 'Java',
    runtime: 'java',
    version: '15.0.2',
    pkg: 'java',
    pkgVersion: '15.0.2',
    file: 'Main.java',
    monaco: 'java',
  },
  c: {
    label: 'C',
    runtime: 'c',
    version: '10.2.0',
    pkg: 'gcc',
    pkgVersion: '10.2.0',
    file: 'main.c',
    monaco: 'c',
  },
  cpp: {
    label: 'C++',
    runtime: 'c++',
    version: '10.2.0',
    pkg: 'gcc',
    pkgVersion: '10.2.0',
    file: 'main.cpp',
    monaco: 'cpp',
  },
} as const satisfies Record<string, LanguageConfig>;

export type Language = keyof typeof LANGUAGES;

export const LANGUAGE_IDS = Object.keys(LANGUAGES) as [Language, ...Language[]];
