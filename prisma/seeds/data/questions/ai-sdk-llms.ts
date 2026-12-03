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
        'Switch to `streamText` so tokens show up as they are generated',
        'Lower the token price by switching to a shorter prompt',
        'Raise the temperature so the model replies faster',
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
        'Request structured output against a Zod schema and use the validated result',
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
        'The model provider runs it on their servers',
        'Your server runs it and passes the result back to the model',
        'The browser runs it inside the useChat hook',
        'The model runs it in a private sandbox',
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
        'Providers bill per request regardless of size',
        'Only output tokens are billed, so long replies cost more',
        'Billing is by character count of the last message',
        'Input and output tokens are both billed, and history makes every input larger',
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
        'You swap the model object and the calling code stays the same',
        'Every provider will then return identical answers',
        'You no longer need any API keys',
        'The SDK makes all providers cheaper',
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
        'Trust the model and run whatever SQL it writes',
        'Tell the model in the system prompt never to run DROP',
        'Expose narrow typed tools with Zod arguments and run scoped, parameterized queries',
        'Use an admin database login but log every query',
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
        'Exactly one character',
        'A chunk of text, often part of a word',
        'Exactly one word',
        'Exactly one sentence',
      ],
      answer: 1,
      explanation:
        'Models read and bill in tokens, which are pieces of text that are often smaller than a word.',
    },
    {
      key: 'ai-sdk-llms:q09',
      kind: 'RAPID_FIRE',
      prompt: 'Lowering the temperature makes the output usually become what?',
      options: ['More predictable', 'Longer', 'Cheaper', 'Multilingual'],
      answer: 0,
      explanation:
        'Lower temperature reduces randomness in sampling, so answers vary less between runs.',
    },
    {
      key: 'ai-sdk-llms:q10',
      kind: 'RAPID_FIRE',
      prompt: 'Where should a provider API key live?',
      options: [
        'In the client bundle',
        'In the useChat options',
        'In server environment variables',
        'In localStorage',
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
        'The maximum output speed',
        'The most tokens it can handle in one request',
        'The size of its training data',
        'The rate limit per minute',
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
