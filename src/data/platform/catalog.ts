/**
 * North's real course catalog - ten externally-sourced courses from Harvard,
 * Hugging Face, Anthropic, DeepLearning.AI, the University of Helsinki, Google
 * and AWS, with their providers, curriculum modules, skill tags and prerequisite
 * edges.
 *
 * Everything here is real: every `externalUrl`, module `url` and material `url`
 * was resolved against the live provider site, and workload/module hours follow
 * the providers' own published estimates. Shapes are declared in ./content -
 * this file is the payload, that file is the contract.
 *
 *   Provider ──< Course ──< CourseModule
 *                  │  └──< Material
 *                  ├──< CourseSkill >── SkillTag
 *                  └──< CoursePrerequisite (self-edge)
 */
import type { Provider, Topic, Course, CourseModule, SkillTag, Material, Roadmap } from './content';

// ─── Providers ───────────────────────────────────────────────────────────────

export const seedProviders: Provider[] = [
  {
    id: 'p-harvard',
    slug: 'harvard',
    name: 'Harvard University',
    websiteUrl: 'https://cs50.harvard.edu',
    logoUrl: '/providers/harvard.svg',
  },
  {
    id: 'p-huggingface',
    slug: 'hugging-face',
    name: 'Hugging Face',
    websiteUrl: 'https://huggingface.co',
    logoUrl: '/providers/hugging-face.svg',
  },
  {
    id: 'p-anthropic',
    slug: 'anthropic-academy',
    name: 'Anthropic Academy',
    websiteUrl: 'https://anthropic.skilljar.com',
    logoUrl: '/providers/anthropic.svg',
  },
  {
    id: 'p-deeplearning',
    slug: 'deeplearning-ai',
    name: 'DeepLearning.AI',
    websiteUrl: 'https://www.deeplearning.ai',
    logoUrl: '/providers/deeplearning-ai.svg',
  },
  {
    id: 'p-helsinki',
    slug: 'university-of-helsinki',
    name: 'University of Helsinki',
    websiteUrl: 'https://www.helsinki.fi/en',
    logoUrl: '/providers/helsinki.svg',
  },
  {
    id: 'p-google',
    slug: 'google-developers',
    name: 'Google Developers',
    websiteUrl: 'https://developer.android.com',
    logoUrl: '/providers/google.svg',
  },
  {
    id: 'p-aws',
    slug: 'aws',
    name: 'Amazon Web Services',
    websiteUrl: 'https://aws.amazon.com/training/',
    logoUrl: '/providers/aws.svg',
  },
];

// ─── Topics ──────────────────────────────────────────────────────────────────

export const seedTopics: Topic[] = [
  {
    id: 't-cs-foundations',
    name: 'CS Foundations',
    slug: 'cs-foundations',
    blurb: 'How computers actually work - memory, algorithms, and the languages underneath.',
  },
  {
    id: 't-ai',
    name: 'AI & Agents',
    slug: 'ai-agents',
    blurb: 'From classical search to neural nets to agents that use tools on your behalf.',
  },
  {
    id: 't-web',
    name: 'Web Development',
    slug: 'web',
    blurb: 'Full-stack JavaScript: React on the front, Node and databases behind it.',
  },
  {
    id: 't-mobile',
    name: 'Mobile',
    slug: 'mobile',
    blurb: 'Native Android with Kotlin and Jetpack Compose.',
  },
  {
    id: 't-cloud',
    name: 'Cloud & Infrastructure',
    slug: 'cloud',
    blurb: 'The infrastructure everything else runs on, and how it is billed.',
  },
];

// ─── Skill tags ──────────────────────────────────────────────────────────────

const skill = (id: string, name: string, category: string): SkillTag => ({ id, name, category });

