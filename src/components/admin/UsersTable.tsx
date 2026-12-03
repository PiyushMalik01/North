'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Search, MoreHorizontal, ShieldCheck, Ban, CheckCircle2, UserCog, GraduationCap } from 'lucide-react';
import { toast } from 'sonner';
import { AdminHeader } from '@/components/admin/AdminHeader';
import {
  adminGet,
  adminWrite,
  type AdminUserRow,
  type AdminUsersResponse,
  type UserRole,
  type UserStatus,
} from '@/lib/admin/client';
import {
  Table,
  TableHeader,
  TableBody,
  TableHead,
  TableRow,
  TableCell,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuLabel,
} from '@/components/ui/dropdown-menu';

function Initials({ name }: { name: string }) {
  const letters = name
    .split(' ')
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? '')
    .join('');
  return (
    <div className="size-8 shrink-0 rounded-full bg-muted grid place-items-center text-xs font-medium text-muted-foreground">
      {letters || '?'}
    </div>
  );
}

function RoleBadge({ role }: { role: UserRole }) {
  if (role === 'ADMIN') return <Badge>admin</Badge>;
  if (role === 'TEACHER') return <Badge variant="secondary">teacher</Badge>;
  if (role === 'RECRUITER') return <Badge variant="secondary">recruiter</Badge>;
  return <Badge variant="outline">student</Badge>;
}

function StatusBadge({ status }: { status: UserStatus }) {
  return status === 'ACTIVE' ? (
    <Badge variant="secondary" className="text-emerald-600">
      active
    </Badge>
  ) : (
    <Badge variant="destructive">suspended</Badge>
  );
}

