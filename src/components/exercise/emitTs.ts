import { loader } from '@monaco-editor/react';
import type { PreviewFile } from '@/lib/exercise/previewDoc';

let runs = 0;

const why = (e: unknown) => (e instanceof Error ? e.message : String(e));

/**
 * Compiles each .ts file to JavaScript with Monaco's own TypeScript worker, so the preview can run it.
 * Uses throwaway models, so the editor's models and undo history are not touched.
 * Never throws: a file that can not be compiled is left out and named in `errors`, and the rest still runs.
 */
export async function emitTypeScript(
  files: PreviewFile[],
): Promise<{ files: PreviewFile[]; errors: string[] }> {
  const isTs = (f: PreviewFile) => f.filename.endsWith('.ts');
  if (!files.some(isTs)) return { files, errors: [] };
  const errors: string[] = [];
  const fail = (f: PreviewFile, e: unknown) => errors.push(`Could not compile ${f.filename}: ${why(e)}`);
  const out: PreviewFile[] = [];
  try {
    const monaco = await loader.init();
    const getWorker = await monaco.languages.typescript.getTypeScriptWorker();
    for (const f of files) {
      if (!isTs(f)) {
        out.push(f);
        continue;
      }
      // A fresh path per call: two overlapping builds must not share a model.
      const uri = monaco.Uri.parse(`file:///preview/${++runs}/${f.filename}`);
      const model = monaco.editor.createModel(f.content, 'typescript', uri);
      try {
        const worker = await getWorker(uri);
        const emitted = await worker.getEmitOutput(uri.toString());
        const js = emitted.outputFiles.find((o: { name: string; text: string }) => o.name.endsWith('.js'));
        if (js) out.push({ filename: f.filename.replace(/\.ts$/, '.js'), content: js.text });
        else fail(f, 'the compiler produced no output');
      } catch (e) {
        fail(f, e);
      } finally {
        model.dispose();
      }
    }
  } catch (e) {
    // The compiler itself could not load: every .ts file is skipped, the rest still runs.
    for (const f of files.filter(isTs)) fail(f, e);
    return { files: files.filter((f) => !isTs(f)), errors };
  }
  return { files: out, errors };
}
