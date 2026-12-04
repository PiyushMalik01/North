-- Section 10: colleges with verified membership and college-scoped roles,
-- teacher applications, events (flare) with registrations, sponsored challenges
-- with submissions and votes, doubts with answers, broadcasts, and
-- UserProfile.mentorPoints.
--
-- Additive and guarded throughout, so the file is a no-op when it has already
-- been applied.

CREATE OR REPLACE FUNCTION pg_temp.add_constraint(tbl text, name text, definition text) RETURNS void AS $fn$
BEGIN
  EXECUTE format('ALTER TABLE %I ADD CONSTRAINT %I %s', tbl, name, definition);
EXCEPTION WHEN duplicate_object OR duplicate_table THEN NULL;
END;
$fn$ LANGUAGE plpgsql;

-- ── Enums ─────────────────────────────────────────────────────────────────────

DO $$ BEGIN
  CREATE TYPE "CollegeStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE "CollegeRole" AS ENUM ('STUDENT', 'TEACHER', 'COLLEGE_ADMIN', 'CLUB_OWNER');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE "MemberStatus" AS ENUM ('PENDING', 'ACTIVE');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE "MemberVerification" AS ENUM ('GOOGLE_DOMAIN', 'EMAIL_CODE', 'COLLEGE_ADMIN', 'PLATFORM_ADMIN');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE "ApplicationStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE "EventKind" AS ENUM ('HACKATHON', 'CONTEST', 'WORKSHOP', 'MEETUP');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE "EventAudience" AS ENUM ('PUBLIC', 'COLLEGE', 'COMMUNITY');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE "SubmissionStatus" AS ENUM ('SUBMITTED', 'ACCEPTED', 'REJECTED');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE "BroadcastKind" AS ENUM ('ANNOUNCEMENT', 'RESEARCH_HELP');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- ── Columns ───────────────────────────────────────────────────────────────────

ALTER TABLE "UserProfile" ADD COLUMN IF NOT EXISTS "mentorPoints" INTEGER NOT NULL DEFAULT 0;

