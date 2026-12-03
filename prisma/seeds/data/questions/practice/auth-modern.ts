import type { PracticeQuestionSet } from '../types';

export const practice: PracticeQuestionSet = {
  skill: 'auth-modern',
  choice: [
    {
      key: 'auth-modern:p01',
      kind: 'QUIZ',
      prompt: 'An access token expires after 15 minutes. How does a refresh token help?',
      options: [
        'It makes the access token last forever once it is set',
        'It gets a new access token without a new sign in',
        'It stores the user password in the browser',
        'It removes the need to check the token on the server',
      ],
      answer: 1,
      explanation: 'A refresh token is exchanged for a fresh short lived access token.',
    },
    {
      key: 'auth-modern:p02',
      kind: 'QUIZ',
      prompt:
        'A user signs in correctly, then opens `/admin` and gets a 403. Which statement is true?',
      options: [
        'Authorization succeeded, but authentication failed',
        'Both authentication and authorization failed',
        'The server could not read the cookie',
        'Authentication succeeded, but authorization failed',
      ],
      answer: 3,
      explanation: 'Authentication proves who you are, and authorization decides what you may do.',
    },
    {
      key: 'auth-modern:p03',
      kind: 'QUIZ',
      prompt:
        'A site stores `isAdmin=true` in a plain cookie that the browser can edit, and trusts it. What is the risk?',
      options: [
        'The cookie expires as soon as the tab is closed',
        'The cookie makes every request a little slower',
        'Anyone can edit the cookie and make themselves an admin',
        'The cookie can never be read again on the server side',
      ],
      answer: 2,
      explanation:
        'Data held on the client can be changed by the user, so permissions must come from a trusted server side record.',
    },
    {
      key: 'auth-modern:p04',
      kind: 'RAPID_FIRE',
      prompt: 'Which status code fits a signed in user who lacks permission for an action?',
      options: ['403', '401', '404', '200'],
      answer: 0,
      explanation: '403 Forbidden means the server knows who you are and still refuses the action.',
    },
    {
      key: 'auth-modern:p05',
      kind: 'RAPID_FIRE',
      prompt: 'In OAuth, what is a scope?',
      options: [
        'How long the token stays valid for the app',
        'A permission that the app asks for',
        'The URL where the user is sent after sign in',
        'The stored password of the signed in user',
      ],
      answer: 1,
      explanation: 'Scopes list the access an app requests, like reading a profile.',
    },
    {
      key: 'auth-modern:p06',
      kind: 'RAPID_FIRE',
      prompt: 'Can anyone holding a JWT read its payload?',
      options: [
        'No, the payload is encrypted with the server key',
        'No, only the holder of the server key can read it',
        'Yes, it is only encoded and not encrypted',
        'Yes, but only after the user has signed in first',
      ],
      answer: 2,
      explanation: 'A normal JWT is signed, not hidden, so you must not put secrets in it.',
    },
  ],
};
