import { redirect } from 'next/navigation';

/**
 * North had two skill trees: this canvas, fed by its own fixture and its own
 * idea of progress, and the one every other zone scores you against. The second
 * is the real one, so this route now points at it.
 */
export default function SkillsPage() {
  redirect('/trace/map');
}
