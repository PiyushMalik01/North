import type { DuetItem } from './types';

const JS = 'js-modern';

export const DUET_ITEMS: DuetItem[] = [
  {
    key: 'duet:discount-mutation',
    skill: JS,
    task: 'Return the prices with 10 percent off.',
    a: `function discount(prices) {
  return prices.map((p) => p * 0.9);
}`,
    b: `function discount(prices) {
  for (let i = 0; i < prices.length; i++) {
    prices[i] = prices[i] * 0.9;
  }
  return prices;
}`,
    merge: 'a',
    reasons: [
      'It is faster because map runs native code.',
      'It leaves the array the caller passed in untouched.',
      'It uses fewer lines, and fewer lines mean fewer bugs.',
    ],
    reason: 1,
    explanation:
      'Version b rewrites the caller array in place, so every other piece of code holding that array sees the discounted prices. Version a builds a new array and the original stays as it was.',
  },
  {
    key: 'duet:signup-await',
    skill: JS,
    task: 'Save a new user, then send them the welcome email.',
    a: `async function signUp(input) {
  const user = await db.users.insert(input);
  await sendWelcome(user.email);
  return user;
}`,
    b: `async function signUp(input) {
  const user = db.users.insert(input);
  await sendWelcome(user.email);
  return user;
}`,
    merge: 'a',
    reasons: [
      'insert returns a promise, so without await the user is not saved yet and user.email is undefined.',
      'await on every call makes the function run on a separate thread.',
      'An async function must await each line, otherwise it throws.',
    ],
    reason: 0,
    explanation:
      'Without await, user holds a pending promise, so user.email is undefined and the email goes nowhere. Version a waits for the insert before it reads the saved user.',
  },
  {
    key: 'duet:blocked-lookup',
    skill: JS,
    task: 'Keep only the users whose id is not in the blocked list (assume the list is large).',
    a: `function visible(users, blocked) {
  return users.filter((u) => !blocked.includes(u.id));
}`,
    b: `function visible(users, blocked) {
  const gone = new Set(blocked);
  return users.filter((u) => !gone.has(u.id));
}`,
    merge: 'b',
    reasons: [
      'A Set keeps the ids in sorted order.',
      'includes scans the whole list for every user, so the work grows as users times blocked.',
      'filter should never call a method on another array.',
    ],
    reason: 1,
    explanation:
      'includes walks the blocked array from the start for each user, which gets slow when both lists are large. A Set answers has in roughly constant time, so the work grows with the number of users only.',
  },
  {
    key: 'duet:resize-listener',
    skill: JS,
    task: 'Keep a width value in sync with the window while the panel is open.',
    a: `function watchWidth(setWidth) {
  const onResize = () => setWidth(window.innerWidth);
  window.addEventListener('resize', onResize);
  return () => window.removeEventListener('resize', onResize);
}`,
    b: `function watchWidth(setWidth) {
  window.addEventListener('resize', () => {
    setWidth(window.innerWidth);
  });
}`,
    merge: 'a',
    reasons: [
      'Arrow functions are not allowed inside addEventListener.',
      'Naming the handler makes it run faster.',
      'It returns a way to remove the listener, so closing the panel does not leave one behind.',
    ],
    reason: 2,
    explanation:
      'Version b has no way to remove its listener, so every time the panel opens another one piles up and keeps old state alive. Version a keeps a reference to the handler and returns the cleanup.',
  },
  {
    key: 'duet:total-names',
    skill: JS,
    task: 'Work out the price including tax.',
    a: `function f(a, b) {
  return a + a * b;
}`,
    b: `function priceWithTax(price, taxRate) {
  return price + price * taxRate;
}`,
    merge: 'b',
    reasons: [
      'Longer names are compiled to quicker code.',
      'The names say what each value is, so the next reader does not have to guess.',
      'Two parameters named differently cannot be swapped by mistake.',
    ],
    reason: 1,
    explanation:
      'Both versions give the same number, but f(100, 0.18) tells a reader nothing about which argument is the tax rate. Good names are the cheapest documentation, and they cost nothing at run time.',
  },
  {
    key: 'duet:settings-catch',
    skill: JS,
    task: 'Read the settings file, and use the defaults if the file does not exist.',
    a: `function loadSettings(path) {
  try {
    return JSON.parse(fs.readFileSync(path, 'utf8'));
  } catch {
    return DEFAULTS;
  }
}`,
    b: `function loadSettings(path) {
  try {
    return JSON.parse(fs.readFileSync(path, 'utf8'));
  } catch (err) {
    if (err.code === 'ENOENT') return DEFAULTS;
    throw err;
  }
}`,
    merge: 'b',
    reasons: [
      'A corrupt file or a permission error is hidden and looks like a missing file.',
      'catch without a variable is not valid JavaScript.',
      'Returning inside a catch block skips the finally block.',
    ],
    reason: 0,
    explanation:
      'Version a swallows every error, so a half-written settings file silently turns into the defaults and nobody finds out. Version b only forgives the one case the task names and lets the rest surface.',
  },
  {
    key: 'duet:profiles-parallel',
    skill: JS,
    task: 'Load the profile for each id in the list (assume the API has no rate limit).',
    a: `async function loadAll(ids) {
  const out = [];
  for (const id of ids) {
    out.push(await fetchProfile(id));
  }
  return out;
}`,
    b: `async function loadAll(ids) {
  return Promise.all(ids.map((id) => fetchProfile(id)));
}`,
    merge: 'b',
    reasons: [
      'for...of cannot be used with await.',
      'Promise.all always returns the results in a random order.',
      'The requests do not depend on each other, so they can run together instead of one after another.',
    ],
    reason: 2,
    explanation:
      'Version a waits for each request to finish before it starts the next, so the total time is the sum of all of them. The profiles are independent, so version b starts them together and waits once.',
  },
  {
    key: 'duet:save-foreach',
    skill: JS,
    task: 'Save every item, then log that the work is done.',
    a: `async function saveAll(items) {
  for (const item of items) {
    await save(item);
  }
  console.log('all saved');
}`,
    b: `async function saveAll(items) {
  items.forEach(async (item) => {
    await save(item);
  });
  console.log('all saved');
}`,
    merge: 'a',
    reasons: [
      'forEach ignores the promises its callback returns, so the log runs before the saves finish.',
      'forEach is deprecated in favour of for...of.',
      'An async callback runs twice when it contains await.',
    ],
    reason: 0,
    explanation:
      'forEach calls the async callback and throws away the promise, so saveAll finishes and logs while the saves are still running, and an error in one of them goes unhandled. A for...of loop really waits.',
  },
  {
    key: 'duet:shipping-guards',
    skill: JS,
    task: 'Say how an order ships.',
    a: `function shipping(order) {
  if (order.paid) {
    if (order.address) {
      if (order.weight < 20) {
        return 'courier';
      }
      return 'freight';
    }
  }
  return 'hold';
}`,
    b: `function shipping(order) {
  if (!order.paid || !order.address) return 'hold';
  if (order.weight < 20) return 'courier';
  return 'freight';
}`,
    merge: 'b',
    reasons: [
      'Early returns are faster than nested blocks.',
      'Version a returns the wrong value for heavy orders.',
      'The guard clauses put each rule on its own line, so the main path reads straight down.',
    ],
    reason: 2,
    explanation:
      'Both versions return the same answer for every order. Version b handles the failing cases first and exits, so the reader never has to hold three open conditions in their head.',
  },
  {
    key: 'duet:poll-job',
    skill: JS,
    task: 'Check a job every 5 seconds and show its state until it is done (assume getJob never rejects).',
    a: `function watchJob(id, render) {
  setInterval(async () => {
    render(await getJob(id));
  }, 5000);
}`,
    b: `function watchJob(id, render) {
  const timer = setInterval(async () => {
    const job = await getJob(id);
    render(job);
    if (job.done) clearInterval(timer);
  }, 5000);
}`,
    merge: 'b',
    reasons: [
      'Version a keeps polling forever, even after the job is done.',
      'setInterval cannot take an async function.',
      'Storing the timer in a variable makes it tick more accurately.',
    ],
    reason: 0,
    explanation:
      'The interval in version a is never cleared, so it keeps calling the server for as long as the page lives. Version b keeps the timer id and stops it as soon as the job is done.',
  },
  {
    key: 'duet:clone-config',
    skill: JS,
    task: 'Give a test its own copy of the config that it can change freely.',
    a: `function testConfig(config) {
  const copy = { ...config };
  copy.db.port = 5433;
  return copy;
}`,
    b: `function testConfig(config) {
  const copy = structuredClone(config);
  copy.db.port = 5433;
  return copy;
}`,
    merge: 'b',
    reasons: [
      'structuredClone also copies the nested db object, so the original config is not changed.',
      'The spread operator cannot copy objects with more than one key.',
      'structuredClone is needed because const objects cannot be spread.',
    ],
    reason: 0,
    explanation:
      'Spread only copies the top level, so copy.db is the same object as config.db and the port change leaks into the original. structuredClone copies the nested objects too.',
  },
  {
    key: 'duet:any-admin',
    skill: JS,
    task: 'Tell whether the list has at least one admin.',
    a: `function hasAdmin(users) {
  return users.filter((u) => u.admin).length > 0;
}`,
    b: `function hasAdmin(users) {
  return users.some((u) => u.admin);
}`,
    merge: 'b',
    reasons: [
      'filter returns the wrong answer when there are several admins.',
      'some states the question directly and stops at the first match, while filter builds a whole array to throw away.',
      'some is the only method that works on arrays of objects.',
    ],
    reason: 1,
    explanation:
      'Both return the right answer. Version b says what it means, and it stops at the first admin instead of building a full array only to read its length.',
  },
];
