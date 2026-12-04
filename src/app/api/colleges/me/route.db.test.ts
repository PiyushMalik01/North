import { describe, expect, it } from 'vitest';
import { DELETE, GET } from './route';
import { NO_PARAMS, createUser, getRequest } from '@/test/db/helpers';
import { signInAs } from '@/test/db/session';
import { addMember, createCollege, memberOf } from '@/test/db/college-members';

const req = (method: string) => new Request('http://localhost/api/colleges/me', { method });

describe('/api/colleges/me', () => {
  it('needs a session', async () => {
    expect((await GET(getRequest('/api/colleges/me'), NO_PARAMS)).status).toBe(401);
    expect((await DELETE(req('DELETE'), NO_PARAMS)).status).toBe(401);
  });

  it('shows the membership, leaves, then 404 on a second leave', async () => {
    const college = await createCollege('c.edu');
    const user = await addMember(college.id);
    signInAs(user);
    const body = await (await GET(req('GET'), NO_PARAMS)).json();
    expect(body.member).toMatchObject({ role: 'STUDENT', status: 'ACTIVE', college: { slug: college.slug } });
    expect(body.application).toBeNull();
    expect((await DELETE(req('DELETE'), NO_PARAMS)).status).toBe(200);
    expect(await memberOf(user.id)).toBeNull();
    expect((await DELETE(req('DELETE'), NO_PARAMS)).status).toBe(404);
  });

  it('shows nothing for someone without a college', async () => {
    signInAs(await createUser());
    expect(await (await GET(req('GET'), NO_PARAMS)).json()).toEqual({ member: null, application: null });
  });
});
