import { INK } from '@/components/app/ui/palette';
import { colorOf, resolveAvatar, type AvatarDescription } from '@/lib/avatar/parts';

const stroke = { stroke: INK, strokeWidth: 3, strokeLinecap: 'round', fill: 'none' } as const;

function Hair({ style, color }: { style: string; color: string }) {
  switch (style) {
    case 'long':
      return <path d="M24 52 C20 20 80 20 76 52 L76 78 L66 78 L66 46 L34 46 L34 78 L24 78 Z" fill={color} />;
    case 'bun':
      return (
        <>
          <circle cx="50" cy="16" r="9" fill={color} />
          <path d="M26 44 C26 22 74 22 74 44 C62 36 38 36 26 44 Z" fill={color} />
        </>
      );
    case 'spiky':
      return <path d="M26 44 L30 18 L40 32 L50 14 L60 32 L70 18 L74 44 C62 36 38 36 26 44 Z" fill={color} />;
    case 'curly':
      return (
        <>
          {[30, 42, 54, 66].map((x) => (
            <circle key={x} cx={x + 2} cy={x === 30 || x === 66 ? 36 : 28} r="11" fill={color} />
          ))}
        </>
      );
    case 'bald':
      return null;
    default:
      return <path d="M26 46 C24 18 76 18 74 46 C64 36 36 36 26 46 Z" fill={color} />;
  }
}

function Eyes({ style }: { style: string }) {
  switch (style) {
    case 'happy':
      return <path d="M34 48 Q39 42 44 48 M56 48 Q61 42 66 48" {...stroke} />;
    case 'wide':
      return (
        <>
          <circle cx="39" cy="48" r="5" fill="white" stroke={INK} strokeWidth="2" />
          <circle cx="61" cy="48" r="5" fill="white" stroke={INK} strokeWidth="2" />
          <circle cx="39" cy="48" r="2" fill={INK} />
          <circle cx="61" cy="48" r="2" fill={INK} />
        </>
      );
    case 'sleepy':
      return <path d="M34 48 H44 M56 48 H66" {...stroke} />;
    default:
      return (
        <>
          <circle cx="39" cy="48" r="3" fill={INK} />
          <circle cx="61" cy="48" r="3" fill={INK} />
        </>
      );
  }
}

function Mouth({ style }: { style: string }) {
  switch (style) {
    case 'grin':
      return <path d="M38 60 Q50 74 62 60 Z" fill="white" stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />;
    case 'flat':
      return <path d="M42 64 H58" {...stroke} />;
    case 'open':
      return <ellipse cx="50" cy="65" rx="6" ry="5" fill={INK} />;
    default:
      return <path d="M40 61 Q50 70 60 61" {...stroke} />;
  }
}

function Accessory({ style, hair }: { style: string; hair: string }) {
  switch (style) {
    case 'glasses':
      return <path d="M31 42 H47 V54 H31 Z M53 42 H69 V54 H53 Z M47 47 H53" {...stroke} strokeWidth="2.5" />;
    case 'round-glasses':
      return (
        <>
          <circle cx="39" cy="48" r="8" {...stroke} strokeWidth="2.5" />
          <circle cx="61" cy="48" r="8" {...stroke} strokeWidth="2.5" />
          <path d="M47 48 H53" {...stroke} strokeWidth="2.5" />
        </>
      );
    case 'headband':
      return <path d="M25 38 Q50 26 75 38" stroke={hair} strokeWidth="6" strokeLinecap="round" fill="none" />;
    case 'earring':
      return <circle cx="24" cy="60" r="3.5" fill="none" stroke={INK} strokeWidth="2" />;
    default:
      return null;
  }
}

/** The built avatar as inline SVG. Takes any stored value: unknown or missing
 *  parts fall back to the defaults, so an old row can never crash it. */
export function BuiltAvatar({
  value,
  size = 72,
  label = 'Your avatar',
}: {
  value: unknown;
  size?: number;
  label?: string;
}) {
  const d: AvatarDescription = resolveAvatar(value);
  const skin = colorOf('skin', d.skin);
  const hair = colorOf('hairColor', d.hairColor);

  return (
    <svg
      viewBox="0 0 100 100"
      width={size}
      height={size}
      role="img"
      aria-label={label}
      className="shrink-0 rounded-full"
    >
      <rect width="100" height="100" fill={colorOf('background', d.background)} />
      <path d="M14 100 C14 78 86 78 86 100 Z" fill={hair} opacity="0.85" />
      <rect x="43" y="66" width="14" height="14" fill={skin} />
      <ellipse cx="50" cy="52" rx="26" ry="28" fill={skin} />
      <Hair style={d.hair} color={hair} />
      <Eyes style={d.eyes} />
      <Mouth style={d.mouth} />
      <Accessory style={d.accessory} hair={hair} />
    </svg>
  );
}
