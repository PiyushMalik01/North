import type { SkillQuestionSet } from './types';

export const questions: SkillQuestionSet = {
  skill: 'auth-modern',
  choice: [
    {
      key: 'auth-modern:q01',
      kind: 'QUIZ',
      prompt:
        'Your app uses stateless JWTs that last 7 days. An admin needs to cut off a stolen session right now. What is the real problem?',
      options: [
        'JWTs cannot be signed, so they are always forgeable',
        'Logging out deletes the signing key for everyone',
        'JWTs always expire within a few minutes of being issued',
        'It stays valid until expiry unless a denylist exists',
      ],
      answer: 3,
      explanation:
        'The server does not look anything up for a stateless token, so revoking early needs a denylist or a server-side session.',
    },
    {
      key: 'auth-modern:q02',
      kind: 'QUIZ',
      prompt:
        'A single page app signs users in with the OAuth authorization code flow. What does PKCE protect against?',
      options: [
        'The user password being read in transit over HTTP',
        'An intercepted code being redeemed by someone else',
        'CSRF attacks against your session cookie after sign-in',
        'Refresh tokens expiring before the session should end',
      ],
      answer: 1,
      explanation:
        'PKCE ties the code to a secret only the original client knows, so an intercepted code is useless to an attacker.',
    },
    {
      key: 'auth-modern:q03',
      kind: 'QUIZ',
      prompt: 'Which cookie settings are best for a session id cookie on a normal web app?',
      options: [
        '`Secure` only, so JavaScript can read it when needed',
        '`SameSite=None` and readable by scripts',
        '`HttpOnly; Secure; SameSite=Lax`',
        '`Path=/` and a long expiry',
      ],
      answer: 2,
      explanation:
        'HttpOnly hides it from scripts, Secure keeps it on HTTPS, and SameSite limits cross-site requests.',
    },
    {
      key: 'auth-modern:q04',
      kind: 'QUIZ',
      prompt:
        'A user registers a passkey on your site. What does your server store for that credential?',
      options: [
        'The public key and the credential id',
        'The private key, encrypted with a server secret',
        'A hash of the fingerprint or face scan',
        'A salted hash of a password the user chose',
      ],
      answer: 0,
      explanation:
        'The private key never leaves the user device, so the server only keeps the public key used to verify signatures.',
    },
    {
      key: 'auth-modern:q05',
      kind: 'QUIZ',
      prompt:
        'You hide the Admin link in the UI for normal users. Is the admin area now protected?',
      options: [
        'Yes, because users cannot see where to click to get in',
        'Yes, as long as the route is also not in the sitemap',
        'No, the server must check the role on each request',
        'No, but checking the role once at login is enough',
      ],
      answer: 2,
      explanation:
        'Hiding UI is cosmetic, because anyone can send a request to the route, so authorization has to happen on the server each time.',
    },
    {
      key: 'auth-modern:q06',
      kind: 'QUIZ',
      prompt: 'You are building magic link sign-in. Which design is safest?',
      options: [
        'Put the plain user id in the link and keep it valid forever',
        'Send a random single-use token that expires soon, stored hashed',
        'Reuse the same link for every login to avoid sending more email',
        'Put a long-lived JWT with no expiry in the link and reuse it',
      ],
      answer: 1,
      explanation:
        'A short-lived single-use random token limits the damage if the email or link is exposed, and hashing it protects a leaked database.',
    },
    {
      key: 'auth-modern:q07',
      kind: 'RAPID_FIRE',
      prompt: 'What does OpenID Connect add on top of OAuth 2?',
      options: [
        'An ID token saying who the user is',
        'Passwordless login through email links',
        'Encrypted session cookies for the browser',
        'Built-in rate limiting for login attempts',
      ],
      answer: 0,
      explanation:
        'OAuth handles delegated access, and OIDC adds a standard way to learn the user identity.',
    },
    {
      key: 'auth-modern:q08',
      kind: 'RAPID_FIRE',
      prompt: 'How should you store user passwords if you keep them at all?',
      options: [
        'Encrypted with AES and one shared key',
        'Hashed once with SHA-256',
        'Encoded with base64',
        'A salted hash using argon2 or bcrypt',
      ],
      answer: 3,
      explanation:
        'Slow salted hashes make cracking a leaked database expensive, while fast hashes and reversible encryption do not.',
    },
    {
      key: 'auth-modern:q09',
      kind: 'RAPID_FIRE',
      prompt: 'In a JWT, what does the `sub` claim usually hold?',
      options: [
        'The time the token expires',
        'The subject, such as a user id',
        'The scopes the token is allowed to use',
        'The signature of the token',
      ],
      answer: 1,
      explanation:
        'sub is the registered claim for the subject of the token, normally the user id.',
    },
    {
      key: 'auth-modern:q10',
      kind: 'RAPID_FIRE',
      prompt: 'Which attack does the `SameSite` cookie attribute mainly help against?',
      options: [
        'SQL injection in database queries',
        'Cross-site scripting (XSS)',
        'Distributed denial of service',
        'Cross-site request forgery',
      ],
      answer: 3,
      explanation:
        'SameSite stops the browser sending the cookie on many cross-site requests, which blunts CSRF.',
    },
    {
      key: 'auth-modern:q11',
      kind: 'RAPID_FIRE',
      prompt: 'Why are passkeys resistant to phishing?',
      options: [
        'They are tied to the device name',
        'They expire every hour on the server',
        'They are bound to the site origin',
        'They are tied to the email address',
      ],
      answer: 2,
      explanation:
        'A passkey only signs challenges for the origin it was created for, so a look-alike site gets nothing.',
    },
    {
      key: 'auth-modern:q12',
      kind: 'RAPID_FIRE',
      prompt: 'What does RBAC stand for?',
      options: [
        'Role-Based Access Control',
        'Rule-Based Auth Cookie',
        'Remote Browser Auth Check',
        'Resource Bound Access Credentials',
      ],
      answer: 0,
      explanation: 'RBAC grants permissions through roles that are assigned to users.',
    },
  ],
  reasoning: [
    {
      key: 'auth-modern:r01',
      prompt:
        'A teammate wants to store a JWT in localStorage for a Next.js app because it avoids a session table. Explain the trade-offs of that choice against a server-side session in an HttpOnly cookie, and which you would pick for this app and why.',
      rubric: [
        'Notes that localStorage is readable by any script, so an XSS bug can steal the token, while an HttpOnly cookie cannot be read by scripts.',
        'Explains that stateless JWTs are hard to revoke before expiry, while a server session can be deleted at once.',
        'Mentions that cookies need CSRF protection, for example SameSite or a token.',
        'Acknowledges the real benefit of JWTs, such as no session lookup, and when that matters.',
        'Commits to a recommendation with a reason.',
      ],
    },
    {
      key: 'auth-modern:r02',
      prompt:
        'Users on your app can see an Admin menu only when their role is admin, but a regular user reports opening an admin page by typing the URL. Explain what went wrong, how you would fix it, and how you would stop it happening on future routes.',
      rubric: [
        'Identifies that the role check existed only in the UI, so the route and data endpoints were not protected.',
        'Fixes it with a server-side authorization check on the route and on every related API or action.',
        'Says the role must come from the verified session on the server, never from a value the client sends.',
        'Proposes a central guard, middleware or helper so new routes are denied by default.',
        'Mentions a test that signs in as a normal user and expects a 403 or redirect.',
      ],
    },
  ],
};
