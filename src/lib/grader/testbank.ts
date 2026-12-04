/**
 * SERVER-ONLY test bank for coding challenges.
 *
 * Never import this from a client component: it contains hidden test cases and
 * their expected outputs, which must not reach the browser. Client code should use
 * the sanitised view from ./index (listChallengesPublic / getChallengePublic).
 *
 * Every challenge is standard input in, standard output out. Each starter is a
 * complete program: the learner fills in the one function, and the code below
 * the marker reads the input and prints the result.
 */
import type { CodingChallenge } from './types';
import extra from './bank-extra.json';

const SUM_PROMPT =
  'Fill in the function in the starter code so it returns the sum of a list of integers. An empty list sums to 0.\n\n' +
  'Input: the first number is n, the count of integers, followed by n integers, separated by spaces or newlines.\n' +
  'Output: the sum, on one line.';

const REVERSE_PROMPT =
  'Fill in the function in the starter code so it returns the text reversed.\n\n' +
  'Input: one line of text, which may be empty.\n' +
  'Output: that line reversed, on one line.';

const VOWELS_PROMPT =
  'Fill in the function in the starter code so it returns how many vowels (a, e, i, o, u, in either case) the text contains.\n\n' +
  'Input: one line of text, which may be empty.\n' +
  'Output: the count, on one line.';

