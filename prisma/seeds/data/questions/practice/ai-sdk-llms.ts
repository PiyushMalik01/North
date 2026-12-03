import type { PracticeQuestionSet } from '../types';

export const practice: PracticeQuestionSet = {
  skill: 'ai-sdk-llms',
  choice: [
    {
      key: 'ai-sdk-llms:p01',
      kind: 'QUIZ',
      prompt:
        'A user presses Stop while an answer is streaming. What should your server ideally do?',
      options: [
        'Keep generating in the background and drop the text',
        'Restart the whole answer again from the first word',
        'Abort the model call so it stops and stops costing tokens',
        'Wait until the answer has ended before it frees anything',
      ],
      answer: 2,
      explanation:
        'Aborting the request ends generation early, so you stop paying for tokens nobody will read.',
    },
    {
      key: 'ai-sdk-llms:p02',
      kind: 'QUIZ',
      prompt:
        'The model answer stops in the middle of a sentence. Which setting is the most likely cause?',
      options: [
        'A limit on maximum output tokens that is set too low',
        'The temperature is set a little too high for the task',
        'The system prompt is too short for the model to follow',
        'The API key has expired and the request was cut',
      ],
      answer: 0,
      explanation:
        'When the output limit is reached the model stops, even in the middle of a sentence.',
    },
    {
      key: 'ai-sdk-llms:p03',
      kind: 'QUIZ',
      prompt:
        'A model gives a wrong answer about news from last week. What is the likely reason, and the fix?',
      options: [
        'It is broken, so you should retrain it on your own laptop first',
        'Its temperature is too low, so raise it until it knows more',
        'Its context window is full, so clear the chat and start over',
        'Its training data has a cutoff, so add search or retrieval',
      ],
      answer: 3,
      explanation:
        'A model only knows what was in its training data, so fresh facts must be supplied.',
    },
    {
      key: 'ai-sdk-llms:p04',
      kind: 'RAPID_FIRE',
      prompt: 'Which message role holds what the human typed?',
      options: ['`system`', '`user`', '`tool`', '`model`'],
      answer: 1,
      explanation: 'The user role carries the messages written by the person chatting.',
    },
    {
      key: 'ai-sdk-llms:p05',
      kind: 'RAPID_FIRE',
      prompt: 'What is an LLM hallucination?',
      options: [
        'A slow response caused by an overloaded server',
        'A refusal to answer a question about safety',
        'A made up answer stated as if it were fact',
        'A network error that cuts the response short',
      ],
      answer: 2,
      explanation: 'Hallucinations are confident outputs that are false or invented.',
    },
    {
      key: 'ai-sdk-llms:p06',
      kind: 'RAPID_FIRE',
      prompt: 'Which step cuts the cost of repeated identical questions?',
      options: [
        'Raise the temperature of the model',
        'Send the whole conversation history every time',
        'Make the system prompt a lot longer',
        'Cache the answers for repeated questions',
      ],
      answer: 3,
      explanation:
        'A cache returns a stored answer, so the model is not called, and not paid for, again.',
    },
  ],
};