/** Every action here writes to the database through `PATCH /api/admin/users`. */
export function UsersTable() {
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [query, setQuery] = useState('');
  const [debounced, setDebounced] = useState('');
  const [cursor, setCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    const t = setTimeout(() => setDebounced(query.trim()), 250);
    return () => clearTimeout(t);
  }, [query]);

  // Bumped by every new query, so a slow reply for an older one is dropped.
  const requestRef = useRef(0);

  const load = useCallback(async (q: string) => {
    const mine = ++requestRef.current;
    setLoading(true);
    setError(null);
    setCursor(null);
    try {
      const params = new URLSearchParams();
      if (q) params.set('q', q);
      const data = await adminGet<AdminUsersResponse>(
        `/api/admin/users${params.toString() ? `?${params}` : ''}`
      );
      if (mine !== requestRef.current) return;
      setUsers(data.items);
      setCursor(data.nextCursor);
    } catch (err) {
      if (mine !== requestRef.current) return;
      setError(err instanceof Error ? err.message : 'Could not load users.');
    } finally {
      if (mine === requestRef.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load(debounced);
  }, [debounced, load]);

  async function loadMore() {
    if (!cursor || loadingMore) return;
    setLoadingMore(true);
    const mine = requestRef.current;
    const params = new URLSearchParams({ cursor });
    if (debounced) params.set('q', debounced);
    try {
      const data = await adminGet<AdminUsersResponse>(`/api/admin/users?${params}`);
      if (mine !== requestRef.current) return;
      setUsers((prev) => [...prev, ...data.items]);
      setCursor(data.nextCursor);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not load more.');
    } finally {
      setLoadingMore(false);
    }
  }

  async function update(user: AdminUserRow, patch: { role?: UserRole; status?: UserStatus }) {
    setBusyId(user.id);
    const result = await adminWrite<{ ok: true; user: AdminUserRow }>('/api/admin/users', {
      userId: user.id,
      ...patch,
    });
    setBusyId(null);
    if (!result) return; // the helper already explained why

    setUsers((prev) => prev.map((u) => (u.id === user.id ? { ...u, ...patch } : u)));
    if (patch.role) toast.success(`${user.name} is now ${patch.role.toLowerCase()}`);
    if (patch.status === 'SUSPENDED') toast.success(`${user.name} suspended`);
    if (patch.status === 'ACTIVE') toast.success(`${user.name} reactivated`);
  }

  return (
    <div>
      <AdminHeader title="Users" description="Manage students, teachers, and admins." />

      <div className="mb-4 flex items-center gap-3">
        <div className="relative max-w-sm flex-1">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search by name or email…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="pl-8"
            aria-label="Search users"
          />
        </div>
        <span className="whitespace-nowrap text-sm text-muted-foreground">
          {loading ? 'loading…' : `${users.length}${cursor ? '+' : ''} shown`}
        </span>
      </div>

      {error && (
        <div className="mb-4 rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
          {error}
        </div>
      )}

      <div className="overflow-x-auto rounded-md border border-border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>User</TableHead>
              <TableHead>Role</TableHead>
              <TableHead>Level</TableHead>
              <TableHead>XP</TableHead>
              <TableHead>Streak</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Joined</TableHead>
              <TableHead className="w-10" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {!loading && users.length === 0 && (
              <TableRow>
                <TableCell colSpan={8} className="py-10 text-center text-sm text-muted-foreground">
                  {debounced ? 'No users match that search.' : 'No users yet.'}
                </TableCell>
              </TableRow>
            )}

            {users.map((user) => (
              <TableRow key={user.id} data-busy={busyId === user.id || undefined}>
                <TableCell>
                  <div className="flex items-center gap-2.5">
                    <Initials name={user.name} />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium leading-tight text-foreground">
                        {user.name}
                      </p>
                      <p className="truncate text-xs text-muted-foreground">{user.email}</p>
                    </div>
                  </div>
                </TableCell>
                <TableCell>
                  <RoleBadge role={user.role} />
                </TableCell>
                <TableCell className="text-sm tabular-nums">{user.level}</TableCell>
                <TableCell className="text-sm tabular-nums">{user.xp.toLocaleString()}</TableCell>
                <TableCell className="text-sm tabular-nums">{user.streak}d</TableCell>
                <TableCell>
                  <StatusBadge status={user.status} />
                </TableCell>
                <TableCell className="text-sm text-muted-foreground">
                  {user.joined.slice(0, 10)}
                </TableCell>
                <TableCell>
                  <DropdownMenu>
                    <DropdownMenuTrigger
                      disabled={busyId === user.id}
                      className="inline-flex size-8 items-center justify-center rounded-lg text-muted-foreground outline-none transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40"
                    >
                      <MoreHorizontal className="size-4" />
                      <span className="sr-only">Actions for {user.name}</span>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuLabel>Actions</DropdownMenuLabel>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem
                        onClick={() => void update(user, { role: 'ADMIN' })}
                        disabled={user.role === 'ADMIN'}
                      >
                        <ShieldCheck className="mr-2 size-4" />
                        Promote to admin
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onClick={() => void update(user, { role: 'TEACHER' })}
                        disabled={user.role === 'TEACHER'}
                      >
                        <UserCog className="mr-2 size-4" />
                        Make teacher
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onClick={() => void update(user, { role: 'STUDENT' })}
                        disabled={user.role === 'STUDENT'}
                      >
                        <GraduationCap className="mr-2 size-4" />
                        Make student
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      {user.status === 'ACTIVE' ? (
                        <DropdownMenuItem
                          onClick={() => void update(user, { status: 'SUSPENDED' })}
                          className="text-destructive focus:text-destructive"
                        >
                          <Ban className="mr-2 size-4" />
                          Suspend
                        </DropdownMenuItem>
                      ) : (
                        <DropdownMenuItem onClick={() => void update(user, { status: 'ACTIVE' })}>
                          <CheckCircle2 className="mr-2 size-4" />
                          Reactivate
                        </DropdownMenuItem>
                      )}
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {cursor && (
        <div className="mt-4 flex justify-center">
          <Button variant="outline" size="sm" disabled={loadingMore} onClick={() => void loadMore()}>
            Load more
          </Button>
        </div>
      )}
    </div>
  );
}