// Keep the first test of every challenge a sample: it is the one whose compile output is shown.
const AUTHORED: CodingChallenge[] = [
  {
    id: 'sum-array',
    title: 'Sum a list',
    prompt: SUM_PROMPT,
    skill: 'js-modern',
    xp: 120,
    timeoutMs: 3000,
    starters: {
      javascript: `function sumArray(nums) {
  // return the total of nums
}

// Reads the input and prints the result. You do not need to change anything below.
const tokens = require('fs').readFileSync(0, 'utf8').split(/\\s+/).filter(Boolean).map(Number);
console.log(sumArray(tokens.slice(1, 1 + tokens[0])));
`,
      python: `def sum_array(nums):
    # return the total of nums
    pass


# Reads the input and prints the result. You do not need to change anything below.
import sys

tokens = list(map(int, sys.stdin.read().split()))
print(sum_array(tokens[1:1 + tokens[0]]))
`,
      java: `import java.util.Scanner;

public class Main {
    static long sumArray(int[] nums) {
        // return the total of nums
        return 0;
    }

    // Reads the input and prints the result. You do not need to change anything below.
    public static void main(String[] args) {
        Scanner in = new Scanner(System.in);
        int n = in.nextInt();
        int[] nums = new int[n];
        for (int i = 0; i < n; i++) nums[i] = in.nextInt();
        System.out.println(sumArray(nums));
    }
}
`,
      c: `#include <stdio.h>

long long sum_array(const int *nums, int n) {
    // return the total of the n integers in nums
    return 0;
}

// Reads the input and prints the result. You do not need to change anything below.
int main(void) {
    int n = 0;
    if (scanf("%d", &n) != 1) n = 0;
    int nums[1000];
    for (int i = 0; i < n; i++) scanf("%d", &nums[i]);
    printf("%lld\\n", sum_array(nums, n));
    return 0;
}
`,
      cpp: `#include <iostream>
#include <vector>

long long sumArray(const std::vector<int>& nums) {
    // return the total of nums
    return 0;
}

// Reads the input and prints the result. You do not need to change anything below.
int main() {
    int n = 0;
    std::cin >> n;
    std::vector<int> nums(n);
    for (int& x : nums) std::cin >> x;
    std::cout << sumArray(nums) << "\\n";
    return 0;
}
`,
    },
    tests: [
      { name: 'basic', stdin: '4\n1 2 3 4\n', expected: '10', sample: true },
      { name: 'empty', stdin: '0\n\n', expected: '0', sample: true },
      { name: 'negatives', stdin: '3\n10 -3 7\n', expected: '14' },
      { name: 'single', stdin: '1\n42\n', expected: '42' },
      { name: 'large', stdin: '3\n1000000 2000000 3000000\n', expected: '6000000' },
    ],
  },
  {
    id: 'reverse-string',
    title: 'Reverse a string',
    prompt: REVERSE_PROMPT,
    skill: 'js-modern',
    xp: 100,
    timeoutMs: 3000,
    starters: {
      javascript: `function reverseString(s) {
  // return s reversed
}

// Reads the input and prints the result. You do not need to change anything below.
const line = require('fs').readFileSync(0, 'utf8').split('\\n')[0].replace(/\\r$/, '');
console.log(reverseString(line));
`,
      python: `def reverse_string(s):
    # return s reversed
    pass


# Reads the input and prints the result. You do not need to change anything below.
import sys

line = sys.stdin.readline().rstrip('\\r\\n')
print(reverse_string(line))
`,
      java: `import java.util.Scanner;

public class Main {
    static String reverseString(String s) {
        // return s reversed
        return "";
    }

    // Reads the input and prints the result. You do not need to change anything below.
    public static void main(String[] args) {
        Scanner in = new Scanner(System.in);
        String line = in.hasNextLine() ? in.nextLine() : "";
        System.out.println(reverseString(line));
    }
}
`,
      c: `#include <stdio.h>
#include <string.h>

void reverse_string(const char *s, char *out) {
    // write s reversed into out (out is large enough)
    out[0] = '\\0';
}

// Reads the input and prints the result. You do not need to change anything below.
int main(void) {
    char line[1024] = "";
    char out[1024] = "";
    if (fgets(line, sizeof line, stdin)) line[strcspn(line, "\\r\\n")] = '\\0';
    reverse_string(line, out);
    printf("%s\\n", out);
    return 0;
}
`,
      cpp: `#include <iostream>
#include <string>

std::string reverseString(const std::string& s) {
    // return s reversed
    return "";
}

// Reads the input and prints the result. You do not need to change anything below.
int main() {
    std::string line;
    std::getline(std::cin, line);
    if (!line.empty() && line.back() == '\\r') line.pop_back();
    std::cout << reverseString(line) << "\\n";
    return 0;
}
`,
    },
    tests: [
      { name: 'word', stdin: 'hello\n', expected: 'olleh', sample: true },
      { name: 'empty', stdin: '\n', expected: '', sample: true },
      { name: 'single', stdin: 'a\n', expected: 'a' },
      { name: 'palindrome', stdin: 'racecar\n', expected: 'racecar' },
      { name: 'spaces', stdin: 'a b c\n', expected: 'c b a' },
    ],
  },
  {
    id: 'count-vowels',
    title: 'Count the vowels',
    prompt: VOWELS_PROMPT,
    skill: 'js-modern',
    xp: 110,
    timeoutMs: 3000,
    starters: {
      javascript: `function countVowels(s) {
  // return how many vowels s contains
}

// Reads the input and prints the result. You do not need to change anything below.
const line = require('fs').readFileSync(0, 'utf8').split('\\n')[0].replace(/\\r$/, '');
console.log(countVowels(line));
`,
      python: `def count_vowels(s):
    # return how many vowels s contains
    pass


# Reads the input and prints the result. You do not need to change anything below.
import sys

line = sys.stdin.readline().rstrip('\\r\\n')
print(count_vowels(line))
`,
      java: `import java.util.Scanner;

public class Main {
    static int countVowels(String s) {
        // return how many vowels s contains
        return 0;
    }

    // Reads the input and prints the result. You do not need to change anything below.
    public static void main(String[] args) {
        Scanner in = new Scanner(System.in);
        String line = in.hasNextLine() ? in.nextLine() : "";
        System.out.println(countVowels(line));
    }
}
`,
      c: `#include <stdio.h>
#include <string.h>

int count_vowels(const char *s) {
    // return how many vowels s contains
    return 0;
}

// Reads the input and prints the result. You do not need to change anything below.
int main(void) {
    char line[1024] = "";
    if (fgets(line, sizeof line, stdin)) line[strcspn(line, "\\r\\n")] = '\\0';
    printf("%d\\n", count_vowels(line));
    return 0;
}
`,
      cpp: `#include <iostream>
#include <string>

int countVowels(const std::string& s) {
    // return how many vowels s contains
    return 0;
}

// Reads the input and prints the result. You do not need to change anything below.
int main() {
    std::string line;
    std::getline(std::cin, line);
    if (!line.empty() && line.back() == '\\r') line.pop_back();
    std::cout << countVowels(line) << "\\n";
    return 0;
}
`,
    },
    tests: [
      { name: 'basic', stdin: 'hello\n', expected: '2', sample: true },
      { name: 'none', stdin: 'xyz\n', expected: '0', sample: true },
      { name: 'uppercase', stdin: 'AEIOU\n', expected: '5' },
      { name: 'mixed', stdin: 'North Star\n', expected: '2' },
      { name: 'empty', stdin: '\n', expected: '0' },
    ],
  },
];

export function findChallenge(id: string): CodingChallenge | undefined {
  return CHALLENGES.find((c) => c.id === id);
}

/**
 * Challenges for more skills, across the web and Python and Data Science trees.
 * Each one was solved in every language it offers and run against every test
 * on Piston before it went in; the runner test re-checks them in CI.
 */
const MORE = extra as CodingChallenge[];

export const CHALLENGES: CodingChallenge[] = [...AUTHORED, ...MORE];
