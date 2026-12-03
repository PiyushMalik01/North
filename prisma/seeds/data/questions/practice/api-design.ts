import type { PracticeQuestionSet } from '../types';

export const practice: PracticeQuestionSet = {
  skill: 'api-design',
  choice: [
    {
      key: 'api-design:p01',
      kind: 'QUIZ',
      prompt:
        'A client wants to change only the phone number of user 5. Which request is the best REST design?',
      options: [
        '`PATCH /users/5` with only the `phone` field',
        '`GET /users/5/update?phone=98765`',
        '`DELETE /users/5`, then `POST /users`',
        '`PUT /users` with only the phone number',
      ],
      answer: 0,
      explanation:
        'PATCH is for a partial update of an existing resource, and GET must never change data.',
    },
    {
      key: 'api-design:p02',
      kind: 'QUIZ',
      prompt:
        'An API returns status 200 with the body `{ "error": "not found" }`. Why is this a poor design?',
      options: [
        'A 200 response is not allowed to carry a JSON body at all',
        'Error messages must always be written as numbers, not text',
        'Tools and clients read the status code, so the failure is hidden',
        'It always uses more bandwidth than a 404 response does',
      ],
      answer: 2,
      explanation:
        'Status codes are how tools and clients tell success from failure, so the status should match the outcome.',
    },
    {
      key: 'api-design:p03',
      kind: 'QUIZ',
      prompt:
        'A mobile app in the wild reads the field `name`, and you want every client to move to `fullName` and then stop sending `name`, without breaking old apps. What is the best plan?',
      options: [
        'Rename `name` now, since users will update the app',
        'Add `fullName` beside `name`, and retire `name` later',
        'Delete `name` and show an error page for old apps',
        'Keep both `name` and `fullName` forever, no plan to remove',
      ],
      answer: 1,
      explanation: 'Additive changes keep old clients working while the new field is adopted.',
    },
    {
      key: 'api-design:p04',
      kind: 'RAPID_FIRE',
      prompt: 'Which status code means the resource was not found?',
      options: ['403', '500', '401', '404'],
      answer: 3,
      explanation: '404 Not Found says the server has no resource at that URL.',
    },
    {
      key: 'api-design:p05',
      kind: 'RAPID_FIRE',
      prompt: 'Which HTTP method is meant only for reading data and must not change it?',
      options: ['`GET`', '`POST`', '`PUT`', '`DELETE`'],
      answer: 0,
      explanation: 'GET is a safe method, so it should only read.',
    },
    {
      key: 'api-design:p06',
      kind: 'RAPID_FIRE',
      prompt: 'What does a status code in the 5xx range mean?',
      options: [
        'The client sent a bad request',
        'The server failed',
        'The request was redirected',
        'The request succeeded',
      ],
      answer: 1,
      explanation: '5xx codes mean something went wrong on the server side.',
    },
  ],
};
