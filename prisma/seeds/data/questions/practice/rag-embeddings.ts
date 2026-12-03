import type { PracticeQuestionSet } from '../types';

export const practice: PracticeQuestionSet = {
  skill: 'rag-embeddings',
  choice: [
    {
      key: 'rag-embeddings:p01',
      kind: 'QUIZ',
      prompt:
        'A user asks "how do I cancel?" but the docs say "terminate your subscription". Why can embeddings still find the page?',
      options: [
        'Embeddings spell check and rewrite the question before searching',
        'Embeddings only match the exact words found in the page text',
        'Embeddings translate every word of the page into English first',
        'Embeddings capture meaning, so similar ideas end up close together',
      ],
      answer: 3,
      explanation:
        'Embedding models place texts with a similar meaning near each other in vector space.',
    },
    {
      key: 'rag-embeddings:p02',
      kind: 'QUIZ',
      prompt:
        'The right answer is in the 7th retrieved chunk, but you only send the top 3 to the model. What helps most without changing the model?',
      options: [
        'Send only the top 1 chunk to the model to be sure',
        'Retrieve the top 20, rerank them, and keep the best 3',
        'Increase the temperature of the model a lot',
        'Use much longer chunks and still keep only the top 3',
      ],
      answer: 1,
      explanation: 'A wider first search plus reranking moves the best chunk into the final few.',
    },
    {
      key: 'rag-embeddings:p03',
      kind: 'QUIZ',
      prompt: 'Your documents are updated every day. What should you do with the vector index?',
      options: [
        'Re-embed only the changed documents and update their rows',
        'Rebuild the whole index from nothing by hand each morning',
        'Never update it, and trust the model memory',
        'Delete all vectors and re-ask users to search again',
      ],
      answer: 0,
      explanation: 'Updating only what changed keeps the index fresh at a low cost.',
    },
    {
      key: 'rag-embeddings:p04',
      kind: 'RAPID_FIRE',
      prompt: 'What is a vector index used for?',
      options: [
        'Storing salted user passwords safely',
        'Compressing images before upload',
        'Finding the nearest vectors quickly',
        'Running SQL joins across tables',
      ],
      answer: 2,
      explanation: 'A vector index speeds up nearest neighbour search over embeddings.',
    },
    {
      key: 'rag-embeddings:p05',
      kind: 'RAPID_FIRE',
      prompt: 'In RAG, what is the retrieved context?',
      options: [
        'The browser history of the current user',
        'The trained weights of the language model',
        'The temperature setting of the request',
        'The chunks that are put into the prompt',
      ],
      answer: 3,
      explanation: 'Retrieved chunks are added to the prompt so the model can answer from them.',
    },
    {
      key: 'rag-embeddings:p06',
      kind: 'RAPID_FIRE',
      prompt: 'What is a chunk in a RAG pipeline?',
      options: [
        'A small piece of a document, embedded alone',
        'The vector that stands for one word',
        'A kind of index inside the database',
        'The question that the user typed in',
      ],
      answer: 0,
      explanation: 'Documents are split into chunks, and each chunk gets its own embedding.',
    },
  ],
};
