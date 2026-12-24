import { usd } from '@before-you-drop/engine';
import { viewForDrop } from '@before-you-drop/panel';
import { demoStudent, type StudentId } from './demo.ts';

export const STORY: { student: StudentId; classId: string } = { student: 'nina', classId: 'chem' };
export const STORY_START = '/story';
export const STORY_EMAIL = '/story/email#email';
/** Where "Skip" and "Try it yourself" lead. */
export const STORY_EXIT = `/students/${STORY.student}`;

export interface StoryStep {
  title: string;
  text: string;
  /** The button that does this step for the visitor. The last step has none. */
  action: string;
}

/** The five steps. Every amount comes from the engine, so the story can never disagree with the panel. */
export function storySteps(): StoryStep[] {
  const v = viewForDrop(demoStudent(STORY.student).scenario, STORY.classId);
  return [
    { title: 'Nina’s classes', text: `Nina is failing ${v.what} and wants to drop it. The college page does not say what that costs.`, action: 'Next' },
    { title: 'The Drop button', text: 'One click and the class is gone. We pause that click first.', action: `Click Drop on ${v.what}` },
    { title: 'What it could cost', text: `${usd(v.cashCents)} is lost now. ${usd(v.riskCents)} more is only a risk, so its bar is striped.`, action: 'Show the best option' },
    { title: 'The best option', text: `Swap to a class that starts later. The estimate falls from ${v.total} to ${v.best?.total ?? ''}, if Nina goes to the new class.`, action: 'See the email' },
    { title: 'The email', text: 'Nothing is dropped yet. This email asks the aid office to check the numbers first.', action: '' },
  ];
}