export const seedSkills: SkillTag[] = [
  // Languages
  skill('sk-c', 'C', 'Language'),
  skill('sk-python', 'Python', 'Language'),
  skill('sk-sql', 'SQL', 'Language'),
  skill('sk-javascript', 'JavaScript', 'Language'),
  skill('sk-typescript', 'TypeScript', 'Language'),
  skill('sk-kotlin', 'Kotlin', 'Language'),
  // Computer science
  skill('sk-algorithms', 'Algorithms', 'Computer Science'),
  skill('sk-data-structures', 'Data Structures', 'Computer Science'),
  // AI & ML
  skill('sk-machine-learning', 'Machine Learning', 'AI & ML'),
  skill('sk-neural-networks', 'Neural Networks', 'AI & ML'),
  skill('sk-pytorch', 'PyTorch', 'AI & ML'),
  // AI engineering
  skill('sk-ai-agents', 'AI Agents', 'AI Engineering'),
  skill('sk-smolagents', 'smolagents', 'AI Engineering'),
  skill('sk-langgraph', 'LangGraph', 'AI Engineering'),
  skill('sk-llamaindex', 'LlamaIndex', 'AI Engineering'),
  skill('sk-mcp', 'MCP', 'AI Engineering'),
  skill('sk-crewai', 'crewAI', 'AI Engineering'),
  skill('sk-multi-agent', 'Multi-Agent Systems', 'AI Engineering'),
  skill('sk-task-automation', 'Task Automation', 'AI Engineering'),
  skill('sk-local-llms', 'Local LLMs', 'AI Engineering'),
  // Developer tooling
  skill('sk-claude-code', 'Claude Code', 'Developer Tooling'),
  skill('sk-claude-md', 'CLAUDE.md', 'Developer Tooling'),
  skill('sk-sub-agents', 'Sub-Agents', 'Developer Tooling'),
  skill('sk-hooks', 'Hooks', 'Developer Tooling'),
  skill('sk-cli-workflows', 'CLI Workflows', 'Developer Tooling'),
  skill('sk-code-review', 'Code Review', 'Developer Tooling'),
  skill('sk-android-studio', 'Android Studio', 'Developer Tooling'),
  // Web
  skill('sk-react', 'React', 'Web'),
  skill('sk-nodejs', 'Node.js', 'Web'),
  skill('sk-express', 'Express', 'Web'),
  skill('sk-mongodb', 'MongoDB', 'Web'),
  skill('sk-rest-apis', 'REST APIs', 'Web'),
  skill('sk-graphql', 'GraphQL', 'Web'),
  skill('sk-react-native', 'React Native', 'Web'),
  // Testing
  skill('sk-cypress', 'Cypress', 'Testing'),
  skill('sk-jest', 'Jest', 'Testing'),
  // Mobile
  skill('sk-jetpack-compose', 'Jetpack Compose', 'Mobile'),
  skill('sk-mvvm', 'MVVM', 'Mobile'),
  skill('sk-room', 'Room', 'Mobile'),
  // Cloud
  skill('sk-cloud-infrastructure', 'Cloud Infrastructure', 'Cloud'),
  skill('sk-ec2', 'EC2', 'Cloud'),
  skill('sk-s3', 'S3', 'Cloud'),
  skill('sk-vpc', 'VPC', 'Cloud'),
  skill('sk-iam', 'IAM', 'Cloud'),
  // DevOps
  skill('sk-docker', 'Docker', 'DevOps'),
  skill('sk-ci-cd', 'CI/CD', 'DevOps'),
];

// ─── Courses ─────────────────────────────────────────────────────────────────

/** XP is derived from workload so the catalog stays internally consistent. */
const xpForHours = (hours: number) => Math.max(50, Math.round((hours * 5) / 10) * 10);

