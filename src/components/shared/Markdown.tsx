import ReactMarkdown, { type Components } from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { cn } from '@/lib/utils';

/**
 * Lesson text. No raw HTML is rendered (react-markdown drops it), and the
 * default URL filter keeps only http(s) and mailto links.
 */
type Props = { node?: unknown; className?: string };

/** An element with house classes. react-markdown also passes `node`, which must not reach the DOM. */
function styled(Tag: React.ElementType, base: string, extra?: Record<string, string>) {
  return function Styled(props: Props) {
    const rest = { ...props };
    delete rest.node;
    return <Tag {...rest} {...extra} className={cn(base, props.className)} />;
  };
}

const components: Components = {
  h1: styled('h2', 'mb-3 mt-8 text-xl font-semibold text-[var(--text-primary)]'),
  h2: styled('h2', 'mb-3 mt-8 text-lg font-semibold text-[var(--text-primary)]'),
  h3: styled('h3', 'mb-2 mt-6 text-base font-semibold text-[var(--text-primary)]'),
  h4: styled('h4', 'mb-2 mt-5 text-sm font-semibold text-[var(--text-primary)]'),
  p: styled('p', 'my-3 leading-relaxed'),
  ul: styled('ul', 'my-3 list-disc space-y-1 pl-6'),
  ol: styled('ol', 'my-3 list-decimal space-y-1 pl-6'),
  blockquote: styled('blockquote', 'my-4 border-l-2 border-[var(--border-hover)] pl-4'),
  hr: styled('hr', 'my-6 border-[var(--border-color)]'),
  a: styled('a', 'break-words text-[var(--accent)] underline underline-offset-2', {
    target: '_blank',
    rel: 'noopener noreferrer',
  }),
  pre: styled(
    'pre',
    'my-4 overflow-x-auto rounded-lg border border-[var(--border-color)] bg-[var(--surface-2)] p-4 font-mono text-[13px] leading-relaxed [&>code]:bg-transparent [&>code]:p-0'
  ),
  code: styled('code', 'rounded bg-[var(--surface-2)] px-1.5 py-0.5 font-mono text-[0.9em]'),
  th: styled('th', 'border border-[var(--border-color)] bg-[var(--surface-1)] px-3 py-2 font-semibold'),
  td: styled('td', 'border border-[var(--border-color)] px-3 py-2'),
  // The wrapper lets a wide table scroll on its own instead of the page.
  table: (props: Props) => {
    const rest = { ...props };
    delete rest.node;
    return (
      <div className="my-4 overflow-x-auto">
        <table className="w-full border-collapse text-left text-sm" {...rest} />
      </div>
    );
  },
};

export function Markdown({ children, className }: { children: string; className?: string }) {
  return (
    <div className={cn('min-w-0 break-words text-sm text-[var(--text-secondary)]', className)}>
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>
        {children}
      </ReactMarkdown>
    </div>
  );
}
