import type { PracticeQuestionSet } from '../types';

export const practice: PracticeQuestionSet = {
  skill: 'web-security',
  choice: [
    {
      key: 'web-security:p01',
      kind: 'QUIZ',
      prompt:
        'A login form says "No account with that email" for unknown emails and "Wrong password" for known ones. What is the risk?',
      options: [
        'Passwords become far easier to guess by brute force',
        'The server slowly runs out of memory under heavy load',
        'Cookies stop working for users in some browsers',
        'Attackers can find out which emails have accounts',
      ],
      answer: 3,
      explanation:
        'Different messages let an attacker test which emails are registered, so use one general message.',
    },
    {
      key: 'web-security:p02',
      kind: 'QUIZ',
      prompt: 'Users can upload a profile picture. Which handling is the safest?',
      options: [
        'Trust the file extension and type that the browser sends',
        'Check type and size on the server, and store under a random name',
        'Save it under the original name inside the code folder',
        'Run every uploaded file once to check that it still works fine',
      ],
      answer: 1,
      explanation:
        'Uploads are untrusted input, so the server validates them and never lets them run as code.',
    },
    {
      key: 'web-security:p03',
      kind: 'QUIZ',
      prompt:
        'After login your app redirects to the `next` value in `/login?next=https://evil.example`. What is the fix?',
      options: [
        'Only allow relative paths or an allowlist of targets',
        'Encode the whole URL twice before redirecting',
        'Redirect only when the user has waited a few seconds',
        'Hide the parameter in the page source code',
      ],
      answer: 0,
      explanation: 'An open redirect sends users to attacker sites, so the target must be checked.',
    },
    {
      key: 'web-security:p04',
      kind: 'RAPID_FIRE',
      prompt: 'What does HTTPS protect?',
      options: [
        'The database from being attacked with SQL injection',
        'The strength of every password a user chooses',
        'Data travelling between the browser and the server',
        'The source code stored on the web server',
      ],
      answer: 2,
      explanation: 'TLS encrypts traffic in transit so others cannot read or change it.',
    },
    {
      key: 'web-security:p05',
      kind: 'RAPID_FIRE',
      prompt: 'What does a CSRF attack trick?',
      options: [
        'A database into leaking the contents of its tables',
        'A server into falling back to an old TLS version',
        'A user into choosing a password that is easy to guess',
        'A signed in browser into sending an unwanted request',
      ],
      answer: 3,
      explanation:
        'CSRF abuses the fact that a browser sends cookies along with requests to a site.',
    },
    {
      key: 'web-security:p06',
      kind: 'RAPID_FIRE',
      prompt: 'Which response header tells browsers to use only HTTPS for a site?',
      options: [
        '`Strict-Transport-Security`',
        '`X-Secure-Transport-Mode`',
        '`Upgrade-Browser-Policy`',
        '`Force-Secure-Origin`',
      ],
      answer: 0,
      explanation: 'HSTS makes the browser connect over HTTPS for the stated time.',
    },
  ],
};