export const seedCourses: Course[] = [
  {
    id: 'c-cs50x',
    code: 'CS50X',
    topicId: 't-cs-foundations',
    providerId: 'p-harvard',
    title: 'CS50x: Introduction to Computer Science',
    level: 'beginner',
    summary:
      "Harvard's introduction to computer science and the art of programming. Starts at Scratch, ends with you shipping a full project in C, Python, SQL and JavaScript.",
    tags: ['computer science', 'c', 'python', 'algorithms'],
    xp: xpForHours(165),
    workloadHours: 165,
    isFree: true,
    certAvailable: true,
    thumbnailUrl:
      'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?auto=format&fit=crop&w=800&q=80',
    externalUrl: 'https://cs50.harvard.edu/x/',
    skillIds: [
      'sk-c',
      'sk-python',
      'sk-sql',
      'sk-javascript',
      'sk-algorithms',
      'sk-data-structures',
    ],
    prereqIds: [],
    proveId: 'quiz-js',
  },
  {
    id: 'c-cs50ai',
    code: 'CS50AI',
    topicId: 't-ai',
    providerId: 'p-harvard',
    title: "CS50's Introduction to Artificial Intelligence with Python",
    level: 'intermediate',
    summary:
      'The ideas behind modern AI, implemented from scratch in Python: search, knowledge, uncertainty, optimisation, learning, neural networks and language.',
    tags: ['ai', 'python', 'machine learning'],
    xp: xpForHours(84),
    workloadHours: 84,
    isFree: true,
    certAvailable: true,
    thumbnailUrl:
      'https://images.unsplash.com/photo-1620712943543-bcc4688e7485?auto=format&fit=crop&w=800&q=80',
    externalUrl: 'https://cs50.harvard.edu/ai/',
    skillIds: ['sk-python', 'sk-machine-learning', 'sk-neural-networks', 'sk-pytorch'],
    prereqIds: ['c-cs50x'],
  },
  {
    id: 'c-hf-agents',
    code: 'HF-AGENTS',
    topicId: 't-ai',
    providerId: 'p-huggingface',
    title: 'Hugging Face Agents Course',
    level: 'intermediate',
    summary:
      'Build, ship and evaluate AI agents end to end. Covers agent fundamentals, then three frameworks - smolagents, LlamaIndex and LangGraph - and a graded final assignment.',
    tags: ['agents', 'llm', 'frameworks'],
    xp: xpForHours(16),
    workloadHours: 16,
    isFree: true,
    certAvailable: true,
    thumbnailUrl:
      'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=800&q=80',
    externalUrl: 'https://huggingface.co/learn/agents-course/unit0/introduction',
    skillIds: ['sk-ai-agents', 'sk-smolagents', 'sk-langgraph', 'sk-llamaindex', 'sk-mcp'],
    prereqIds: ['c-cs50ai'],
  },
  {
    id: 'c-claude-code',
    code: 'CLAUDE-CLI',
    topicId: 't-ai',
    providerId: 'p-anthropic',
    title: 'Build with Claude & Claude Code',
    level: 'intermediate',
    summary:
      "Anthropic's own course on agentic coding in the terminal: context engineering with CLAUDE.md, MCP servers, event-driven hooks, and delegating work to sub-agents.",
    tags: ['claude code', 'agentic coding', 'mcp'],
    xp: xpForHours(8),
    workloadHours: 8,
    isFree: true,
    certAvailable: true,
    thumbnailUrl:
      'https://images.unsplash.com/photo-1629654297299-c8506221ca97?auto=format&fit=crop&w=800&q=80',
    externalUrl: 'https://anthropic.skilljar.com/claude-code-in-action',
    skillIds: ['sk-claude-code', 'sk-claude-md', 'sk-sub-agents', 'sk-hooks', 'sk-mcp'],
    prereqIds: ['c-fso-core'],
  },
  {
    id: 'c-crewai',
    code: 'CREW-AGENT',
    topicId: 't-ai',
    providerId: 'p-deeplearning',
    title: 'Multi AI Agent Systems with crewAI',
    level: 'intermediate',
    summary:
      "Design crews of role-playing agents that collaborate on real work - research, customer support, event planning and financial analysis - with João Moura, crewAI's founder.",
    tags: ['crewai', 'agents', 'automation'],
    xp: xpForHours(3),
    workloadHours: 3,
    isFree: true,
    certAvailable: true,
    thumbnailUrl:
      'https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=800&q=80',
    externalUrl: 'https://www.deeplearning.ai/short-courses/multi-ai-agent-systems-with-crewai/',
    skillIds: ['sk-crewai', 'sk-multi-agent', 'sk-task-automation'],
    prereqIds: ['c-cs50ai'],
  },
  {
    id: 'c-ai-workflows',
    code: 'AI-WORKFLOW',
    topicId: 't-ai',
    providerId: 'p-deeplearning',
    title: 'AI Coding Workflows: From Cloud to Local',
    level: 'advanced',
    summary:
      'Take back control of your AI coding stack, one layer at a time: a Claude Code baseline, then sub-agents, cheaper models for routine work, open-source agents, and finally models running on your own machine.',
    tags: ['claude code', 'local llms', 'workflows'],
    xp: xpForHours(2),
    workloadHours: 2,
    isFree: true,
    certAvailable: true,
    thumbnailUrl:
      'https://images.unsplash.com/photo-1555066931-4365d14bab8c?auto=format&fit=crop&w=800&q=80',
    externalUrl: 'https://www.deeplearning.ai/courses/ai-coding-workflows-from-cloud-to-local',
    skillIds: ['sk-claude-code', 'sk-cli-workflows', 'sk-local-llms', 'sk-code-review'],
    prereqIds: ['c-fso-core'],
  },
  {
    id: 'c-fso-core',
    code: 'FSO-CORE',
    topicId: 't-web',
    providerId: 'p-helsinki',
    title: 'Full Stack Open: Modern Web Development',
    level: 'intermediate',
    summary:
      "The University of Helsinki's deep dive into modern JavaScript web development - React, Node, Express, MongoDB and testing - built entirely around exercises.",
    tags: ['react', 'node', 'fullstack'],
    xp: xpForHours(189),
    workloadHours: 189,
    isFree: true,
    certAvailable: true,
    thumbnailUrl:
      'https://images.unsplash.com/photo-1633356122544-f134324a6cee?auto=format&fit=crop&w=800&q=80',
    externalUrl: 'https://fullstackopen.com/en/',
    skillIds: [
      'sk-react',
      'sk-nodejs',
      'sk-express',
      'sk-mongodb',
      'sk-rest-apis',
      'sk-cypress',
      'sk-jest',
    ],
    prereqIds: [],
    proveId: 'quiz-react',
  },
  {
    id: 'c-fso-ext',
    code: 'FSO-EXT',
    topicId: 't-web',
    providerId: 'p-helsinki',
    title: 'Full Stack Open: GraphQL, TypeScript, and Docker',
    level: 'advanced',
    summary:
      'The extension parts of Full Stack Open: GraphQL, TypeScript, React Native, CI/CD pipelines, containers and relational databases.',
    tags: ['graphql', 'typescript', 'docker'],
    xp: xpForHours(90),
    workloadHours: 90,
    isFree: true,
    certAvailable: true,
    thumbnailUrl:
      'https://images.unsplash.com/photo-1607799279861-4dd421887fb3?auto=format&fit=crop&w=800&q=80',
    externalUrl: 'https://fullstackopen.com/en/part8',
    skillIds: ['sk-graphql', 'sk-typescript', 'sk-docker', 'sk-ci-cd', 'sk-react-native'],
    prereqIds: ['c-fso-core'],
    proveId: 'quiz-ts',
  },
  {
    id: 'c-android-compose',
    code: 'AND-COMP',
    topicId: 't-mobile',
    providerId: 'p-google',
    title: 'Android Basics with Compose',
    level: 'beginner',
    summary:
      "Google's official path from zero to a published Android app, written in Kotlin with Jetpack Compose, app architecture, Room persistence and WorkManager.",
    tags: ['android', 'kotlin', 'compose'],
    xp: xpForHours(107),
    workloadHours: 107,
    isFree: true,
    certAvailable: true,
    thumbnailUrl:
      'https://images.unsplash.com/photo-1607252650355-f7fd0460ccdb?auto=format&fit=crop&w=800&q=80',
    externalUrl: 'https://developer.android.com/courses/android-basics-compose/course',
    skillIds: ['sk-kotlin', 'sk-jetpack-compose', 'sk-android-studio', 'sk-mvvm', 'sk-room'],
    prereqIds: [],
  },
  {
    id: 'c-aws-practitioner',
    code: 'AWS-PRA',
    topicId: 't-cloud',
    providerId: 'p-aws',
    title: 'AWS Cloud Practitioner Essentials',
    level: 'beginner',
    summary:
      'A guided tour of the AWS cloud - compute, storage, networking, security, pricing and support - and the foundation for the Cloud Practitioner certification.',
    tags: ['aws', 'cloud', 'infrastructure'],
    xp: xpForHours(6),
    workloadHours: 6,
    isFree: true,
    certAvailable: true,
    thumbnailUrl:
      'https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=800&q=80',
    externalUrl: 'https://aws.amazon.com/training/digital/aws-cloud-practitioner-essentials/',
    skillIds: ['sk-cloud-infrastructure', 'sk-ec2', 'sk-s3', 'sk-vpc', 'sk-iam'],
    prereqIds: [],
  },
];

