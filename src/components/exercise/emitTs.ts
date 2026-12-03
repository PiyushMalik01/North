import { loader } from '@monaco-editor/react';
import type { PreviewFile } from '@/lib/exercise/previewDoc';

let runs = 0;

/**
 * Compiles each .ts file to JavaScript with Monaco's own TypeScript worker, so the preview can run it.
 * Uses throwaway models, so the editor's models and undo history are not touched.
 * A file that fails to compile is returned as written; the preview then reports the error.
 */
export async function emitTypeScript(files: PreviewFile[]): Promise<PreviewFile[]> {
  if (!files.some((f) => f.filename.endsWith('.ts'))) return files;
  const monaco = await loader.init();
  const getWorker = await monaco.languages.typescript.getTypeScriptWorker();
  return Promise.all(
    files.map(async (f) => {
      if (!f.filename.endsWith('.ts')) return f;
      // A fresh path per call: two overlapping builds must not share a model.
      const uri = monaco.Uri.parse(`file:///preview/${++runs}/${f.filename}`);
      const model = monaco.editor.createModel(f.content, 'typescript', uri);
      try {
        const worker = await getWorker(uri);
        const out = await worker.getEmitOutput(uri.toString());
        const js = out.outputFiles.find((o: { name: string; text: string }) => o.name.endsWith('.js'));
        return js ? { filename: f.filename.replace(/\.ts$/, '.js'), content: js.text } : f;
      } catch {
        return f;
      } finally {
        model.dispose();
      }
    }),
  );
}
