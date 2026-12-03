import { LANGUAGES, type Language } from './languages';

/** The name a learner's download gets: the challenge id plus the language's own extension. */
export function downloadFileName(challengeId: string, language: Language): string {
  const file: string = LANGUAGES[language].file;
  return `${challengeId}${file.slice(file.lastIndexOf('.'))}`;
}

/** Hand text to the browser as a file, on the client. */
export function saveText(name: string, text: string): void {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/plain' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}
