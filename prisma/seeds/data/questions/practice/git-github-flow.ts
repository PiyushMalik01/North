import type { PracticeQuestionSet } from '../types';

export const practice: PracticeQuestionSet = {
  skill: 'git-github-flow',
  choice: [
    {
      key: 'git-github-flow:p01',
      kind: 'QUIZ',
      prompt:
        'You committed on `main` by mistake and have not pushed. You want the commit gone from `main` but your changes kept in the files. Which command does that?',
      options: [
        '`git reset --hard HEAD~1`',
        '`git reset --soft HEAD~1`',
        '`git revert HEAD`',
        '`git stash drop`',
      ],
      answer: 1,
      explanation:
        'A soft reset moves the branch back one commit and leaves the changes staged in your working tree.',
    },
    {
      key: 'git-github-flow:p02',
      kind: 'QUIZ',
      prompt:
        'You ran `git add .` but want to unstage only `a.txt` and keep your edits in it. Which command?',
      options: [
        '`git restore a.txt`',
        '`git rm a.txt`',
        '`git checkout main -- a.txt`',
        '`git restore --staged a.txt`',
      ],
      answer: 3,
      explanation:
        'The --staged flag removes the file from the staging area and leaves the working copy alone.',
    },
    {
      key: 'git-github-flow:p03',
      kind: 'QUIZ',
      prompt:
        'A pull request has a failing check and you push a fix commit to the same branch. What happens to the pull request?',
      options: [
        'You must close the pull request and open a new one for the fix',
        'The checks keep the old result until a reviewer reruns them',
        'It updates by itself and the checks run again on the new commit',
        'The new commit is ignored until the pull request is reopened',
      ],
      answer: 2,
      explanation:
        'A pull request follows its branch, so a new push updates it and triggers fresh checks.',
    },
    {
      key: 'git-github-flow:p04',
      kind: 'RAPID_FIRE',
      prompt: 'Which file lists the patterns of files Git should not track?',
      options: ['`.gitignore`', '`.gitkeep`', '`.gitconfig`', '`.gitmodules`'],
      answer: 0,
      explanation: 'The .gitignore file holds patterns for files Git leaves untracked.',
    },
    {
      key: 'git-github-flow:p05',
      kind: 'RAPID_FIRE',
      prompt: 'Which command shows the line by line changes you have not staged yet?',
      options: ['`git log`', '`git diff`', '`git push`', '`git remote`'],
      answer: 1,
      explanation:
        'git diff compares the working tree with the staging area and prints the changed lines.',
    },
    {
      key: 'git-github-flow:p06',
      kind: 'RAPID_FIRE',
      prompt: 'What does `git pull` do?',
      options: [
        'Uploads your local commits to the remote repository',
        'Only lists the branches on the remote',
        'Fetches new remote commits and merges them in',
        'Deletes the remote branch you are on',
      ],
      answer: 2,
      explanation: 'A pull is a fetch followed by a merge or rebase of the new commits.',
    },
  ],
};
