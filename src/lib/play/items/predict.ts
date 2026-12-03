import type { PredictItem, PredictVariant } from './types';

const SKILL = 'js-modern';

type Wrong = [string, string, string];
/** One row per variant: the values for `$0`, `$1` and so on, the real output, three wrong options. */
type Row = [string[], string, Wrong];

/** The template with each `$n` filled in, per row. The real output is always the first option. */
const set = (template: string, rows: Row[]): PredictVariant[] =>
  rows.map(([args, output, wrong]) => ({
    code: template.replace(/\$(\d)/g, (_, i: string) => args[Number(i)]),
    output,
    options: [output, ...wrong],
  }));

/** Rows for the items whose variants all share one template and take no values. */
const raw = (codes: string[], rows: [string, Wrong][]): PredictVariant[] =>
  rows.map(([output, wrong], i) => ({ code: codes[i], output, options: [output, ...wrong] }));

export const PREDICT_ITEMS: PredictItem[] = [
  {
    key: 'predict:closure-var-loop',
    skill: SKILL,
    title: 'Closures in a var loop',
    variants: set(
      "var fns = [];\nfor (var i = 0; i < $0; i++) {\n  fns.push(() => i);\n}\nconsole.log(fns.map((f) => f()).join(','));",
      [
        [['3'], '3,3,3', ['0,1,2', '2,2,2', '0,0,0']],
        [['2'], '2,2', ['0,1', '1,1', '0,0']],
        [['4'], '4,4,4,4', ['0,1,2,3', '3,3,3,3', '0,0,0,0']],
      ]
    ),
    hints: [
      'Count how many variables called i exist.',
      'A function remembers the variable, not the value it had when the function was made.',
      'The functions run after the loop has finished.',
    ],
    explanation:
      'var gives the whole function one single i. Every arrow function reads that same i later, after the loop has ended, so they all see its final value.',
    oneShot: true,
  },
  {
    key: 'predict:closure-counter',
    skill: SKILL,
    title: 'Two counters',
    variants: set(
      'function makeCounter(start) {\n  let n = start;\n  return () => ++n;\n}\nconst a = makeCounter($0);\nconst b = makeCounter($0);\na();\na();\nconsole.log(a(), b());',
      [
        [['0'], '3 1', ['3 3', '1 1', '2 0']],
        [['5'], '8 6', ['8 8', '6 6', '7 5']],
        [['10'], '13 11', ['13 13', '11 11', '12 10']],
      ]
    ),
    hints: [
      'Each call to makeCounter creates its own n.',
      'a and b were made by two separate calls.',
      '++n changes n first and then gives the new value.',
    ],
    explanation:
      'Every call to makeCounter makes a new n, and the returned function keeps its own copy. a runs three times and b runs once, and ++n gives the value after adding one.',
    oneShot: true,
  },
  {
    key: 'predict:var-hoisting-shadow',
    skill: SKILL,
    title: 'A hoisted var inside a function',
    variants: set(
      'var score = $0;\nfunction bump() {\n  score = $1;\n  var score;\n}\nbump();\nconsole.log(score);',
      [
        [['10', '99'], '10', ['99', 'undefined', 'ReferenceError']],
        [['1', '2'], '1', ['2', 'undefined', 'ReferenceError']],
        [['7', '8'], '7', ['8', 'undefined', 'ReferenceError']],
      ]
    ),
    hints: [
      'A var declaration is moved to the top of its function, even when it is written last.',
      'Which score does the assignment inside bump change?',
      'The outer score is never touched.',
    ],
    explanation:
      'The line var score inside bump is hoisted, so bump has its own local score. The assignment changes that local one, and the outer score keeps its first value.',
    oneShot: true,
  },
  {
    key: 'predict:sort-numbers',
    skill: SKILL,
    title: 'sort() on numbers',
    variants: set("const nums = [$0];\nnums.sort();\nconst text = nums.join(',');\nconsole.log(text);", [
      [['9, 1, 10'], '1,10,9', ['1,9,10', '9,1,10', '10,9,1']],
      [['25, 5, 100'], '100,25,5', ['5,25,100', '25,5,100', '100,5,25']],
      [['30, 4, 100, 2'], '100,2,30,4', ['2,4,30,100', '30,4,100,2', '100,30,4,2']],
    ]),
    hints: [
      'sort() with no argument does not know it is sorting numbers.',
      'It turns every item into a string first.',
      'Compare the strings character by character, left to right.',
    ],
    explanation:
      'Without a compare function, sort() turns the items into strings and puts them in dictionary order. So "100" comes before "25", because "1" comes before "2".',
    oneShot: true,
  },
  {
    key: 'predict:loose-equality',
    skill: SKILL,
    title: '== and + on a string and a number',
    variants: set('const a = $0;\nconst b = $1;\nconst same = a == b;\nconst strict = a === b;\nconsole.log(same, strict, a + b);', [
      [["'2'", '2'], 'true false 22', ['true true 4', 'true true 22', 'true false 4']],
      [["'9'", '9'], 'true false 99', ['true true 18', 'true true 99', 'true false 18']],
      [["'12'", '12'], 'true false 1212', ['true true 24', 'true true 1212', 'true false 24']],
    ]),
    hints: [
      '== converts the types before comparing, === does not.',
      'a is a string and b is a number.',
      'With a string on one side, + joins text instead of adding.',
    ],
    explanation:
      '== turns the string into a number first, so the values are equal. === also checks the type, and a string is not a number. The + joins them as text.',
    oneShot: true,
  },
  {
    key: 'predict:typeof-surprises',
    skill: SKILL,
    title: 'What typeof says',
    variants: set('const value = $0;\nconst kind = typeof value;\nconsole.log(kind);', [
      [['null'], 'object', ['null', 'undefined', 'number']],
      [['NaN'], 'number', ['NaN', 'undefined', 'object']],
      [['() => 1'], 'function', ['object', 'Function', 'arrow']],
    ]),
    hints: [
      'typeof gives one of a short fixed list of words, and never the value itself.',
      'null, NaN and a function each follow a rule of their own in typeof.',
      'Think about what kind of thing the value really is inside the engine.',
    ],
    explanation:
      'typeof returns one of a few fixed words. null gives "object" because of an old mistake that was never fixed, NaN is a special number, and a function has its own word.',
    oneShot: true,
  },
  {
    key: 'predict:float-sum',
    skill: SKILL,
    title: 'Adding decimals',
    variants: set('const a = $0;\nconst b = $1;\nconst sum = a + b;\nconsole.log(sum);', [
      [['0.1', '0.2'], '0.30000000000000004', ['0.3', '0.10.2', '0.2999999999999999']],
      [['0.7', '0.1'], '0.7999999999999999', ['0.8', '0.70.1', '0.8000000000000002']],
      [['1.1', '2.2'], '3.3000000000000003', ['3.3', '1.12.2', '3.2999999999999994']],
    ]),
    hints: [
      'Numbers are stored in binary, not in tens.',
      'Most decimals cannot be stored exactly.',
      'The tiny stored error shows up when the sum is printed in full.',
    ],
    explanation:
      'JavaScript stores decimals in binary, and most of them cannot be stored exactly. The small errors add up, and console.log prints the number in full.',
    oneShot: true,
  },
  {
    key: 'predict:this-detached',
    skill: SKILL,
    title: 'A method taken off its object',
    variants: set(
      "const user = {\n  label: '$0',\n  hello() {\n    return this && this.label;\n  },\n};\nconst f = user.hello;\nconsole.log(user.hello(), f());",
      [
        [['Asha'], 'Asha undefined', ['Asha Asha', 'undefined undefined', 'Asha null']],
        [['Ravi'], 'Ravi undefined', ['Ravi Ravi', 'undefined undefined', 'Ravi null']],
        [['Meera'], 'Meera undefined', ['Meera Meera', 'undefined undefined', 'Meera null']],
      ]
    ),
    hints: [
      'this is decided by how a function is called, not where it is written.',
      'user.hello() has user in front of the dot. f() has nothing in front.',
      'Without an object in front, this is not user.',
    ],
    explanation:
      'In user.hello() the object before the dot becomes this. In f() there is no object, so this is the global object in a plain script, which has no label. In strict mode this would be undefined, and the line would print the same result here.',
    oneShot: true,
  },
  {
    key: 'predict:spread-shallow',
    skill: SKILL,
    title: 'Spread makes a shallow copy',
    variants: set(
      "const a = { tags: [$0], n: $1 };\nconst b = { ...a };\nb.tags.push('x');\nb.n = $2;\nconsole.log(a.tags.length, a.n);",
      [
        [["'a'", '1', '2'], '2 1', ['1 1', '2 2', '1 2']],
        [["'a', 'b'", '4', '8'], '3 4', ['2 4', '3 8', '2 8']],
        [["'a', 'b', 'c'", '7', '0'], '4 7', ['3 7', '4 0', '3 0']],
      ]
    ),
    hints: [
      'Spread copies the top level of the object only.',
      'A number is copied by value. An array is copied by reference.',
      'a.tags and b.tags are the same array.',
    ],
    explanation:
      'The spread copies each property once. The number is a separate copy, but both objects point to the same tags array, so a push through b shows up in a.',
    oneShot: true,
  },
  {
    key: 'predict:map-vs-foreach',
    skill: SKILL,
    title: 'map and forEach results',
    variants: set(
      "const nums = [$0];\nconst doubled = nums.map((n) => n * 2);\nconst result = nums.forEach((n) => n * 2);\nconst text = doubled.join(',');\nconsole.log(text, result);",
      [
        [['1, 2, 3'], '2,4,6 undefined', ['2,4,6 [ 2, 4, 6 ]', '2,4,6 [ 1, 2, 3 ]', '2,4,6 3']],
        [['5, 10'], '10,20 undefined', ['10,20 [ 10, 20 ]', '10,20 [ 5, 10 ]', '10,20 2']],
        [['4, 0, 8, 1'], '8,0,16,2 undefined', ['8,0,16,2 [ 8, 0, 16, 2 ]', '8,0,16,2 [ 4, 0, 8, 1 ]', '8,0,16,2 4']],
      ]
    ),
    hints: [
      'One of the two methods builds a new array. The other does not.',
      'Look at what each method gives back.',
      'forEach always gives back the same thing, whatever the callback returns.',
    ],
    explanation:
      'map returns a new array made of the callback results. forEach only runs the callback and returns undefined.',
    oneShot: true,
  },
  {
    key: 'predict:async-order',
    skill: SKILL,
    title: 'Timer, promise and plain code',
    variants: raw(
      [
        "console.log('A');\nsetTimeout(() => console.log('B'), 0);\nPromise.resolve().then(() => console.log('C'));\nconsole.log('D');",
        "console.log('one');\nsetTimeout(() => console.log('two'), 0);\nPromise.resolve().then(() => console.log('three'));\nconsole.log('four');",
        "console.log('x');\nsetTimeout(() => console.log('y'), 0);\nqueueMicrotask(() => console.log('z'));\nconsole.log('w');",
      ],
      [
        ['A\nD\nC\nB', ['A\nB\nC\nD', 'A\nD\nB\nC', 'A\nC\nD\nB']],
        ['one\nfour\nthree\ntwo', ['one\ntwo\nthree\nfour', 'one\nfour\ntwo\nthree', 'one\nthree\nfour\ntwo']],
        ['x\nw\nz\ny', ['x\ny\nz\nw', 'x\nw\ny\nz', 'x\nz\nw\ny']],
      ]
    ),
    hints: [
      'Some callbacks must wait until the plain code has finished.',
      'Promise callbacks and timer callbacks wait in different queues.',
      'The two queues are not emptied equally often.',
    ],
    explanation:
      'The plain code runs first. Then the promise callbacks run, and the timer callback runs last, because timers wait for the next turn of the event loop.',
    oneShot: false,
  },
  {
    key: 'predict:default-params',
    skill: SKILL,
    title: 'Default parameters',
    variants: set(
      "function greet(name = '$0', mark = name.length) {\n  return name + mark;\n}\nconst a = greet(undefined);\nconst b = greet(null, 1);\nconsole.log(a, b);",
      [
        [['Asha'], 'Asha4 1', ['Asha4 null1', 'Asha4 Asha1', 'Asha0 1']],
        [['Ravi'], 'Ravi4 1', ['Ravi4 null1', 'Ravi4 Ravi1', 'Ravi0 1']],
        [['Meera'], 'Meera5 1', ['Meera5 null1', 'Meera5 Meera1', 'Meera0 1']],
      ]
    ),
    hints: [
      'A default is used only for one particular value.',
      'greet(undefined) uses the defaults. greet(null, 1) does not.',
      'Inside greet(null, 1), what is null + 1 when no text is involved?',
    ],
    explanation:
      'A default applies only when the argument is undefined. null counts as a value, so it is kept. Then null + 1 adds numbers, and null counts as 0, so the result is 1.',
    oneShot: true,
  },
  {
    key: 'predict:destructuring-defaults',
    skill: SKILL,
    title: 'Destructuring with a skip and a rest',
    variants: set('const list = [$1];\nconst [a, , b = $0, ...rest] = list;\nconst count = rest.length;\nconsole.log(a, b, count);', [
      [['9', '1, 2, undefined, 4, 5'], '1 9 2', ['1 2 2', '1 undefined 2', '1 9 3']],
      [['9', '1, 2, 3, 4'], '1 3 1', ['1 2 1', '1 9 1', '1 3 2']],
      [['9', '7, 8'], '7 9 0', ['7 8 0', '7 undefined 0', '8 9 0']],
    ]),
    hints: [
      'The empty slot between the commas skips one item.',
      'The default is used only when the item is missing or undefined.',
      'The rest part collects everything after the third item.',
    ],
    explanation:
      'The first name takes item 0, the empty slot skips item 1, and b takes item 2 or its default of 9. The rest array holds whatever is left after that.',
    oneShot: true,
  },
  {
    key: 'predict:optional-chaining',
    skill: SKILL,
    title: 'Optional chaining and ??',
    variants: set(
      "const cfg = { server: { port: $0 }, tags: [] };\nconsole.log(\n  cfg.server?.port ?? 3000,\n  cfg.db?.port ?? 3000,\n  cfg.tags?.[0] ?? 'none'\n);",
      [
        [['0'], '0 3000 none', ['3000 3000 none', '0 undefined none', '0 3000 undefined']],
        [['null'], '3000 3000 none', ['null 3000 none', 'null undefined none', '3000 3000 undefined']],
        [['8080'], '8080 3000 none', ['8080 undefined none', '3000 3000 none', '8080 3000 undefined']],
      ]
    ),
    hints: [
      '?. stops and gives undefined when the thing before it is missing.',
      '?? replaces only null and undefined.',
      'Zero is a real value, not a missing one.',
    ],
    explanation:
      'cfg.db is missing, so ?. gives undefined and ?? supplies 3000. The ?? operator replaces only null and undefined, so a port of 0 is kept and null is replaced.',
    oneShot: true,
  },
  {
    key: 'predict:array-holes',
    skill: SKILL,
    title: 'Writing past the end of an array',
    variants: set("const arr = [1, 2, 3];\narr[$0] = 9;\nconst size = arr.length;\nconst text = arr.join(',');\nconsole.log(size, text);", [
      [['5'], '6 1,2,3,,,9', ['4 1,2,3,9', '6 1,2,3,undefined,undefined,9', '6 1,2,3,0,0,9']],
      [['3'], '4 1,2,3,9', ['3 1,2,9', '3 1,2,3', '4 9,1,2,3']],
      [['4'], '5 1,2,3,,9', ['5 1,2,3,undefined,9', '4 1,2,3,9', '5 1,2,3,0,9']],
    ]),
    hints: [
      'Setting an index past the end makes the array longer.',
      'The length is always the highest index plus one.',
      'join() prints an empty slot as nothing at all.',
    ],
    explanation:
      'Writing to an index past the end grows the array, and the skipped slots stay empty. The length is the last index plus one, and join() prints empty slots as empty text.',
    oneShot: true,
  },
  {
    key: 'predict:string-methods',
    skill: SKILL,
    title: 'slice, substring and indexOf',
    variants: set("const s = '$0';\nconst end = s.slice(-3);\nconst middle = s.substring(1, 3);\nconst at = s.indexOf('$1');\nconsole.log(end, middle, at);", [
      [['javascript', 's'], 'ipt av 4', ['jav av 4', 'ipt ava 4', 'ipt av 5']],
      [['learning', 'n'], 'ing ea 4', ['lea ea 4', 'ing ear 4', 'ing ea 5']],
      [['student', 't'], 'ent tu 1', ['stu tu 1', 'ent tud 1', 'ent tu 2']],
    ]),
    hints: [
      'A negative number in slice counts from the end.',
      'substring(1, 3) includes index 1 and stops before index 3.',
      'Counting starts at 0, and indexOf gives the first match.',
    ],
    explanation:
      'slice(-3) takes the last three characters. substring(1, 3) takes the characters at index 1 and 2. indexOf gives the position of the first match, counting from 0.',
    oneShot: true,
  },
  {
    key: 'predict:replace-vs-replaceall',
    skill: SKILL,
    title: 'replace and replaceAll',
    variants: set("const s = '$0';\nconst first = s.replace('$1', '-');\nconst all = s.replaceAll('$1', '-');\nconsole.log(first, all);", [
      [['a.b.c', '.'], 'a-b.c a-b-c', ['a-b-c a-b-c', 'a-b.c a-b.c', 'a-b-c a-b.c']],
      [['x1x1x', 'x'], '-1x1x -1-1-', ['-1-1- -1-1-', '-1x1x -1x1x', '-1-1- -1x1x']],
      [['ha ha ha', 'ha'], '- ha ha - - -', ['- - - - - -', '- ha ha - ha ha', '- - - - ha ha']],
    ]),
    hints: [
      'The two methods differ in how many matches they change.',
      'A plain string is searched as plain text, not as a pattern.',
      'One of them stops after the first match.',
    ],
    explanation:
      'replace with a plain string changes only the first match, and replaceAll changes every match. The dot is plain text here, not a pattern.',
    oneShot: true,
  },
  {
    key: 'predict:nan-search',
    skill: SKILL,
    title: 'Looking for NaN',
    variants: set(
      'const list = [$0];\nconst a = list.indexOf(NaN);\nconst b = list.includes(NaN);\nconst c = list.findIndex(Number.isNaN);\nconsole.log(a, b, c);',
      [
        [['1, NaN, 3'], '-1 true 1', ['1 true 1', '-1 false -1', '1 true -1']],
        [['NaN'], '-1 true 0', ['0 true 0', '-1 false -1', '0 true -1']],
        [['5, 6, 7, NaN'], '-1 true 3', ['3 true 3', '-1 false -1', '3 true -1']],
      ]
    ),
    hints: [
      'NaN is the one value that is not equal to itself.',
      'indexOf compares with ===.',
      'includes uses a different rule for comparing.',
    ],
    explanation:
      'indexOf uses ===, and NaN === NaN is false, so it never finds NaN. includes and findIndex with Number.isNaN do find it.',
    oneShot: true,
  },
  {
    key: 'predict:parseint-map',
    skill: SKILL,
    title: 'map with parseInt',
    variants: set("const parts = [$0];\nconst numbers = parts.map(parseInt);\nconst text = numbers.join(',');\nconsole.log(text);", [
      [["'1', '2', '3'"], '1,NaN,NaN', ['1,2,3', '1,2,NaN', 'NaN,NaN,NaN']],
      [["'10', '10', '10'"], '10,NaN,2', ['10,10,10', '10,NaN,NaN', '10,1,2']],
      [["'11', '12', '13'"], '11,NaN,1', ['11,12,13', '11,NaN,NaN', 'NaN,NaN,NaN']],
    ]),
    hints: [
      'map gives its callback more than one argument.',
      'parseInt takes a second argument too.',
      'The second argument of parseInt is the base, and map passes the index there.',
    ],
    explanation:
      'map calls parseInt(item, index, array), so the index becomes the base. Base 0 means ordinary decimal and base 1 is not allowed. Base 2 accepts only the digits 0 and 1, and parseInt reads digits until one the base does not allow, so "13" gives 1.',
    oneShot: true,
  },
  {
    key: 'predict:object-key-order',
    skill: SKILL,
    title: 'Order of object keys',
    variants: set("const o = { x: 1, $0: 2, y: 3, $1: 4 };\nconst keys = Object.keys(o);\nconst text = keys.join(',');\nconsole.log(text);", [
      [['9', '3'], '3,9,x,y', ['x,9,y,3', '9,3,x,y', 'x,y,3,9']],
      [['20', '100'], '20,100,x,y', ['x,20,y,100', '100,20,x,y', 'x,y,20,100']],
      [['5', '1'], '1,5,x,y', ['x,5,y,1', '5,1,x,y', 'x,y,5,1']],
    ]),
    hints: [
      'Not every key is a name. Some are whole numbers.',
      'Whole-number keys are handled first.',
      'They come out from the smallest to the largest, then the names in the order they were written.',
    ],
    explanation:
      'Object keys that are whole numbers always come first, in rising order. The other keys follow in the order they were added.',
    oneShot: true,
  },
  {
    key: 'predict:await-order',
    skill: SKILL,
    title: 'What happens at await',
    variants: raw(
      [
        "async function main() {\n  console.log('A');\n  await null;\n  console.log('B');\n}\nmain();\nconsole.log('C');",
        "async function main() {\n  console.log('one');\n  await null;\n  console.log('three');\n}\nmain();\nconsole.log('two');",
        "async function main() {\n  console.log('x');\n  await Promise.resolve();\n  console.log('z');\n}\nmain();\nconsole.log('y');",
      ],
      [
        ['A\nC\nB', ['A\nB\nC', 'C\nA\nB', 'A\nC']],
        ['one\ntwo\nthree', ['one\nthree\ntwo', 'two\none\nthree', 'one\ntwo']],
        ['x\ny\nz', ['x\nz\ny', 'y\nx\nz', 'x\ny']],
      ]
    ),
    hints: [
      'An async function runs like a normal function until its first await.',
      'Ask what await does to the function that is running.',
      'Think about who gets to carry on while the async function waits.',
    ],
    explanation:
      'The async function runs normally up to the await and then pauses. The code after the call runs next, and the rest of the async function runs after that.',
    oneShot: false,
  },
  {
    key: 'predict:switch-fallthrough',
    skill: SKILL,
    title: 'switch without break',
    variants: set(
      "function label(n) {\n  let out = '';\n  switch (n) {\n    case 1: out += 'a';\n    case 2: out += 'b'; break;\n    case 3: out += 'c';\n    default: out += 'd';\n  }\n  return out;\n}\nconsole.log(label($0));",
      [
        [['1'], 'ab', ['a', 'abcd', 'abc']],
        [['3'], 'cd', ['c', 'd', 'abcd']],
        [['7'], 'd', ['', 'abcd', 'cd']],
      ]
    ),
    hints: [
      'switch jumps to the matching case and then keeps running downward.',
      'Only break stops it.',
      'default is just another case at the bottom.',
    ],
    explanation:
      'After a case matches, the code continues into the next case until it reaches a break or the end. That is why case 1 also runs case 2, and case 3 also runs default.',
    oneShot: true,
  },
  {
    key: 'predict:number-conversion',
    skill: SKILL,
    title: 'Three ways to make a number',
    variants: set("const text = '$0';\nconst a = Number(text);\nconst b = parseInt(text);\nconst c = +text;\nconsole.log(a, b, c);", [
      [['42px'], 'NaN 42 NaN', ['42 42 42', 'NaN NaN NaN', '42 42 NaN']],
      [[''], '0 NaN 0', ['NaN NaN NaN', '0 0 0', 'NaN 0 0']],
      [['3.9'], '3.9 3 3.9', ['3.9 3.9 3.9', '3 3 3', '4 4 4']],
    ]),
    hints: [
      'Number and the unary plus follow the same strict rule.',
      'parseInt reads from the left and stops at the first character it cannot use.',
      'parseInt reads whole numbers only, and an empty string has nothing to read.',
    ],
    explanation:
      'Number and + convert the whole string, and give NaN if any part is not a number. An empty string becomes 0. parseInt reads digits from the left, keeps only the whole part, and gives NaN when there is nothing to read.',
    oneShot: true,
  },
  {
    key: 'predict:truthy-count',
    skill: SKILL,
    title: 'Counting truthy values',
    variants: set('const items = [$0];\nconst truthy = items.filter(Boolean);\nconst count = truthy.length;\nconsole.log(count);', [
      [["0, '0', [], {}, '', null"], '3', ['1', '2', '4']],
      [["NaN, 'false', -1, ' ', undefined, 0.1"], '4', ['2', '3', '5']],
      [["[], [], '', 0, null"], '2', ['0', '3', '4']],
    ]),
    hints: [
      'Only a short fixed list of values count as false.',
      'The false ones are false, 0, an empty string, null, undefined and NaN.',
      'Everything else is true, including text like "0" and empty arrays.',
    ],
    explanation:
      'filter(Boolean) keeps the truthy values. Only false, 0, an empty string, null, undefined and NaN are falsy. A string such as "0" or an empty array or object is truthy.',
    oneShot: true,
  },
  {
    key: 'predict:splice-mutates',
    skill: SKILL,
    title: 'splice changes the array',
    variants: set("const a = [$0];\nconst b = a.splice(1, 2);\nconst left = a.join(',');\nconst removed = b.join(',');\nconsole.log(left, removed);", [
      [['1, 2, 3, 4, 5'], '1,4,5 2,3', ['1,2,3,4,5 2,3', '1,3,4,5 2', '2,3 1,4,5']],
      [['10, 20, 30, 40'], '10,40 20,30', ['10,20,30,40 20,30', '10,30,40 20', '20,30 10,40']],
      [['5, 6, 7'], '5 6,7', ['5,6,7 6,7', '5,7 6', '6,7 5']],
    ]),
    hints: [
      'splice(1, 2) means: start at index 1 and remove 2 items.',
      'The removed items are what splice returns.',
      'The original array is changed.',
    ],
    explanation:
      'splice(1, 2) removes two items starting at index 1 and returns them. The original array a keeps only the items that were not removed.',
    oneShot: true,
  },
  {
    key: 'predict:references-and-copies',
    skill: SKILL,
    title: 'Same object or a copy',
    variants: set(
      'const a = { v: $0 };\nconst b = a;\nb.v++;\nconst c = { ...a };\nc.v++;\nconsole.log(a.v, b.v, c.v, a === b, a === c);',
      [
        [['5'], '6 6 7 true false', ['7 7 7 true true', '5 6 6 false false', '6 6 6 false true']],
        [['0'], '1 1 2 true false', ['2 2 2 true true', '0 1 1 false false', '1 1 1 false true']],
        [['99'], '100 100 101 true false', ['101 101 101 true true', '99 100 100 false false', '100 100 100 false true']],
      ]
    ),
    hints: [
      'b = a does not make a new object.',
      'The spread in c makes a brand new object.',
      'a and b are two names for one object. c is separate.',
    ],
    explanation:
      'b = a gives a second name to the same object, so b.v++ changes a too. The spread makes c a new object, so c.v++ leaves a alone.',
    oneShot: true,
  },
  {
    key: 'predict:const-object',
    skill: SKILL,
    title: 'const and push',
    variants: set(
      'const list = [$0];\nlist.push(4);\ntry {\n  list = [];\n} catch (e) {\n  console.log(e.name);\n}\nconsole.log(list.length);',
      [
        [['1, 2, 3'], 'TypeError\n4', ['4', 'ReferenceError\n4', 'TypeError\n3']],
        [['9'], 'TypeError\n2', ['2', 'ReferenceError\n2', 'TypeError\n1']],
        [['7, 8'], 'TypeError\n3', ['3', 'ReferenceError\n3', 'TypeError\n2']],
      ]
    ),
    hints: [
      'const stops the name from pointing at something else.',
      'It does not stop the thing from changing inside.',
      'Assigning to a const name is an error of a certain type.',
    ],
    explanation:
      'const fixes the name to one array, but the array itself can still change, so push works. Assigning a new array to the name throws a TypeError.',
    oneShot: false,
  },
  {
    key: 'predict:plus-order',
    skill: SKILL,
    title: 'Order of + with text',
    variants: set("const a = '$0';\nconst x = $1;\nconst y = $2;\nconsole.log(a + x + y, x + y + a);", [
      [['3', '1', '2'], '312 33', ['6 6', '312 312', '33 33']],
      [['a', '4', '5'], 'a45 9a', ['a9 9a', 'a45 a45', '9a 9a']],
      [['', '10', '20'], '1020 30', ['30 30', '1020 1020', '30 1020']],
    ]),
    hints: [
      '+ works from left to right, one pair at a time.',
      'Once one side is text, the result is text.',
      'Two numbers added before any text shows up are added as numbers.',
    ],
    explanation:
      'The + works from left to right. If the left part is already text, each number is joined as text. If two numbers come first, they are added before the text is reached.',
    oneShot: true,
  },
  {
    key: 'predict:fill-shared-array',
    skill: SKILL,
    title: 'Array.fill with an array',
    variants: set(
      "const grid = Array($0).fill([]);\ngrid[0].push('x');\nconst lengths = grid.map((row) => row.length);\nconsole.log(lengths.join(','));",
      [
        [['3'], '1,1,1', ['1,0,0', '0,0,0', '3,0,0']],
        [['2'], '1,1', ['1,0', '0,0', '2,0']],
        [['4'], '1,1,1,1', ['1,0,0,0', '0,0,0,0', '4,0,0,0']],
      ]
    ),
    hints: [
      'fill is given one value, and it is evaluated only once.',
      'The same value is put into every slot.',
      'An array is a value you can point to from many places.',
    ],
    explanation:
      'fill puts the same array object into every slot. So every row is the one array, and a push through grid[0] shows up in all of them.',
    oneShot: true,
  },
  {
    key: 'predict:let-var-timeout',
    skill: SKILL,
    title: 'Timers in a loop',
    variants: set('for ($0 i = 0; i < $1; i++) {\n  setTimeout(() => console.log(i), 0);\n}', [
      [['let', '3'], '0\n1\n2', ['3\n3\n3', '0\n0\n0', '1\n2\n3']],
      [['var', '3'], '3\n3\n3', ['0\n1\n2', '0\n0\n0', '2\n2\n2']],
      [['var', '2'], '2\n2', ['0\n1', '1\n1', '0\n0']],
    ]),
    hints: [
      'The callbacks run after the loop has finished.',
      'let makes a fresh variable for every turn of the loop.',
      'var shares one variable across all turns.',
    ],
    explanation:
      'The timer callbacks run after the loop is done. With let, each turn has its own i, so each callback prints its own number. With var there is one shared i, which ends at the limit.',
    oneShot: false,
  },
];
