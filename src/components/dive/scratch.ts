import type { Language } from '@/lib/grader/languages';

/** The scratchpad's starting program per language: read a line, print something. */
export const SCRATCH: Record<Language, string> = {
  javascript: `// Your input box is standard input.
const input = require('fs').readFileSync(0, 'utf8').trim();
console.log(\`Hello, \${input || 'world'}!\`);
`,
  python: `# Your input box is standard input.
import sys

name = sys.stdin.read().strip()
print(f"Hello, {name or 'world'}!")
`,
  java: `import java.io.*;

public class Main {
    public static void main(String[] args) throws IOException {
        // Your input box is standard input.
        String name = new BufferedReader(new InputStreamReader(System.in)).readLine();
        System.out.println("Hello, " + (name == null || name.isBlank() ? "world" : name.trim()) + "!");
    }
}
`,
  c: `#include <stdio.h>
#include <string.h>

int main(void) {
    /* Your input box is standard input. */
    char name[256] = "";
    if (!fgets(name, sizeof name, stdin)) name[0] = '\\0';
    name[strcspn(name, "\\n")] = '\\0';
    printf("Hello, %s!\\n", name[0] ? name : "world");
    return 0;
}
`,
  cpp: `#include <iostream>
#include <string>

int main() {
    // Your input box is standard input.
    std::string name;
    std::getline(std::cin, name);
    std::cout << "Hello, " << (name.empty() ? "world" : name) << "!\\n";
    return 0;
}
`,
};

export const SCRATCH_ID = 'scratch';

/** Drafts live in this browser, one per exercise and language. */
export const draftKey = (exercise: string, language: Language) =>
  `north:dive:${exercise}:${language}`;
