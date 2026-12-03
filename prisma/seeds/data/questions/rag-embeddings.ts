import type { SkillQuestionSet } from './types';

export const questions: SkillQuestionSet = {
  skill: 'rag-embeddings',
  choice: [
    {
      key: 'rag-embeddings:q01',
      kind: 'QUIZ',
      prompt:
        'Your RAG answers are vague because each retrieved chunk is 5000 tokens and covers many topics. What is the best change?',
      options: [
        'Use even larger chunks so more context comes back',
        'Use smaller focused chunks with a little overlap',
        'Raise top-k to 50 so more chunks are returned',
        'Lowercase every document before indexing',
      ],
      answer: 1,
      explanation:
        'Focused chunks give a cleaner embedding for one idea, and overlap keeps ideas from being cut at the boundary.',
    },
    {
      key: 'rag-embeddings:q02',
      kind: 'QUIZ',
      prompt:
        'What does this pgvector query return?\n`SELECT id FROM docs ORDER BY embedding <=> $1 LIMIT 5;`',
      options: [
        'The 5 rows nearest to the query vector by cosine distance',
        'Five rows picked at random from the whole table',
        'The 5 rows sharing the most exact keywords with the query',
        'The 5 rows whose stored vectors have the largest length',
      ],
      answer: 0,
      explanation:
        'The <=> operator is cosine distance, so ordering by it and taking 5 gives the nearest neighbours.',
    },
    {
      key: 'rag-embeddings:q03',
      kind: 'QUIZ',
      prompt:
        'You indexed documents with one embedding model but embed user questions with a different model. What happens?',
      options: [
        'Search improves because two models cover more kinds of meaning',
        'Search gets slightly slower but stays just as accurate',
        'Search fails only on questions that are very long',
        'Scores become meaningless, or the vector sizes do not match',
      ],
      answer: 3,
      explanation:
        'Each model has its own vector space, so documents and queries must be embedded with the same model to be comparable.',
    },
    {
      key: 'rag-embeddings:q04',
      kind: 'QUIZ',
      prompt:
        'Users search for an exact code like `ERR_4021`, but vector search returns pages about errors in general. What is the best fix?',
      options: [
        'Raise the number of embedding dimensions',
        'Lower the chat model temperature to zero',
        'Add hybrid vector and keyword search',
        'Switch to a much larger chat model',
      ],
      answer: 2,
      explanation:
        'Embeddings capture meaning but can miss exact tokens, so keyword search covers identifiers and codes.',
    },
    {
      key: 'rag-embeddings:q05',
      kind: 'QUIZ',
      prompt:
        'Retrieval finds nothing relevant for a question, yet the model still answers confidently. What should you change?',
      options: [
        'Raise the temperature so it gives more creative answers',
        'Ask for longer answers so it explains its reasoning more',
        'Do nothing, since the model already knows the topic well',
        'Tell it to answer only from the context and admit gaps',
      ],
      answer: 3,
      explanation:
        'Grounding means the model should rely on retrieved text and admit when the context does not contain the answer.',
    },
    {
      key: 'rag-embeddings:q06',
      kind: 'QUIZ',
      prompt: 'What does a reranker do in a RAG pipeline?',
      options: [
        'It replaces the embedding model entirely',
        'It re-scores the top chunks with a finer model',
        'It compresses vectors to save storage',
        'It rewrites the question into several questions',
      ],
      answer: 1,
      explanation:
        'Vector search is fast but coarse, so a reranker reorders a small candidate set for better precision.',
    },
    {
      key: 'rag-embeddings:q07',
      kind: 'RAPID_FIRE',
      prompt: 'What is an embedding?',
      options: [
        'A numeric vector that captures meaning',
        'A compressed copy of the original file',
        'An entry in a keyword inverted index',
        'An encrypted version of the source text',
      ],
      answer: 0,
      explanation:
        'An embedding maps text to a vector so that similar meanings sit close together.',
    },
    {
      key: 'rag-embeddings:q08',
      kind: 'RAPID_FIRE',
      prompt: 'What does RAG stand for?',
      options: [
        'Randomized Answer Generation',
        'Ranked Attention Graph Search',
        'Retrieval-Augmented Generation',
        'Recursive Agent Grounding Loop',
      ],
      answer: 2,
      explanation:
        'RAG retrieves relevant text first and then has the model generate an answer from it.',
    },
    {
      key: 'rag-embeddings:q09',
      kind: 'RAPID_FIRE',
      prompt: 'A higher cosine similarity between two vectors means what?',
      options: [
        'They are less related to each other',
        'They point in a closer direction',
        'The second text is longer in tokens',
        'The document is newer than the query',
      ],
      answer: 1,
      explanation:
        'Cosine similarity measures the angle between vectors, so higher means closer in meaning.',
    },
    {
      key: 'rag-embeddings:q10',
      kind: 'RAPID_FIRE',
      prompt: 'Why add overlap between chunks?',
      options: [
        'To avoid cutting an idea in half',
        'To shrink the overall size of the index',
        'To speed up calls to the embedding API',
        'To raise the dimensions of each vector',
      ],
      answer: 0,
      explanation:
        'Overlap repeats a little text so an idea split across two chunks is still found whole.',
    },
    {
      key: 'rag-embeddings:q11',
      kind: 'RAPID_FIRE',
      prompt: 'What should a RAG answer include so users can trust it?',
      options: [
        'The sampling temperature used',
        'The token count of the prompt',
        'The raw embedding vector values',
        'Citations to the source chunks',
      ],
      answer: 3,
      explanation: 'Citations let users check the claim against the original source text.',
    },
    {
      key: 'rag-embeddings:q12',
      kind: 'RAPID_FIRE',
      prompt: 'Which pgvector column type stores an embedding?',
      options: ['`jsonb[1536]`', '`numeric(1536)`', '`vector(1536)`', '`bytea(1536)`'],
      answer: 2,
      explanation:
        'pgvector adds a vector(n) type, where n must match the embedding model dimensions.',
    },
  ],
  reasoning: [
    {
      key: 'rag-embeddings:r01',
      prompt:
        'You built a doc chat with pgvector. Users say answers are often close but miss the key detail, even though the right page exists in your index. Describe how you would debug the retrieval step and what changes you might try, in order.',
      rubric: [
        'Starts by inspecting what was retrieved for failing questions, including the chunks and scores, before changing anything.',
        'Considers chunk size and overlap as a likely cause when the right detail is split or diluted.',
        'Suggests hybrid keyword and vector search or a reranker for exact terms and precision.',
        'Checks that documents and queries use the same embedding model.',
        'Proposes a small set of test questions to measure whether each change helps.',
      ],
    },
    {
      key: 'rag-embeddings:r02',
      prompt:
        'Your RAG chatbot sometimes states facts that are not in your documents. Explain why this happens even with retrieval, and how you would change the prompt and the pipeline to reduce it and make answers checkable.',
      rubric: [
        'Explains that the model can fill gaps from its own training when retrieved context is weak or missing.',
        'Instructs the model to answer only from provided context and say when it does not know.',
        'Uses a relevance threshold or checks the retrieval result before calling the model.',
        'Returns citations or source snippets so a user can verify each claim.',
        'Mentions improving retrieval quality itself, since bad context leads to bad answers.',
      ],
    },
  ],
};
