import { INK, PASTEL, inkAlpha } from '@/components/app/ui/palette';

/** The side rail: the unread count and where each kind of message comes from. */
export function PingRail({
  unreadCount,
  personalCount,
  loading,
}: {
  unreadCount: number;
  personalCount: number;
  loading: boolean;
}) {
  return (
    <>
      <div className="rounded-[24px] p-[18px]" style={{ background: PASTEL.pink.fill, color: INK }}>
        <p
          className="text-[10px] font-bold uppercase tracking-[0.12em]"
          style={{ color: inkAlpha(0.55) }}
        >
          Unread
        </p>
        <p className="mt-2 text-[26px] font-extrabold leading-none tabular-nums">
          {loading ? '-' : unreadCount}
        </p>
        <p className="mt-2.5 text-[12px] leading-[1.5]" style={{ color: inkAlpha(0.66) }}>
          {personalCount === 0
            ? 'Nothing of your own here yet. Finish a lesson and it lands in this inbox.'
            : `${personalCount} of these are things you did.`}
        </p>
      </div>

      <div className="rounded-[24px] p-[18px]" style={{ background: 'var(--panel-2)' }}>
        <p className="text-[13.5px] font-bold text-[var(--ink)]">Where these come from</p>
        <ul className="mt-2.5 flex flex-col gap-2 text-[12px] leading-[1.5] text-[var(--ink-2)]">
          <li>
            <span className="font-bold text-[var(--ink)]">Tagged “you”</span> - your own activity
            log. Nothing else can create one.
          </li>
          <li>
            <span className="font-bold text-[var(--ink)]">Tagged “everyone”</span> - announcements
            the North team sends to every student.
          </li>
          <li>
            <span className="font-bold text-[var(--ink)]">Everything else</span> - reminders and
            notices meant for you alone, such as your study plan.
          </li>
        </ul>
      </div>
    </>
  );
}
