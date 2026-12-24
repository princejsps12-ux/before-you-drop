import type { Metadata } from 'next';
import { MyClasses } from '../../components/MyClasses.tsx';
import { Shell } from '../../components/Shell.tsx';
import { STORY, storySteps } from '../../lib/story.ts';

export const metadata: Metadata = { title: 'Nina’s story' };

export default function StoryPage() {
  return <Shell place="college"><MyClasses id={STORY.student} story={storySteps()} /></Shell>;
}
