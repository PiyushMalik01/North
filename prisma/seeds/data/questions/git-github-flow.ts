import type { SkillQuestionSet } from './types';

export const questions: SkillQuestionSet = {
  skill: 'git-github-flow',
  choice: [
    {
      key: 'git-github-flow:q01',
      kind: 'QUIZ',
      prompt:
        'Your feature branch is 3 commits behind `main`, and a teammate has already pulled your branch to help. How do you bring in the latest `main` with the least risk?',
      options: [
        'Run `git rebase main`, then force-push the branch',
        'Run `git merge main`, then push without force',
        'Run `git reset --hard main`, then push the branch',
        'Delete the branch and recreate it from `main`',
      ],
      answer: 1,
      explanation:
        'Merging adds a new commit without rewriting history, so your teammate copy of the branch stays compatible.',
    },
    {
      key: 'git-github-flow:q02',
      kind: 'QUIZ',
      prompt:
        'After a merge you see `<<<<<<< HEAD`, your lines, `=======`, their lines, then `>>>>>>> feature` in a file. What is the correct way to finish?',
      options: [
        'Commit the file as it is, so both versions are kept for review',
        'Delete only the HEAD half and keep the other two markers',
        'Run `git merge --abort` every time a conflict appears',
        'Edit to the intended result, remove markers, then stage it',
      ],
      answer: 3,
      explanation:
        'A conflict is resolved by choosing the final content yourself, removing every marker, and staging the file.',
    },
    {
      key: 'git-github-flow:q03',
      kind: 'QUIZ',
      prompt: 'Which commit message follows Conventional Commits for a bug fix in the login code?',
      options: [
        '`fix(auth): handle an expired token`',
        '`Fixed login bug: handle expired token`',
        '`bugfix - auth: handling expired tokens`',
        '`auth: fixing the expired token thing`',
      ],
      answer: 0,
      explanation:
        'Conventional Commits use a type, an optional scope in parentheses, a colon, then a short description.',
    },
    {
      key: 'git-github-flow:q04',
      kind: 'QUIZ',
      prompt:
        'You want your tests to run on every pull request that targets `main`, before anyone merges. Which GitHub Actions trigger fits?',
      options: [
        '`on: push` limited to the `main` branch',
        '`on: schedule` with a nightly cron entry for main',
        '`on: pull_request` for the `main` branch',
        '`on: workflow_dispatch` started by hand',
      ],
      answer: 2,
      explanation:
        'The `pull_request` event fires when a PR is opened or updated, so checks run before the merge.',
    },
    {
      key: 'git-github-flow:q05',
      kind: 'QUIZ',
      prompt:
        'A teammate opens a 2000-line PR that mixes a refactor, a new feature and some renames. What should they do to get a useful review?',
      options: [
        'Merge it fast because the CI checks are all green',
        'Split it into smaller PRs that each do one thing',
        'Ask reviewers to skim only the files they know',
        'Squash everything into one commit with a long title',
      ],
      answer: 1,
      explanation:
        'Small, single-purpose PRs are easier to review properly and easier to revert if something breaks.',
    },
    {
      key: 'git-github-flow:q06',
      kind: 'QUIZ',
      prompt:
        'You turn on branch protection for `main` with "require pull request approval" and "require status checks". What can no longer happen?',
      options: [
        'A PR with failing tests or no approval merging',
        'Teammates creating their own feature branches',
        'Anyone running `git rebase` on their local copy',
        'Teammates cloning the repository to their machine',
      ],
      answer: 0,
      explanation:
        'Branch protection blocks merges into `main` until the required reviews and checks have passed.',
    },
    {
      key: 'git-github-flow:q07',
      kind: 'RAPID_FIRE',
      prompt: 'Which command copies a remote repository onto your machine for the first time?',
      options: ['`git fork`', '`git pull`', '`git clone`', '`git remote add`'],
      answer: 2,
      explanation: '`git clone` downloads the repository and its history and sets up the remote.',
    },
    {
      key: 'git-github-flow:q08',
      kind: 'RAPID_FIRE',
      prompt: 'Which command downloads new remote commits without changing your working branch?',
      options: ['`git fetch`', '`git pull`', '`git push`', '`git checkout`'],
      answer: 0,
      explanation:
        '`git fetch` updates your remote-tracking branches only, while `git pull` also merges them in.',
    },
    {
      key: 'git-github-flow:q09',
      kind: 'RAPID_FIRE',
      prompt: 'The golden rule of rebasing: never rebase...',
      options: [
        'commits that exist only on your machine',
        'your own branch before its first push',
        'a brand new branch that has no commits yet',
        'commits other people already built on',
      ],
      answer: 3,
      explanation:
        'Rebasing rewrites commits, so anyone who based work on the old ones ends up with diverged history.',
    },
    {
      key: 'git-github-flow:q10',
      kind: 'RAPID_FIRE',
      prompt: 'Which GitHub merge option leaves exactly one new commit on `main` per PR?',
      options: [
        'Create a merge commit',
        'Squash and merge',
        'Rebase and merge',
        'Fast-forward only',
      ],
      answer: 1,
      explanation:
        'Squash and merge collapses all PR commits into a single commit on the base branch.',
    },
    {
      key: 'git-github-flow:q11',
      kind: 'RAPID_FIRE',
      prompt: 'What is the core habit of trunk-based development?',
      options: [
        'Each developer keeps a long-lived personal branch for weeks',
        'Merge to `main` only at the end of each sprint',
        'Push straight to `main` with no checks or review',
        'Merge small changes to `main` often, behind flags',
      ],
      answer: 3,
      explanation:
        'Trunk-based teams integrate small changes frequently so branches stay short-lived and conflicts stay small.',
    },
    {
      key: 'git-github-flow:q12',
      kind: 'RAPID_FIRE',
      prompt: 'Which Conventional Commits type marks a new feature?',
      options: ['`new`', '`add`', '`feat`', '`feature!`'],
      answer: 2,
      explanation: 'The spec defines `feat` for new features and `fix` for bug fixes.',
    },
  ],
  reasoning: [
    {
      key: 'git-github-flow:r01',
      prompt:
        'You open a PR and GitHub says it has conflicts with `main` in a file a teammate also changed. Explain, in your own words, how you would resolve it safely, how you would check the result is correct before pushing, and whether you would use a merge or a rebase here and why.',
      rubric: [
        'Brings main into the branch locally, then edits the conflicted file by hand to the intended final result.',
        'Understands the conflict markers and removes all of them, rather than picking one side blindly.',
        'Verifies the result by running the tests or the app, and reviews the diff before pushing.',
        'Gives a reasoned choice between merge and rebase, mentioning shared history or a rewrite risk.',
        'Considers talking to the teammate when the intent of their change is unclear.',
      ],
    },
    {
      key: 'git-github-flow:r02',
      prompt:
        'A teammate asks you to review their PR. The title is "fix stuff", CI is red, and the diff touches 40 files. Describe what you would do and say, in order, and what would need to be true before you approve it.',
      rubric: [
        'Asks for a clear description and a smaller or split change instead of reviewing a vague 40-file diff.',
        'Treats failing CI as a blocker to resolve before a detailed review or approval.',
        'Gives specific, respectful comments about behaviour and risk, not only style.',
        'States approval conditions such as green checks, tests for new behaviour and resolved comments.',
        'Mentions a follow-up such as branch protection or a PR template so this is caught earlier.',
      ],
    },
  ],
};