// ─── Modules (curriculum) ────────────────────────────────────────────────────

const mod = (
  courseId: string,
  moduleNumber: number,
  title: string,
  description: string,
  estimatedHours: number,
  url?: string
): CourseModule => ({
  id: `mo-${courseId.replace(/^c-/, '')}-${moduleNumber}`,
  courseId,
  moduleNumber,
  title,
  description,
  estimatedHours,
  ...(url ? { url } : {}),
});

const cs50xModules: CourseModule[] = [
  mod(
    'c-cs50x',
    1,
    'Scratch & Algorithmic Thinking',
    'Computational logic, binary, algorithms and visual blocks.',
    15,
    'https://cs50.harvard.edu/x/weeks/0/'
  ),
  mod(
    'c-cs50x',
    2,
    'C Programming Fundamentals',
    'Compilers, syntax, variables, conditions and loops.',
    20,
    'https://cs50.harvard.edu/x/weeks/1/'
  ),
  mod(
    'c-cs50x',
    3,
    'Memory & Pointer Manipulation',
    'Addresses, pointers, dynamic allocation and valgrind.',
    25,
    'https://cs50.harvard.edu/x/weeks/4/'
  ),
  mod(
    'c-cs50x',
    4,
    'Data Structures',
    'Hash tables, linked lists, binary search trees, stacks and queues.',
    25,
    'https://cs50.harvard.edu/x/weeks/5/'
  ),
  mod(
    'c-cs50x',
    5,
    'Python Abstractions',
    'Higher-level syntax, dynamic typing, file I/O and script processing.',
    20,
    'https://cs50.harvard.edu/x/weeks/6/'
  ),
  mod(
    'c-cs50x',
    6,
    'Relational Databases & SQL',
    'Schema design, queries, JOINs and database indexing.',
    20,
    'https://cs50.harvard.edu/x/weeks/7/'
  ),
  mod(
    'c-cs50x',
    7,
    'Web Development & JavaScript',
    'HTML5, CSS3, DOM manipulation and micro-frameworks.',
    20,
    'https://cs50.harvard.edu/x/weeks/8/'
  ),
  mod(
    'c-cs50x',
    8,
    'Capstone Final Project',
    'Independent end-to-end software engineering submission.',
    20,
    'https://cs50.harvard.edu/x/project/'
  ),
];

const cs50aiModules: CourseModule[] = [
  mod(
    'c-cs50ai',
    1,
    'Search',
    'Depth-first, breadth-first, greedy and A* search; minimax for adversarial games.',
    12,
    'https://cs50.harvard.edu/ai/weeks/0/'
  ),
  mod(
    'c-cs50ai',
    2,
    'Knowledge',
    'Propositional logic, inference, model checking and knowledge engineering.',
    12,
    'https://cs50.harvard.edu/ai/weeks/1/'
  ),
  mod(
    'c-cs50ai',
    3,
    'Uncertainty',
    'Probability, Bayesian networks, Markov models and sampling.',
    12,
    'https://cs50.harvard.edu/ai/weeks/2/'
  ),
  mod(
    'c-cs50ai',
    4,
    'Optimization',
    'Hill climbing, simulated annealing, linear programming and constraint satisfaction.',
    12,
    'https://cs50.harvard.edu/ai/weeks/3/'
  ),
  mod(
    'c-cs50ai',
    5,
    'Learning',
    'Supervised, reinforcement and unsupervised learning with scikit-learn.',
    12,
    'https://cs50.harvard.edu/ai/weeks/4/'
  ),
  mod(
    'c-cs50ai',
    6,
    'Neural Networks',
    'Gradient descent, backpropagation, CNNs and TensorFlow.',
    12,
    'https://cs50.harvard.edu/ai/weeks/5/'
  ),
  mod(
    'c-cs50ai',
    7,
    'Language',
    'Syntax, semantics, n-grams, word embeddings and attention.',
    12,
    'https://cs50.harvard.edu/ai/weeks/6/'
  ),
];

