'use client';

import { useState, type FormEvent } from 'react';
import { toast } from 'sonner';

import { adminWrite } from '@/lib/admin/client';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

/** Create a college that is approved from the start. Domains are comma or space separated. */
export function AddCollegeDialog({
  open,
  onOpenChange,
  onCreated,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated: () => void;
}) {
  const [name, setName] = useState('');
  const [city, setCity] = useState('');
  const [domains, setDomains] = useState('');
  const [saving, setSaving] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    const list = domains.split(/[\s,]+/).filter(Boolean);
    const result = await adminWrite('/api/admin/colleges', { name, city: city.trim() || undefined, domains: list }, 'POST');
    setSaving(false);
    if (!result) return;
    toast.success('College added');
    setName('');
    setCity('');
    setDomains('');
    onOpenChange(false);
    onCreated();
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[calc(100vw-2rem)] sm:max-w-md">
        <form onSubmit={(e) => void submit(e)} className="space-y-4">
          <DialogHeader>
            <DialogTitle>Add college</DialogTitle>
            <DialogDescription>It is approved straight away. Up to 5 email domains.</DialogDescription>
          </DialogHeader>
          <div className="space-y-1.5">
            <Label htmlFor="college-name">Name</Label>
            <Input id="college-name" required minLength={2} maxLength={120} value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="college-city">City</Label>
            <Input id="college-city" maxLength={80} value={city} onChange={(e) => setCity(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="college-domains">Domains</Label>
            <Input
              id="college-domains"
              required
              placeholder="example.edu.in, cs.example.edu.in"
              value={domains}
              onChange={(e) => setDomains(e.target.value)}
            />
          </div>
          <DialogFooter>
            <Button type="submit" disabled={saving}>
              {saving ? 'Adding...' : 'Add college'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