-- ── Tables ────────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS "College" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "city" TEXT,
    "status" "CollegeStatus" NOT NULL DEFAULT 'PENDING',
    "requestedById" TEXT,
    "decidedById" TEXT,
    "decidedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "College_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "CollegeDomain" (
    "id" TEXT NOT NULL,
    "collegeId" TEXT NOT NULL,
    "domain" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CollegeDomain_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "CollegeMember" (
    "id" TEXT NOT NULL,
    "collegeId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "role" "CollegeRole" NOT NULL DEFAULT 'STUDENT',
    "status" "MemberStatus" NOT NULL DEFAULT 'PENDING',
    "verifiedBy" "MemberVerification",
    "verifiedById" TEXT,
    "verifiedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CollegeMember_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "TeacherApplication" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "collegeId" TEXT,
    "note" TEXT NOT NULL,
    "status" "ApplicationStatus" NOT NULL DEFAULT 'PENDING',
    "decidedById" TEXT,
    "decidedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TeacherApplication_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "Event" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "kind" "EventKind" NOT NULL,
    "title" TEXT NOT NULL,
    "host" TEXT NOT NULL,
    "blurb" TEXT NOT NULL,
    "tags" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "startsAt" TIMESTAMP(3) NOT NULL,
    "endsAt" TIMESTAMP(3),
    "location" TEXT,
    "url" TEXT,
    "capacity" INTEGER,
    "prize" TEXT,
    "featured" BOOLEAN NOT NULL DEFAULT false,
    "audience" "EventAudience" NOT NULL DEFAULT 'PUBLIC',
    "collegeId" TEXT,
    "communityId" TEXT,
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Event_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "EventRegistration" (
    "id" TEXT NOT NULL,
    "eventId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "EventRegistration_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "Challenge" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "brief" TEXT NOT NULL,
    "sponsor" TEXT,
    "prize" TEXT,
    "collegeId" TEXT,
    "postedById" TEXT,
    "opensAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "closesAt" TIMESTAMP(3) NOT NULL,
    "judgedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Challenge_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "ChallengeSubmission" (
    "id" TEXT NOT NULL,
    "challengeId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "repoUrl" TEXT,
    "demoUrl" TEXT,
    "note" TEXT,
    "status" "SubmissionStatus" NOT NULL DEFAULT 'SUBMITTED',
    "winner" BOOLEAN NOT NULL DEFAULT false,
    "reviewedById" TEXT,
    "reviewedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ChallengeSubmission_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "ChallengeVote" (
    "id" TEXT NOT NULL,
    "submissionId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ChallengeVote_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "Doubt" (
    "id" TEXT NOT NULL,
    "collegeId" TEXT NOT NULL,
    "askerId" TEXT NOT NULL,
    "nodeId" TEXT,
    "title" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "resolvedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Doubt_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "DoubtAnswer" (
    "id" TEXT NOT NULL,
    "doubtId" TEXT NOT NULL,
    "authorId" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "helpfulAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DoubtAnswer_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "Broadcast" (
    "id" TEXT NOT NULL,
    "collegeId" TEXT NOT NULL,
    "authorId" TEXT,
    "kind" "BroadcastKind" NOT NULL DEFAULT 'ANNOUNCEMENT',
    "title" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "remindAt" TIMESTAMP(3),
    "sentAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Broadcast_pkey" PRIMARY KEY ("id")
);

-- ── Indexes ───────────────────────────────────────────────────────────────────

CREATE UNIQUE INDEX IF NOT EXISTS "College_slug_key" ON "College"("slug");
CREATE INDEX IF NOT EXISTS "College_status_idx" ON "College"("status");
CREATE UNIQUE INDEX IF NOT EXISTS "CollegeDomain_domain_key" ON "CollegeDomain"("domain");
CREATE INDEX IF NOT EXISTS "CollegeDomain_collegeId_idx" ON "CollegeDomain"("collegeId");
CREATE UNIQUE INDEX IF NOT EXISTS "CollegeMember_userId_key" ON "CollegeMember"("userId");
CREATE INDEX IF NOT EXISTS "CollegeMember_collegeId_status_idx" ON "CollegeMember"("collegeId", "status");
CREATE INDEX IF NOT EXISTS "TeacherApplication_userId_idx" ON "TeacherApplication"("userId");
CREATE INDEX IF NOT EXISTS "TeacherApplication_collegeId_status_idx" ON "TeacherApplication"("collegeId", "status");
CREATE UNIQUE INDEX IF NOT EXISTS "Event_slug_key" ON "Event"("slug");
CREATE INDEX IF NOT EXISTS "Event_startsAt_idx" ON "Event"("startsAt");
CREATE INDEX IF NOT EXISTS "Event_collegeId_idx" ON "Event"("collegeId");
CREATE INDEX IF NOT EXISTS "Event_communityId_idx" ON "Event"("communityId");
CREATE INDEX IF NOT EXISTS "EventRegistration_userId_idx" ON "EventRegistration"("userId");
CREATE UNIQUE INDEX IF NOT EXISTS "EventRegistration_eventId_userId_key" ON "EventRegistration"("eventId", "userId");
CREATE UNIQUE INDEX IF NOT EXISTS "Challenge_slug_key" ON "Challenge"("slug");
CREATE INDEX IF NOT EXISTS "Challenge_collegeId_idx" ON "Challenge"("collegeId");
CREATE INDEX IF NOT EXISTS "Challenge_closesAt_idx" ON "Challenge"("closesAt");
CREATE INDEX IF NOT EXISTS "ChallengeSubmission_userId_idx" ON "ChallengeSubmission"("userId");
CREATE UNIQUE INDEX IF NOT EXISTS "ChallengeSubmission_challengeId_userId_key" ON "ChallengeSubmission"("challengeId", "userId");
CREATE INDEX IF NOT EXISTS "ChallengeVote_userId_idx" ON "ChallengeVote"("userId");
CREATE UNIQUE INDEX IF NOT EXISTS "ChallengeVote_submissionId_userId_key" ON "ChallengeVote"("submissionId", "userId");
CREATE INDEX IF NOT EXISTS "Doubt_collegeId_createdAt_idx" ON "Doubt"("collegeId", "createdAt");
CREATE INDEX IF NOT EXISTS "Doubt_askerId_idx" ON "Doubt"("askerId");
CREATE INDEX IF NOT EXISTS "DoubtAnswer_doubtId_idx" ON "DoubtAnswer"("doubtId");
CREATE INDEX IF NOT EXISTS "DoubtAnswer_authorId_idx" ON "DoubtAnswer"("authorId");
CREATE INDEX IF NOT EXISTS "Broadcast_collegeId_createdAt_idx" ON "Broadcast"("collegeId", "createdAt");

-- One pending teacher application per person; one helpful answer per doubt.
CREATE UNIQUE INDEX IF NOT EXISTS "TeacherApplication_one_pending" ON "TeacherApplication"("userId") WHERE "status" = 'PENDING';
CREATE UNIQUE INDEX IF NOT EXISTS "DoubtAnswer_one_helpful" ON "DoubtAnswer"("doubtId") WHERE "helpfulAt" IS NOT NULL;

-- ── Foreign keys ──────────────────────────────────────────────────────────────

SELECT pg_temp.add_constraint('College', 'College_requestedById_fkey',
  'FOREIGN KEY ("requestedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE');
SELECT pg_temp.add_constraint('College', 'College_decidedById_fkey',
  'FOREIGN KEY ("decidedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE');
SELECT pg_temp.add_constraint('CollegeDomain', 'CollegeDomain_collegeId_fkey',
  'FOREIGN KEY ("collegeId") REFERENCES "College"("id") ON DELETE CASCADE ON UPDATE CASCADE');
SELECT pg_temp.add_constraint('CollegeMember', 'CollegeMember_collegeId_fkey',
  'FOREIGN KEY ("collegeId") REFERENCES "College"("id") ON DELETE CASCADE ON UPDATE CASCADE');
SELECT pg_temp.add_constraint('CollegeMember', 'CollegeMember_userId_fkey',
  'FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE');
SELECT pg_temp.add_constraint('CollegeMember', 'CollegeMember_verifiedById_fkey',
  'FOREIGN KEY ("verifiedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE');
SELECT pg_temp.add_constraint('TeacherApplication', 'TeacherApplication_userId_fkey',
  'FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE');
SELECT pg_temp.add_constraint('TeacherApplication', 'TeacherApplication_collegeId_fkey',
  'FOREIGN KEY ("collegeId") REFERENCES "College"("id") ON DELETE CASCADE ON UPDATE CASCADE');
SELECT pg_temp.add_constraint('TeacherApplication', 'TeacherApplication_decidedById_fkey',
  'FOREIGN KEY ("decidedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE');
SELECT pg_temp.add_constraint('Event', 'Event_collegeId_fkey',
  'FOREIGN KEY ("collegeId") REFERENCES "College"("id") ON DELETE CASCADE ON UPDATE CASCADE');
SELECT pg_temp.add_constraint('Event', 'Event_communityId_fkey',
  'FOREIGN KEY ("communityId") REFERENCES "Community"("id") ON DELETE CASCADE ON UPDATE CASCADE');
SELECT pg_temp.add_constraint('Event', 'Event_createdById_fkey',
  'FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE');
SELECT pg_temp.add_constraint('EventRegistration', 'EventRegistration_eventId_fkey',
  'FOREIGN KEY ("eventId") REFERENCES "Event"("id") ON DELETE CASCADE ON UPDATE CASCADE');
SELECT pg_temp.add_constraint('EventRegistration', 'EventRegistration_userId_fkey',
  'FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE');
SELECT pg_temp.add_constraint('Challenge', 'Challenge_collegeId_fkey',
  'FOREIGN KEY ("collegeId") REFERENCES "College"("id") ON DELETE RESTRICT ON UPDATE CASCADE');
SELECT pg_temp.add_constraint('Challenge', 'Challenge_postedById_fkey',
  'FOREIGN KEY ("postedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE');
SELECT pg_temp.add_constraint('ChallengeSubmission', 'ChallengeSubmission_challengeId_fkey',
  'FOREIGN KEY ("challengeId") REFERENCES "Challenge"("id") ON DELETE CASCADE ON UPDATE CASCADE');
SELECT pg_temp.add_constraint('ChallengeSubmission', 'ChallengeSubmission_userId_fkey',
  'FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE');
SELECT pg_temp.add_constraint('ChallengeSubmission', 'ChallengeSubmission_reviewedById_fkey',
  'FOREIGN KEY ("reviewedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE');
SELECT pg_temp.add_constraint('ChallengeVote', 'ChallengeVote_submissionId_fkey',
  'FOREIGN KEY ("submissionId") REFERENCES "ChallengeSubmission"("id") ON DELETE CASCADE ON UPDATE CASCADE');
SELECT pg_temp.add_constraint('ChallengeVote', 'ChallengeVote_userId_fkey',
  'FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE');
SELECT pg_temp.add_constraint('Doubt', 'Doubt_collegeId_fkey',
  'FOREIGN KEY ("collegeId") REFERENCES "College"("id") ON DELETE CASCADE ON UPDATE CASCADE');
SELECT pg_temp.add_constraint('Doubt', 'Doubt_askerId_fkey',
  'FOREIGN KEY ("askerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE');
SELECT pg_temp.add_constraint('Doubt', 'Doubt_nodeId_fkey',
  'FOREIGN KEY ("nodeId") REFERENCES "SkillNode"("id") ON DELETE SET NULL ON UPDATE CASCADE');
SELECT pg_temp.add_constraint('DoubtAnswer', 'DoubtAnswer_doubtId_fkey',
  'FOREIGN KEY ("doubtId") REFERENCES "Doubt"("id") ON DELETE CASCADE ON UPDATE CASCADE');
SELECT pg_temp.add_constraint('DoubtAnswer', 'DoubtAnswer_authorId_fkey',
  'FOREIGN KEY ("authorId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE');
SELECT pg_temp.add_constraint('Broadcast', 'Broadcast_collegeId_fkey',
  'FOREIGN KEY ("collegeId") REFERENCES "College"("id") ON DELETE CASCADE ON UPDATE CASCADE');
SELECT pg_temp.add_constraint('Broadcast', 'Broadcast_authorId_fkey',
  'FOREIGN KEY ("authorId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE');

-- ── Checks ────────────────────────────────────────────────────────────────────

SELECT pg_temp.add_constraint('UserProfile', 'UserProfile_mentorPoints_check',
  'CHECK ("mentorPoints" >= 0)');
SELECT pg_temp.add_constraint('CollegeDomain', 'CollegeDomain_domain_check',
  'CHECK ("domain" = lower("domain") AND "domain" ~ ''^[a-z0-9-]+(\.[a-z0-9-]+)+$'')');
SELECT pg_temp.add_constraint('CollegeMember', 'CollegeMember_verified_check',
  'CHECK (("status" = ''ACTIVE'') = ("verifiedBy" IS NOT NULL AND "verifiedAt" IS NOT NULL))');
SELECT pg_temp.add_constraint('Event', 'Event_audience_check',
  'CHECK (("audience" = ''COLLEGE'') = ("collegeId" IS NOT NULL) AND ("audience" = ''COMMUNITY'') = ("communityId" IS NOT NULL))');
SELECT pg_temp.add_constraint('Event', 'Event_capacity_check',
  'CHECK ("capacity" IS NULL OR "capacity" > 0)');
SELECT pg_temp.add_constraint('Event', 'Event_ends_check',
  'CHECK ("endsAt" IS NULL OR "endsAt" >= "startsAt")');
SELECT pg_temp.add_constraint('Challenge', 'Challenge_window_check',
  'CHECK ("closesAt" > "opensAt")');
SELECT pg_temp.add_constraint('ChallengeSubmission', 'ChallengeSubmission_link_check',
  'CHECK ("repoUrl" IS NOT NULL OR "demoUrl" IS NOT NULL)');
SELECT pg_temp.add_constraint('ChallengeSubmission', 'ChallengeSubmission_winner_check',
  'CHECK (NOT "winner" OR "status" = ''ACCEPTED'')');

-- ── Row level security ────────────────────────────────────────────────────────

ALTER TABLE "College" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "CollegeDomain" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "CollegeMember" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "TeacherApplication" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Event" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "EventRegistration" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Challenge" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "ChallengeSubmission" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "ChallengeVote" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Doubt" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "DoubtAnswer" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Broadcast" ENABLE ROW LEVEL SECURITY;
