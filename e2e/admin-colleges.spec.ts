import { expect, test, type Page } from '@playwright/test';
import { Client } from 'pg';
import { ADMIN_SESSION, createLearners, expectNoSidewaysScroll, forgetLearners, type Learner } from './helpers';

const tag = () => Math.random().toString(36).slice(2, 8);

let learners: Learner[] = [];
let tags: string[] = [];

async function db<T>(run: (client: Client) => Promise<T>): Promise<T> {
  const client = new Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();
  try {
    return await run(client);
  } finally {
    await client.end();
  }
}

/** A college row for this test; `owner` requested it, `members` joined it. */
async function seedCollege(t: string, status: string, domain: string, owner?: Learner): Promise<string> {
  const id = `e2e-college-${t}`;
  await db(async (c) => {
    await c.query(
      `INSERT INTO "College" (id, slug, name, status, "requestedById") VALUES ($1, $1, $2, $3::"CollegeStatus", $4)`,
      [id, `Orchard ${t}`, status, owner?.id ?? null]
    );
    await c.query(`INSERT INTO "CollegeDomain" (id, "collegeId", domain) VALUES ($1, $2, $3)`, [`${id}-d`, id, domain]);
  });
  return id;
}

test.afterEach(async () => {
  await db(async (c) => {
    const like = tags.map((t) => `%${t}%`);
    await c.query(`DELETE FROM "TeacherApplication" WHERE "userId" = ANY($1)`, [learners.map((l) => l.id)]);
    await c.query(`DELETE FROM "College" WHERE name LIKE ANY($1) OR slug LIKE ANY($1)`, [like]);
  });
  await forgetLearners(learners);
  learners = [];
  tags = [];
});

test.use({ storageState: ADMIN_SESSION });

const card = (page: Page, t: string) => page.getByRole('article', { name: `College Orchard ${t}` });
const accept = (page: Page) => page.once('dialog', (d) => void d.accept());

test('an approved request shows up in the college list, and the page fits the screen', async ({ page }) => {
  const t = tag();
  tags.push(t);
  const [learner] = (learners = await createLearners(t, ['Alder']));
  await seedCollege(t, 'PENDING', `pending-${t}.example-college.org`, learner);

  await page.goto('/admin/colleges');
  await expect(card(page, t).getByText(learner.email)).toBeVisible();
  await expectNoSidewaysScroll(page);
  await card(page, t).getByRole('button', { name: 'Approve' }).click();
  await expect(card(page, t)).toHaveCount(0);

  const list = await page.request.get(`/api/colleges?q=${encodeURIComponent(`Orchard ${t}`)}`);
  expect((await list.json()).items.map((c: { name: string }) => c.name)).toContain(`Orchard ${t}`);
});

test('rejecting a request frees its domain', async ({ page }) => {
  const t = tag();
  tags.push(t);
  const [learner] = (learners = await createLearners(t, ['Birch']));
  const domain = `taken-${t}.example-college.org`;
  await seedCollege(t, 'PENDING', domain, learner);

  const taken = await page.request.post('/api/admin/colleges', { data: { name: `Rival ${t}`, domains: [domain] } });
  expect(taken.status()).toBe(409);

  await page.goto('/admin/colleges');
  accept(page);
  await card(page, t).getByRole('button', { name: 'Reject' }).click();
  await expect(card(page, t)).toHaveCount(0);

  const free = await page.request.post('/api/admin/colleges', { data: { name: `Rival ${t}`, domains: [domain] } });
  expect(free.status()).toBe(201);
});

test('an admin adds a college, then adds and removes a domain', async ({ page }) => {
  const t = tag();
  tags.push(t);
  await page.goto('/admin/colleges');
  await page.getByRole('button', { name: 'Add college' }).click();
  await page.getByLabel('Name', { exact: true }).fill(`Orchard ${t}`);
  await page.getByLabel('City').fill('Pune');
  await page.getByLabel('Domains', { exact: true }).fill(`main-${t}.example-college.org`);
  await page.getByRole('dialog').getByRole('button', { name: 'Add college' }).click();

  await page.getByRole('tab', { name: 'Approved' }).click();
  await expect(card(page, t)).toBeVisible();

  await card(page, t).getByLabel(`Add a domain to Orchard ${t}`).fill('gmail.com');
  await card(page, t).getByRole('button', { name: 'Add', exact: true }).click();
  await expect(page.getByText(/public domain/)).toBeVisible();

  await card(page, t).getByLabel(`Add a domain to Orchard ${t}`).fill(`extra-${t}.example-college.org`);
  await card(page, t).getByRole('button', { name: 'Add', exact: true }).click();
  await expect(card(page, t).getByText(`extra-${t}.example-college.org`)).toBeVisible();

  accept(page);
  await card(page, t).getByRole('button', { name: `Remove extra-${t}.example-college.org` }).click();
  await expect(card(page, t).getByText(`extra-${t}.example-college.org`)).toHaveCount(0);
  await expect(card(page, t).getByText(`main-${t}.example-college.org`)).toBeVisible();
});

test('an admin appoints a college admin', async ({ page }) => {
  const t = tag();
  tags.push(t);
  const [member] = (learners = await createLearners(t, ['Cedar']));
  const id = await seedCollege(t, 'APPROVED', `main-${t}.example-college.org`);
  await db((c) =>
    c.query(`INSERT INTO "CollegeMember" (id, "collegeId", "userId", status) VALUES ($1, $2, $3, 'PENDING')`, [`${id}-m`, id, member.id])
  );

  await page.goto('/admin/colleges');
  await page.getByRole('tab', { name: 'Approved' }).click();
  await card(page, t).getByRole('button', { name: 'Manage members' }).click();
  const row = page.getByRole('listitem', { name: `Member ${member.name}` });
  await row.getByRole('button', { name: 'Approve' }).click();
  await row.getByLabel(`Role of ${member.name}`).selectOption('COLLEGE_ADMIN');
  await expect(row.getByLabel(`Role of ${member.name}`)).toHaveValue('COLLEGE_ADMIN');

  const role = await db((c) => c.query(`SELECT role, status FROM "CollegeMember" WHERE "userId" = $1`, [member.id]));
  expect(role.rows[0]).toEqual({ role: 'COLLEGE_ADMIN', status: 'ACTIVE' });
});

test('approving a teacher application with no college makes a site-wide teacher', async ({ page }) => {
  const t = tag();
  const [applicant] = (learners = await createLearners(t, ['Elm']));
  await db((c) =>
    c.query(`INSERT INTO "TeacherApplication" (id, "userId", note) VALUES ($1, $2, $3)`, [`e2e-app-${t}`, applicant.id, `I teach maths ${t}`])
  );

  await page.goto('/admin/teachers');
  const app = page.getByRole('article', { name: `Teacher application from ${applicant.name}` });
  await expect(app.getByText(`I teach maths ${t}`)).toBeVisible();
  accept(page);
  await app.getByRole('button', { name: 'Approve' }).click();
  await expect(app).toHaveCount(0);

  const user = await db((c) => c.query(`SELECT role FROM "User" WHERE id = $1`, [applicant.id]));
  expect(user.rows[0].role).toBe('TEACHER');
});
