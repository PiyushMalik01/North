'use client';

import { useState } from 'react';
import { Panel } from '@/components/app/ui/Panel';
import { BTN_SOLID, ErrorLine } from '@/components/perch/parts';
import { INPUT, useAction } from './shared';

/** Ask North to add a college. A North admin approves it before anyone can join. */
export default function RequestCollege() {
  const [name, setName] = useState('');
  const [city, setCity] = useState('');
  const [domains, setDomains] = useState('');
  const [sent, setSent] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const req = useAction();

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const list = domains.split(/[\s,;]+/).filter(Boolean);
    if (list.length < 1 || list.length > 5) return setProblem('Give between 1 and 5 email domains, for example iitd.ac.in.');
    setProblem(null);
    const res = await req.run('send the request', '/api/colleges', 'POST', {
      name: name.trim(),
      city: city.trim() || undefined,
      domains: list,
    });
    if (res) {
      setSent(name.trim());
      setName('');
      setCity('');
      setDomains('');
    }
  };

  return (
    <Panel as="section" className="min-w-0">
      <h2 className="text-[15px] font-bold tracking-[-0.01em]">Not listed? Request your college</h2>
      <p className="mt-1 text-[13px] leading-[1.55] text-[var(--ink-2)]">
        A North admin reviews each request, so it is not live straight away. You can have one request waiting at a time.
        Once approved you can join it from the list above.
      </p>
      {sent && (
        <p role="status" className="mt-3 rounded-[14px] bg-[var(--panel-2)] px-3 py-2 text-[13px] text-[var(--ink)]">
          Request for {sent} sent. It waits for a North admin.
        </p>
      )}
      <form onSubmit={(e) => void submit(e)} className="mt-3 flex flex-col gap-3">
        <label className="text-[13px] font-semibold">
          College name
          <input className={`${INPUT} mt-1.5 font-normal`} value={name} onChange={(e) => setName(e.target.value)} required minLength={2} maxLength={120} />
        </label>
        <label className="text-[13px] font-semibold">
          City (optional)
          <input className={`${INPUT} mt-1.5 font-normal`} value={city} onChange={(e) => setCity(e.target.value)} maxLength={80} />
        </label>
        <label className="text-[13px] font-semibold">
          Email domains, 1 to 5, separated by commas
          <input className={`${INPUT} mt-1.5 font-normal`} value={domains} onChange={(e) => setDomains(e.target.value)} required placeholder="iitd.ac.in, student.iitd.ac.in" />
        </label>
        <div>
          <button type="submit" className={BTN_SOLID} disabled={req.busy}>
            Request this college
          </button>
        </div>
      </form>
      <ErrorLine text={problem ?? req.error} />
    </Panel>
  );
}