const hfAgentsModules: CourseModule[] = [
  mod(
    'c-hf-agents',
    1,
    'Onboarding',
    'Set up the tooling, the Hub account and the certification track.',
    1,
    'https://huggingface.co/learn/agents-course/unit0/introduction'
  ),
  mod(
    'c-hf-agents',
    2,
    'Agent Fundamentals',
    'Tools, thoughts, actions, observations and the ReAct loop.',
    4,
    'https://huggingface.co/learn/agents-course/unit1/introduction'
  ),
  mod(
    'c-hf-agents',
    3,
    'Frameworks: smolagents, LlamaIndex, LangGraph',
    'The same agent built three ways, one framework at a time.',
    5,
    'https://huggingface.co/learn/agents-course/unit2/introduction'
  ),
  mod(
    'c-hf-agents',
    4,
    'Use Case: Agentic RAG',
    'A retrieval-augmented agent over a real corpus.',
    3,
    'https://huggingface.co/learn/agents-course/unit3/agentic-rag/introduction'
  ),
  mod(
    'c-hf-agents',
    5,
    'Final Assignment & Certification',
    'Ship an agent, benchmark it and claim the certificate.',
    3,
    'https://huggingface.co/learn/agents-course/unit4/introduction'
  ),
];

const claudeCodeModules: CourseModule[] = [
  mod(
    'c-claude-code',
    1,
    'Terminal & Agentic Paradigm',
    'Command line integration, tool execution and safety boundaries.',
    1,
    'https://docs.claude.com/en/docs/claude-code/overview'
  ),
  mod(
    'c-claude-code',
    2,
    'Repository Context Engineering',
    'Creating CLAUDE.md, styling guidelines and workspace memory.',
    1.5,
    'https://docs.claude.com/en/docs/claude-code/memory'
  ),
  mod(
    'c-claude-code',
    3,
    'Model Context Protocol (MCP) Integration',
    'Connecting external databases, APIs and file systems.',
    2,
    'https://docs.claude.com/en/docs/claude-code/mcp'
  ),
  mod(
    'c-claude-code',
    4,
    'Event-Driven Hooks & Workflows',
    'Automating pre/post execution checks and linter automation.',
    1.5,
    'https://docs.claude.com/en/docs/claude-code/hooks'
  ),
  mod(
    'c-claude-code',
    5,
    'Sub-Agent Delegation & Multi-Tasking',
    'Spawning parallel background agents for refactoring and testing.',
    2,
    'https://docs.claude.com/en/docs/claude-code/sub-agents'
  ),
];

const crewaiModules: CourseModule[] = [
  mod(
    'c-crewai',
    1,
    'AI Agent Foundations',
    'What an agent is, and the key elements crewAI gives you to build one.',
    0.5
  ),
  mod(
    'c-crewai',
    2,
    'Research & Write an Article',
    'A first crew: a planner, a writer and an editor working in sequence.',
    0.75
  ),
  mod(
    'c-crewai',
    3,
    'Tools & Customer Support Automation',
    'Agent tools, delegation and a support crew that answers real tickets.',
    0.75
  ),
  mod(
    'c-crewai',
    4,
    'Well-Defined Tasks & Event Planning',
    'Task design, structured outputs and an event-planning crew.',
    0.5
  ),
  mod(
    'c-crewai',
    5,
    'Multi-Agent Collaboration',
    'Financial analysis and job-application crews that collaborate, not just queue.',
    0.5
  ),
];

const aiWorkflowModules: CourseModule[] = [
  mod(
    'c-ai-workflows',
    1,
    'The Claude Code Baseline',
    'Establish a reference workflow on one Python app, and measure it.',
    0.4
  ),
  mod(
    'c-ai-workflows',
    2,
    'Splitting Work with Sub-Agents',
    'Break the job into focused tasks handled by separate agents.',
    0.4
  ),
  mod(
    'c-ai-workflows',
    3,
    'Cheaper Models for Routine Work',
    'Route the boring passes to a smaller model and compare the output.',
    0.4
  ),
  mod(
    'c-ai-workflows',
    4,
    'Open-Source Coding Agents',
    'Swap the agent, then swap the inference provider behind it.',
    0.4
  ),
  mod(
    'c-ai-workflows',
    5,
    'Running Models Locally',
    'Local inference: what it costs, what it protects, where it breaks.',
    0.4
  ),
];

const fsoCoreModules: CourseModule[] = [
  mod(
    'c-fso-core',
    1,
    'Fundamentals of Web Apps',
    'HTTP requests, server-rendered vs SPA and the document model.',
    10,
    'https://fullstackopen.com/en/part0'
  ),
  mod(
    'c-fso-core',
    2,
    'Introduction to React',
    'JSX, components, props, state and event handlers.',
    20,
    'https://fullstackopen.com/en/part1'
  ),
  mod(
    'c-fso-core',
    3,
    'Communicating with Server',
    'Axios, REST APIs, JSON-server and functional array handling.',
    25,
    'https://fullstackopen.com/en/part2'
  ),
  mod(
    'c-fso-core',
    4,
    'Server Programming with Express & Node.js',
    'REST API architecture, middleware, MongoDB and Mongoose.',
    30,
    'https://fullstackopen.com/en/part3'
  ),
  mod(
    'c-fso-core',
    5,
    'Testing Express Servers & User Admin',
    'Unit testing with Jest, token-based JWT auth and bcrypt.',
    30,
    'https://fullstackopen.com/en/part4'
  ),
  mod(
    'c-fso-core',
    6,
    'Testing React Apps & Frontend Routing',
    'React Testing Library, Cypress E2E and React Router.',
    30,
    'https://fullstackopen.com/en/part5'
  ),
  mod(
    'c-fso-core',
    7,
    'Advanced State Management',
    'Redux Toolkit, asynchronous thunks and the context API.',
    24,
    'https://fullstackopen.com/en/part6'
  ),
  mod(
    'c-fso-core',
    8,
    'React Architecture & Custom Hooks',
    'Custom hooks, UI libraries and the Webpack/Vite build engine.',
    20,
    'https://fullstackopen.com/en/part7'
  ),
];

