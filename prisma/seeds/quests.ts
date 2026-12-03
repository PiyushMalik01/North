import type { PrismaClient, QuestType } from '@prisma/client';
import { QUEST_RULES, type QuestPeriod } from '../../src/lib/quests/rules';
import { quests } from './data/quests';
import { log } from './context';

// QuestType predates the rules, so it is mapped from the period: daily is
// RECALL (small repeat reps), weekly CHALLENGE (a bigger ask), once SKILL.
const TYPE: Record<QuestPeriod, QuestType> = {
  daily: 'RECALL',
  weekly: 'CHALLENGE',
  once: 'SKILL',
};

export async function seedQuests(prisma: PrismaClient): Promise<void> {
  for (const q of quests) {
    const data = {
      type: TYPE[QUEST_RULES[q.key].period],
      title: q.title,
      description: q.description,
      reward: q.reward,
    };
    await prisma.quest.upsert({
      where: { key: q.key },
      update: data,
      create: { key: q.key, ...data },
    });
  }
  log(`✓ ${quests.length} quests`);
}
