import type { Metadata } from 'next';
import { Results } from '../../../components/Results.tsx';
import { Shell } from '../../../components/Shell.tsx';
import { STORY, storySteps } from '../../../lib/story.ts';

export const metadata: Metadata = { title: 'Nina’s story: the email' };

export default function StoryEmailPage() {
  return <Shell place="product"><Results id={STORY.student} drop={[STORY.classId]} story={storySteps()} /></Shell>;
}