const fsoExtModules: CourseModule[] = [
  mod(
    'c-fso-ext',
    1,
    'GraphQL',
    'Schemas, queries, mutations, Apollo Server and Apollo Client.',
    20,
    'https://fullstackopen.com/en/part8'
  ),
  mod(
    'c-fso-ext',
    2,
    'TypeScript',
    'Typing an Express backend and a React frontend end to end.',
    20,
    'https://fullstackopen.com/en/part9'
  ),
  mod(
    'c-fso-ext',
    3,
    'React Native',
    'Expo, native components and shipping the same product to phones.',
    20,
    'https://fullstackopen.com/en/part10'
  ),
  mod(
    'c-fso-ext',
    4,
    'CI/CD',
    'Pipelines, automated deployment and keeping main releasable.',
    12,
    'https://fullstackopen.com/en/part11'
  ),
  mod(
    'c-fso-ext',
    5,
    'Containers',
    'Docker images, compose files and containerised development.',
    10,
    'https://fullstackopen.com/en/part12'
  ),
  mod(
    'c-fso-ext',
    6,
    'Using Relational Databases',
    'PostgreSQL, Sequelize migrations and modelling relations.',
    8,
    'https://fullstackopen.com/en/part13'
  ),
];

const androidModules: CourseModule[] = [
  mod(
    'c-android-compose',
    1,
    'Your First Android App',
    'Kotlin basics, Android Studio and a first composable screen.',
    10,
    'https://developer.android.com/courses/android-basics-compose/unit-1'
  ),
  mod(
    'c-android-compose',
    2,
    'Building App UI',
    'Conditionals, classes, lambdas and Compose layout.',
    21,
    'https://developer.android.com/courses/android-basics-compose/unit-2'
  ),
  mod(
    'c-android-compose',
    3,
    'Display Lists & Use Material Design',
    'Lazy lists, Material 3 theming, animation and accessibility.',
    15,
    'https://developer.android.com/courses/android-basics-compose/unit-3'
  ),
  mod(
    'c-android-compose',
    4,
    'Navigation & App Architecture',
    'ViewModel, UI state, MVVM and the navigation graph.',
    28,
    'https://developer.android.com/courses/android-basics-compose/unit-4'
  ),
  mod(
    'c-android-compose',
    5,
    'Connect to the Internet',
    'Coroutines, Retrofit, repositories and dependency injection.',
    9,
    'https://developer.android.com/courses/android-basics-compose/unit-5'
  ),
  mod(
    'c-android-compose',
    6,
    'Data Persistence',
    'SQLite through Room, DAOs and reading data with Flow.',
    10,
    'https://developer.android.com/courses/android-basics-compose/unit-6'
  ),
  mod(
    'c-android-compose',
    7,
    'WorkManager',
    'Background work, constraints and inspecting scheduled tasks.',
    3,
    'https://developer.android.com/courses/android-basics-compose/unit-7'
  ),
  mod(
    'c-android-compose',
    8,
    'Views & Compose',
    'Interoperability with the View system and adaptive layouts.',
    4,
    'https://developer.android.com/courses/android-basics-compose/unit-8'
  ),
];

const awsModules: CourseModule[] = [
  mod(
    'c-aws-practitioner',
    1,
    'Introduction to Amazon Web Services',
    'The cloud model, deployment models and the AWS value proposition.',
    0.5
  ),
  mod(
    'c-aws-practitioner',
    2,
    'Compute in the Cloud',
    'EC2 instance types, auto scaling, load balancing and serverless compute.',
    0.75
  ),
  mod(
    'c-aws-practitioner',
    3,
    'Global Infrastructure & Reliability',
    'Regions, Availability Zones, edge locations and provisioning options.',
    0.5
  ),
  mod(
    'c-aws-practitioner',
    4,
    'Networking',
    'VPCs, subnets, security groups, network ACLs and Route 53.',
    0.75
  ),
  mod(
    'c-aws-practitioner',
    5,
    'Storage & Databases',
    'S3, EBS, EFS, RDS and DynamoDB, and when each one fits.',
    0.75
  ),
  mod(
    'c-aws-practitioner',
    6,
    'Security',
    'The shared responsibility model, IAM users, roles and policies.',
    0.75
  ),
  mod(
    'c-aws-practitioner',
    7,
    'Monitoring & Analytics',
    'CloudWatch, CloudTrail and Trusted Advisor.',
    0.5
  ),
  mod(
    'c-aws-practitioner',
    8,
    'Pricing & Support',
    'Billing, the free tier, cost management and support plans.',
    0.5
  ),
  mod(
    'c-aws-practitioner',
    9,
    'Migration & Innovation',
    'Migration strategies, the Snow family and AWS innovation services.',
    0.5
  ),
  mod(
    'c-aws-practitioner',
    10,
    'The Cloud Journey & Exam Basics',
    'The Well-Architected Framework and what the certification exam asks.',
    0.5
  ),
];

