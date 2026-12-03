import type { RegexItem } from './types';

const SKILL = 'js-modern';

const yes = (...texts: string[]) => texts.map((text) => ({ text, match: true }));
const no = (...texts: string[]) => texts.map((text) => ({ text, match: false }));

export const REGEX_ITEMS: RegexItem[] = [
  {
    key: 'regex:pin-code',
    skill: SKILL,
    label: 'Indian PIN code',
    pattern: '^[1-9]\\d{5}$',
    flags: '',
    strings: [
      ...yes('110001', '560034', '400001', '700091', '600001', '302001', '999999', '500081'),
      ...no('011001', '12345', '1234567', '11 0001', '11000a', ' 110001', '000000', 'ABCDEF'),
    ],
    explanation:
      'A PIN code is exactly six digits and cannot start with 0. ^ and $ make the whole text match, so extra characters fail.',
  },
  {
    key: 'regex:indian-mobile',
    skill: SKILL,
    label: 'Indian mobile number',
    pattern: '^(?:\\+91[ -]?)?[6-9]\\d{9}$',
    flags: '',
    strings: [
      ...yes('9876543210', '+91 9876543210', '+91-8123456789', '7000000001', '6123456789', '+919999999999', '8888888888', '9123456780'),
      ...no('5876543210', '98765 43210', '987654321', '98765432101', '+92 9876543210', '0 9876543210', '919876543210', '+91 987654321a'),
    ],
    explanation:
      'The number is ten digits and the first digit is 6, 7, 8 or 9. It may start with +91, and after +91 one space or dash is allowed but not required.',
  },
  {
    key: 'regex:hex-colour',
    skill: SKILL,
    label: 'Hex colour',
    pattern: '^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$',
    flags: '',
    strings: [
      ...yes('#fff', '#FFF', '#1a2b3c', '#A0B1C2', '#000', '#abc123', '#09f', '#E5E5E5'),
      ...no('fff', '#ffff', '#12345g', '#ff', '#1234567', '##fff', '#xyz', '# fff'),
    ],
    explanation:
      'A hex colour is a # followed by exactly 3 or exactly 6 hexadecimal characters, which are 0 to 9 and a to f in either case.',
  },
];
