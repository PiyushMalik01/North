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
        'A site keeps the same session id before and after the user signs in. What attack does that allow?',
      options: [
        'The password is sent twice over the network after sign in',
        'The cookie is deleted by the browser at once on login',
        'An attacker who planted the id can use it once the user signs in',
        'The user is signed out of every other device they use',
      ],
      answer: 2,
      explanation: 'A new session id at sign in makes an id that someone else planted useless.',
    },
    {
      key: 'auth-modern:p04',
      kind: 'RAPID_FIRE',
      prompt: 'What does multi factor authentication add to a password?',
      options: [
        'A second proof of identity, such as a code',
        'A longer minimum length for every password',
        'A faster redirect right after you sign in',
        'A second copy of the user table for safety',
      ],
      answer: 0,
      explanation:
        'MFA asks for more than one kind of proof, like something you know plus something you have.',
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
      prompt: 'Can anyone holding a normal signed JWT read its payload?',
      options: [
        'No, the signature hides the payload from readers',
        'No, only the holder of the server key can read it',
        'Yes, it is only encoded and not encrypted',
        'Yes, but only if they also know the signing key',
      ],
      answer: 2,
      explanation: 'A signed JWT is only base64 encoded, so you must not put secrets in it.',
    },
  ],
};
