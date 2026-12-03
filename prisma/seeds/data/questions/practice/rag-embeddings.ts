import type { PracticeQuestionSet } from '../types';

export const practice: PracticeQuestionSet = {
  skill: 'rag-embeddings',
  choice: [
    {
      key: 'rag-embeddings:p01',
      kind: 'QUIZ',
      prompt:
        'A pgvector table holds 5 million embeddings and nearest neighbour queries are slow. What helps most?',
      options: [
        'Add an ordinary B-tree index on the embedding column',
        'Delete every second number in each stored vector',
        'Sort the whole table by id before each query runs',
        'Add an approximate nearest neighbour index such as HNSW',
      ],
      answer: 3,
      explanation:
        'An HNSW or IVFFlat index lets pgvector find close vectors without comparing every row.',
    },
    {
      key: 'rag-embeddings:p02',
      kind: 'QUIZ',
      prompt:
        'Users of product A should only get answers from product A docs. What helps retrieval do that?',
      options: [
        'Add the product name to the question and hope the vectors match',
        'Store a product id with each chunk and filter by it in the query',
        'Train a separate embedding model for every product',
        'Ask the user to type the product name every time',
      ],
      answer: 1,
      explanation:
        'A metadata filter limits the search to the right rows, so other products cannot appear.',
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
      prompt: 'In vector search, what does top-k with k = 5 mean?',
      options: [
        'Use 5 different embedding models',
        'Search only 5 documents in total',
        'Return the 5 closest matches',
        'Keep every vector under 5 digits',
      ],
      answer: 2,
      explanation: 'Top-k returns the k nearest results to the query vector.',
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
