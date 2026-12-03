import type { SkillQuestionSet } from './types';

export const questions: SkillQuestionSet = {
  skill: 'ai-sdk-llms',
  choice: [
    {
      key: 'ai-sdk-llms:q01',
      kind: 'QUIZ',
      prompt:
        'Your chat route uses `generateText`, and users stare at a spinner for 15 seconds before any answer appears. What is the best change?',
      options: [
        'Switch to `streamText` so tokens appear as generated',
        'Set `maxRetries` higher so the call finishes sooner',
        'Raise the `temperature` so the model replies faster',
        'Turn on rate limiting so fewer users wait at once',
      ],
      answer: 0,
      explanation:
        'Streaming sends partial output as the model produces it, so the user sees text almost immediately even if the total time is the same.',
    },
    {
      key: 'ai-sdk-llms:q02',
      kind: 'QUIZ',
      prompt:
        'You need `{ name, price }` extracted from a supplier email so your code can use it. Which approach is the most reliable?',
      options: [
        'Ask for JSON in the prompt and call JSON.parse on the reply',
        'Write regular expressions for every email format you expect',
        'Request structured output validated against a Zod schema',
        'Fine-tune a model on your own emails first',
      ],
      answer: 2,
      explanation:
        'Structured output constrains the reply to your schema and validates it, which avoids parsing free text that may be malformed.',
    },
    {
      key: 'ai-sdk-llms:q03',
      kind: 'QUIZ',
      prompt:
        'The model decides to call your `getOrders` tool during a chat. Who actually runs the function?',
      options: [
        'The model provider runs it on its own hosted servers',
        'Your own server runs it, then passes back the result',
        'The browser runs it inside the useChat hook on the client',
        'The model runs it itself in a private sandbox it controls',
      ],
      answer: 1,
      explanation:
        'The model only requests a call with arguments, and your own code executes the tool and returns the result for the model to use.',
    },
    {
      key: 'ai-sdk-llms:q04',
      kind: 'QUIZ',
      prompt:
        'A chat app resends the full conversation on every turn, and the bill grows faster than the number of users. Why?',
      options: [
        'Providers bill a flat fee per request regardless of how large it is',
        'Only output tokens are billed, so long replies cost more',
        'Billing is by the character count of only the last message',
        'Input tokens are billed too, so history makes each turn costlier',
      ],
      answer: 3,
      explanation:
        'Each turn pays again for all earlier messages sent as input, so cost per turn rises as the conversation gets longer.',
    },
    {
      key: 'ai-sdk-llms:q05',
      kind: 'QUIZ',
      prompt:
        'Why would you call models through the AI SDK instead of a provider SDK directly when you might change providers later?',
      options: [
        'You swap the model object and keep the calling code',
        'Every provider will then return identical answers',
        'Prompts tuned for one provider then work unchanged on every other one',
        'The SDK makes every provider cheaper per token',
      ],
      answer: 0,
      explanation:
        'The SDK gives one interface across providers, so switching is mostly a one-line change, though output quality still differs.',
    },
    {
      key: 'ai-sdk-llms:q06',
      kind: 'QUIZ',
      prompt:
        'A tool lets the model query your database based on what the user types. Which design is safest?',
      options: [
        'Trust the model to write SQL and run it on the live database',
        'Tell the model in the system prompt never to run DROP or DELETE',
        'Use narrow Zod-typed tools with scoped, parameterized queries',
        'Use an admin database login but log and review every query',
      ],
      answer: 2,
      explanation:
        'Prompt rules can be bypassed, so safety comes from limiting what the tool can do and validating its arguments in code.',
    },
    {
      key: 'ai-sdk-llms:q07',
      kind: 'RAPID_FIRE',
      prompt: 'Which hook builds a streaming chat UI in the AI SDK?',
      options: ['useFetch', 'useStream', 'useQuery', 'useChat'],
      answer: 3,
      explanation: 'useChat manages messages, input and streaming state for a chat interface.',
    },
    {
      key: 'ai-sdk-llms:q08',
      kind: 'RAPID_FIRE',
      prompt: 'What is a token in an LLM?',
      options: [
        'Exactly one character of the input',
        'A chunk of text, often part of a word',
        'Exactly one whole word in the input text',
        'Exactly one sentence of the prompt',
      ],
      answer: 1,
      explanation:
        'Models read and bill in tokens, which are pieces of text that are often smaller than a word.',
    },
    {
      key: 'ai-sdk-llms:q09',
      kind: 'RAPID_FIRE',
      prompt: 'Lowering the temperature makes the output usually become what?',
      options: ['More predictable', 'More verbose', 'Cheaper per token', 'More imaginative'],
      answer: 0,
      explanation:
        'Lower temperature reduces randomness in sampling, so answers vary less between runs.',
    },
    {
      key: 'ai-sdk-llms:q10',
      kind: 'RAPID_FIRE',
      prompt: 'Where should a provider API key live?',
      options: [
        'In the client JavaScript bundle',
        'In the useChat hook options',
        'In server-side env variables',
        'In localStorage for quick access',
      ],
      answer: 2,
      explanation:
        'Keys must stay on the server, since anything sent to the browser can be read by users.',
    },
    {
      key: 'ai-sdk-llms:q11',
      kind: 'RAPID_FIRE',
      prompt: 'What is a model context window?',
      options: [
        'The top speed at which it streams its output',
        'The most tokens it handles in one request',
        'The size of the dataset it was trained on',
        'The number of requests allowed per minute',
      ],
      answer: 1,
      explanation:
        'The context window caps how many tokens of input and output fit in a single request.',
    },
    {
      key: 'ai-sdk-llms:q12',
      kind: 'RAPID_FIRE',
      prompt: 'Which part of a request sets the assistant overall behavior and rules?',
      options: ['User message', 'Tool result', 'Assistant message', 'System prompt'],
      answer: 3,
      explanation: 'The system prompt carries the standing instructions that frame every reply.',
    },
  ],
  reasoning: [
    {
      key: 'ai-sdk-llms:r01',
      prompt:
        'Your product team wants a feature that turns a pasted support email into a ticket with a category, priority and summary that feeds a database. Explain how you would build it with the AI SDK, how you would handle a bad model response, and why.',
      rubric: [
        'Chooses schema-validated structured output with a Zod schema, instead of parsing free text.',
        'Defines constrained fields, for example enums for category and priority.',
        'Handles failure: validation errors, retries or a safe fallback, and never writes unvalidated output to the database.',
        'Treats the pasted email as untrusted input that could contain instructions.',
        'Mentions cost or latency, such as a smaller model for a simple task.',
      ],
    },
    {
      key: 'ai-sdk-llms:r02',
      prompt:
        'You added a chat assistant with a tool that reads a customer orders. After a week the bill is three times what you expected and one user saw another user data. Explain the likely causes and what you would change.',
      rubric: [
        'Explains that history is resent every turn and tool output adds tokens, so input cost compounds over a long conversation.',
        'Proposes cost controls such as trimming or summarizing history, token limits and per-user rate limits.',
        'Identifies that the tool must scope queries to the signed-in user on the server, not trust an id supplied by the model.',
        'Says tool arguments should be validated with a schema.',
        'Mentions logging usage per message or per user to notice problems early.',
      ],
    },
  ],
};
