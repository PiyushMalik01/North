import type { SkillQuestionSet } from './types';

export const questions: SkillQuestionSet = {
  skill: 'web-security',
  choice: [
    {
      key: 'web-security:q01',
      kind: 'QUIZ',
      prompt:
        'A comment feature renders `<div dangerouslySetInnerHTML={{ __html: comment.body }} />` and `body` is user input. What is the right fix?',
      options: [
        'Strip the word script from the comment text before saving it',
        'Render it as plain text, or sanitize with a trusted library',
        'Hide the comment box from users who are not logged in',
        'Wrap the div in a try/catch so rendering errors are hidden',
      ],
      answer: 1,
      explanation:
        'Rendering text normally escapes it, and any real HTML must go through a sanitizer such as DOMPurify first.',
    },
    {
      key: 'web-security:q02',
      kind: 'QUIZ',
      prompt:
        "A route runs `db.query(`SELECT * FROM users WHERE email = '${email}'`)` with `email` from the request. What is the right fix?",
      options: [
        'Lowercase and trim the email before building the query string',
        'Limit the email field to 50 characters on the sign-in form',
        'Wrap the query in a try/catch so database errors are hidden',
        'Use a parameterized query so input is never treated as SQL',
      ],
      answer: 3,
      explanation:
        'Parameterized queries keep data separate from SQL, so crafted input cannot change the query.',
    },
    {
      key: 'web-security:q03',
      kind: 'QUIZ',
      prompt:
        'Next.js Server Actions have built-in protections against cross-site requests. What must you still do in every action that changes data?',
      options: [
        'Authenticate and authorize the user inside the action',
        'Nothing, because the framework handles all access control',
        'Hide the action name from the client bundle',
        'Add a hidden form field with the user role',
      ],
      answer: 0,
      explanation:
        'A Server Action is a public endpoint in effect, so each one must check who the caller is and what they may do.',
    },
    {
      key: 'web-security:q04',
      kind: 'QUIZ',
      prompt:
        'You committed a live cloud API key to a public repo, then removed it in the next commit. What is the correct response?',
      options: [
        'Do nothing, since the latest commit no longer shows it',
        'Force-push the history and keep using the same key',
        'Revoke and rotate the key now, then clean up history',
        'Rename the variable so the key is harder to find',
      ],
      answer: 2,
      explanation:
        'Once published, a secret must be treated as compromised, and rotation is the only fix that works.',
    },
    {
      key: 'web-security:q05',
      kind: 'QUIZ',
      prompt:
        "A site sends `Content-Security-Policy: script-src 'self'`. An attacker injects `<script>steal()</script>` into a page. What happens?",
      options: [
        'It runs, because inline scripts are always trusted',
        'It runs only if the user is logged in',
        'It runs but cannot read any cookies at all',
        'The browser refuses to run the inline script',
      ],
      answer: 3,
      explanation:
        "With `script-src 'self'` and no unsafe-inline, the browser blocks inline scripts and scripts from other origins.",
    },
    {
      key: 'web-security:q06',
      kind: 'QUIZ',
      prompt:
        '`GET /api/invoices/123` returns the invoice to any logged-in user, so users can read others by changing the number. What is the best fix?',
      options: [
        'Use longer random numeric IDs so guessing is much harder',
        'Check on the server that the invoice belongs to the caller',
        'Hide the invoice links from other users throughout the interface',
        'Add rate limiting per IP address and leave the check out',
      ],
      answer: 1,
      explanation:
        'This is broken access control, and only a server-side ownership check on each request closes it.',
    },
    {
      key: 'web-security:q07',
      kind: 'RAPID_FIRE',
      prompt: 'Which command checks your dependencies for known vulnerabilities?',
      options: ['npm test', 'npm run build', 'npm audit', 'npm link'],
      answer: 2,
      explanation: '`npm audit` compares installed packages with a database of known advisories.',
    },
    {
      key: 'web-security:q08',
      kind: 'RAPID_FIRE',
      prompt: 'Which variable name would wrongly expose a secret to the browser in Next.js?',
      options: [
        '`NEXT_PUBLIC_DB_PASSWORD`',
        '`SERVER_DB_PASSWORD`',
        '`AUTH_SESSION_SECRET`',
        '`STRIPE_LIVE_SECRET_KEY`',
      ],
      answer: 0,
      explanation:
        'The `NEXT_PUBLIC_` prefix inlines the value into client JavaScript for everyone to read.',
    },
    {
      key: 'web-security:q09',
      kind: 'RAPID_FIRE',
      prompt: 'What does XSS stand for?',
      options: [
        'Extra secure sockets',
        'Extended server syntax',
        'XML style sheets',
        'Cross-site scripting',
      ],
      answer: 3,
      explanation:
        "XSS is cross-site scripting, where attacker-supplied script runs in another user's page.",
    },
    {
      key: 'web-security:q10',
      kind: 'RAPID_FIRE',
      prompt: 'How should user passwords be stored?',
      options: [
        'As a salted hash from bcrypt or argon2',
        'Encrypted with a key kept in the same database',
        'In plain text with limited access',
        'As a base64 encoded string',
      ],
      answer: 0,
      explanation: 'Slow salted hashes make stolen password data very costly to crack.',
    },
    {
      key: 'web-security:q11',
      kind: 'RAPID_FIRE',
      prompt: 'Which header controls which sources scripts may load from?',
      options: [
        'Strict-Transport-Security',
        'Content-Security-Policy',
        'Access-Control-Allow-Origin',
        'X-Content-Type-Options',
      ],
      answer: 1,
      explanation: 'Content-Security-Policy lets you whitelist script sources and block the rest.',
    },
    {
      key: 'web-security:q12',
      kind: 'RAPID_FIRE',
      prompt: 'Which cookie flag stops JavaScript from reading the cookie?',
      options: ['Secure', 'SameSite', 'HttpOnly', 'Path'],
      answer: 2,
      explanation: 'HttpOnly hides the cookie from `document.cookie`, limiting what XSS can steal.',
    },
  ],
  reasoning: [
    {
      key: 'web-security:r01',
      prompt:
        'A teammate used an AI assistant to build a comment feature. It saves comments to the database, shows them with `dangerouslySetInnerHTML`, and a Server Action deletes a comment by ID. Review it for security: name the risks you would look for, how an attacker could exploit each, and how you would fix them.',
      rubric: [
        'Spots stored XSS from rendering unsanitized user HTML and proposes plain-text rendering or sanitization.',
        'Notes that the delete action needs authentication and an ownership or role check on the server.',
        "Explains the attack concretely, for example a script that steals a session or a user deleting others' comments by changing an ID.",
        'Mentions defense in depth such as a Content Security Policy or HttpOnly cookies.',
        'Suggests validating input with a schema and not trusting anything sent by the client.',
      ],
    },
    {
      key: 'web-security:r02',
      prompt:
        'While reviewing git history you find that a payment provider API key was committed three months ago and is still in use. Describe what you would do, in order, and explain what you would change so this does not happen again.',
      rubric: [
        'Treats the key as compromised and rotates or revokes it immediately, rather than only deleting the file.',
        'Checks provider logs or usage for suspicious activity during the exposure window.',
        'Moves the new key into environment variables or a secrets manager, never into source control.',
        'Adds prevention such as secret scanning, a pre-commit hook or push protection.',
        'Documents the rotation steps so the process is repeatable.',
      ],
    },
  ],
};
