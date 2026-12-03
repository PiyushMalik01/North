'use client';

import { AdminHeader } from '@/components/admin/AdminHeader';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { RotateCcw } from 'lucide-react';
import { toast } from 'sonner';
import { useContentStore } from '@/store/contentStore';
import { CoursesManager } from './CoursesManager';
import { RoadmapsManager } from './RoadmapsManager';
import { PapersManager } from './PapersManager';
import { SkillTreeManager } from './skills/SkillTreeManager';

/**
 * The content studio: the CMS admins use to maintain the learning library.
 * Courses (topics, courses, materials) and roadmaps sit over the shared
 * contentStore; the skill tree has its own editor and endpoint. Everything
 * here is read live by the learner-facing pages.
 */
export function ContentManager() {
  const refresh = useContentStore((s) => s.refresh);
  const topics = useContentStore((s) => s.topics);
  const courses = useContentStore((s) => s.courses);
  const roadmaps = useContentStore((s) => s.roadmaps);

  return (
    <div>
      <AdminHeader
        title="Content studio"
        description="Create and maintain topics, courses, materials, roadmaps, the skill tree, and past papers. Changes are live across the platform."
      >
        {/* This used to be "Reset to seed", which only reset local state and
            toasted success while the database was untouched. Re-reading the
            catalogue is the thing it can honestly do. */}
        <Button
          variant="outline"
          size="sm"
          onClick={async () => {
            await refresh();
            toast('Reloaded from the database');
          }}
        >
          <RotateCcw className="size-4" />
          Reload
        </Button>
      </AdminHeader>

      <Tabs defaultValue="courses">
        <TabsList>
          <TabsTrigger value="courses">
            Courses
            <span className="ml-1.5 text-xs text-muted-foreground">
              {topics.length}·{courses.length}
            </span>
          </TabsTrigger>
          <TabsTrigger value="roadmaps">
            Roadmaps
            <span className="ml-1.5 text-xs text-muted-foreground">{roadmaps.length}</span>
          </TabsTrigger>
          <TabsTrigger value="papers">Past papers</TabsTrigger>
          <TabsTrigger value="skills">Skill tree</TabsTrigger>
        </TabsList>

        <TabsContent value="courses" className="mt-5">
          <CoursesManager />
        </TabsContent>
        <TabsContent value="roadmaps" className="mt-5">
          <RoadmapsManager />
        </TabsContent>
        <TabsContent value="papers" className="mt-5">
          <PapersManager />
        </TabsContent>
        <TabsContent value="skills" className="mt-5">
          <SkillTreeManager />
        </TabsContent>
      </Tabs>
    </div>
  );
}