export const seedModules: CourseModule[] = [
  ...cs50xModules,
  ...cs50aiModules,
  ...hfAgentsModules,
  ...claudeCodeModules,
  ...crewaiModules,
  ...aiWorkflowModules,
  ...fsoCoreModules,
  ...fsoExtModules,
  ...androidModules,
  ...awsModules,
];

// ─── Materials (the actual sources: lectures, docs, problem sets) ────────────

const mat = (
  id: string,
  courseId: string,
  type: Material['type'],
  title: string,
  minutes: number,
  url: string
): Material => ({ id, courseId, type, title, url, minutes });

export const seedMaterials: Material[] = [
  // CS50x
  mat(
    'm-cs50x-1',
    'c-cs50x',
    'video',
    'Lecture 0 - Scratch',
    120,
    'https://www.youtube.com/watch?v=3LPJfIKxwWc'
  ),
  mat(
    'm-cs50x-2',
    'c-cs50x',
    'link',
    'Course home, syllabus and schedule',
    15,
    'https://cs50.harvard.edu/x/'
  ),
  mat(
    'm-cs50x-3',
    'c-cs50x',
    'doc',
    'CS50 Manual Pages (C library reference)',
    20,
    'https://manual.cs50.io/'
  ),
  mat(
    'm-cs50x-4',
    'c-cs50x',
    'exercise',
    'Problem Set 1 - C',
    240,
    'https://cs50.harvard.edu/x/psets/1/'
  ),
  mat(
    'm-cs50x-5',
    'c-cs50x',
    'exercise',
    'Final project specification',
    60,
    'https://cs50.harvard.edu/x/project/'
  ),
  // CS50 AI
  mat(
    'm-cs50ai-1',
    'c-cs50ai',
    'link',
    'Course home and lecture index',
    10,
    'https://cs50.harvard.edu/ai/'
  ),
  mat(
    'm-cs50ai-2',
    'c-cs50ai',
    'video',
    'Lecture 0 - Search',
    110,
    'https://www.youtube.com/watch?v=WbzNRTTrX0g'
  ),
  mat(
    'm-cs50ai-3',
    'c-cs50ai',
    'exercise',
    'Project 0 - Degrees (BFS over the IMDb graph)',
    180,
    'https://cs50.harvard.edu/ai/projects/0/degrees/'
  ),
  mat(
    'm-cs50ai-4',
    'c-cs50ai',
    'article',
    'Lecture 5 notes - Neural Networks',
    45,
    'https://cs50.harvard.edu/ai/weeks/5/'
  ),
  // Hugging Face Agents
  mat(
    'm-hf-1',
    'c-hf-agents',
    'link',
    'Agents Course - start here',
    10,
    'https://huggingface.co/learn/agents-course/unit0/introduction'
  ),
  mat(
    'm-hf-2',
    'c-hf-agents',
    'doc',
    'smolagents documentation',
    40,
    'https://huggingface.co/docs/smolagents/index'
  ),
  mat(
    'm-hf-3',
    'c-hf-agents',
    'article',
    'Unit 1 - what an agent actually is',
    60,
    'https://huggingface.co/learn/agents-course/unit1/introduction'
  ),
  mat(
    'm-hf-4',
    'c-hf-agents',
    'exercise',
    'Final assignment and certification',
    180,
    'https://huggingface.co/learn/agents-course/unit4/introduction'
  ),
  // Claude Code
  mat(
    'm-claude-1',
    'c-claude-code',
    'link',
    'Anthropic Academy - Claude Code in Action',
    30,
    'https://anthropic.skilljar.com/claude-code-in-action'
  ),
  mat(
    'm-claude-2',
    'c-claude-code',
    'doc',
    'Claude Code documentation',
    45,
    'https://docs.claude.com/en/docs/claude-code/overview'
  ),
  mat(
    'm-claude-3',
    'c-claude-code',
    'article',
    'Claude Code best practices (Anthropic engineering)',
    25,
    'https://www.anthropic.com/engineering/claude-code-best-practices'
  ),
  mat(
    'm-claude-4',
    'c-claude-code',
    'exercise',
    'Write a CLAUDE.md for your own repo',
    45,
    'https://docs.claude.com/en/docs/claude-code/memory'
  ),
  // crewAI
  mat(
    'm-crew-1',
    'c-crewai',
    'video',
    'Multi AI Agent Systems with crewAI (18 lessons)',
    181,
    'https://www.deeplearning.ai/short-courses/multi-ai-agent-systems-with-crewai/'
  ),
  mat('m-crew-2', 'c-crewai', 'doc', 'crewAI documentation', 40, 'https://docs.crewai.com/'),
  // AI coding workflows
  mat(
    'm-aiwf-1',
    'c-ai-workflows',
    'video',
    'AI Coding Workflows: From Cloud to Local',
    120,
    'https://www.deeplearning.ai/courses/ai-coding-workflows-from-cloud-to-local'
  ),
  mat(
    'm-aiwf-2',
    'c-ai-workflows',
    'doc',
    'Ollama - running models locally',
    30,
    'https://ollama.com/'
  ),
  // Full Stack Open core
  mat(
    'm-fso-1',
    'c-fso-core',
    'link',
    'Full Stack Open - course home',
    10,
    'https://fullstackopen.com/en/'
  ),
  mat(
    'm-fso-2',
    'c-fso-core',
    'article',
    'Part 1 - Introduction to React',
    300,
    'https://fullstackopen.com/en/part1'
  ),
  mat(
    'm-fso-3',
    'c-fso-core',
    'exercise',
    'Part 3 - build and deploy a REST API',
    600,
    'https://fullstackopen.com/en/part3'
  ),
  mat(
    'm-fso-4',
    'c-fso-core',
    'doc',
    'React documentation - Learn React',
    90,
    'https://react.dev/learn'
  ),
  mat(
    'm-fso-5',
    'c-fso-core',
    'doc',
    'Express routing guide',
    30,
    'https://expressjs.com/en/guide/routing.html'
  ),
  // Full Stack Open extension
  mat(
    'm-fsoext-1',
    'c-fso-ext',
    'article',
    'Part 8 - GraphQL',
    300,
    'https://fullstackopen.com/en/part8'
  ),
  mat(
    'm-fsoext-2',
    'c-fso-ext',
    'article',
    'Part 9 - TypeScript',
    300,
    'https://fullstackopen.com/en/part9'
  ),
  mat(
    'm-fsoext-3',
    'c-fso-ext',
    'doc',
    'GraphQL - Learn the query language',
    60,
    'https://graphql.org/learn/'
  ),
  mat(
    'm-fsoext-4',
    'c-fso-ext',
    'doc',
    'TypeScript Handbook',
    90,
    'https://www.typescriptlang.org/docs/handbook/intro.html'
  ),
  mat(
    'm-fsoext-5',
    'c-fso-ext',
    'exercise',
    'Part 12 - containerise the app',
    300,
    'https://fullstackopen.com/en/part12'
  ),
  // Android
  mat(
    'm-and-1',
    'c-android-compose',
    'link',
    'Android Basics with Compose - course home',
    10,
    'https://developer.android.com/courses/android-basics-compose/course'
  ),
  mat(
    'm-and-2',
    'c-android-compose',
    'exercise',
    'Unit 1 pathway - your first app',
    240,
    'https://developer.android.com/courses/pathways/android-basics-compose-unit-1-pathway-1'
  ),
  mat(
    'm-and-3',
    'c-android-compose',
    'doc',
    'Jetpack Compose documentation',
    60,
    'https://developer.android.com/develop/ui/compose/documentation'
  ),
  mat(
    'm-and-4',
    'c-android-compose',
    'article',
    'Unit 4 - navigation and app architecture',
    300,
    'https://developer.android.com/courses/android-basics-compose/unit-4'
  ),
  // AWS
  mat(
    'm-aws-0',
    'c-aws-practitioner',
    'video',
    'AWS Certified Cloud Practitioner - full course',
    240,
    'https://www.youtube.com/watch?v=SOTamWNgDKc'
  ),
  mat(
    'm-aws-1',
    'c-aws-practitioner',
    'link',
    'AWS Cloud Practitioner Essentials (Skill Builder)',
    360,
    'https://aws.amazon.com/training/digital/aws-cloud-practitioner-essentials/'
  ),
  mat(
    'm-aws-2',
    'c-aws-practitioner',
    'doc',
    'AWS Well-Architected Framework',
    60,
    'https://aws.amazon.com/architecture/well-architected/'
  ),
  mat(
    'm-aws-3',
    'c-aws-practitioner',
    'link',
    'Certification exam guide',
    20,
    'https://aws.amazon.com/certification/certified-cloud-practitioner/'
  ),
];

// ─── Roadmaps ────────────────────────────────────────────────────────────────

export const seedRoadmaps: Roadmap[] = [
  {
    id: 'r-cs-to-ai',
    title: 'CS to AI Engineer',
    blurb: 'Foundations first, then the AI stack that actually ships.',
    topicId: 't-ai',
    steps: [
      { courseId: 'c-cs50x', note: 'the foundation everything else assumes' },
      { courseId: 'c-cs50ai' },
      { courseId: 'c-crewai', note: 'first taste of multi-agent work' },
      { courseId: 'c-hf-agents', note: 'capstone: ship and certify an agent' },
    ],
  },
  {
    id: 'r-fullstack',
    title: 'Full Stack Web Developer',
    blurb: 'The Helsinki path, start to finish, exercise by exercise.',
    topicId: 't-web',
    steps: [
      { courseId: 'c-fso-core' },
      { courseId: 'c-fso-ext', note: 'GraphQL, TypeScript and containers' },
      { courseId: 'c-aws-practitioner', note: 'know where it deploys' },
    ],
  },
  {
    id: 'r-ai-native-dev',
    title: 'AI-Native Developer',
    blurb: 'Build software with agents in the loop, from the terminal outward.',
    steps: [
      { courseId: 'c-fso-core', note: 'you need a real codebase first' },
      { courseId: 'c-claude-code' },
      { courseId: 'c-ai-workflows', note: 'then take the workflow local' },
    ],
  },
  {
    id: 'r-mobile',
    title: 'Android Developer',
    blurb: 'Kotlin and Compose, the way Google teaches it.',
    topicId: 't-mobile',
    steps: [
      { courseId: 'c-cs50x', note: 'optional, but programming fundamentals help' },
      { courseId: 'c-android-compose' },
    ],
  },
];
