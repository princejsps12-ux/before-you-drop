import { FICTIONAL_STUDENTS, type Scenario } from '@before-you-drop/engine';
import type { DebtProfile } from './debt.ts';

export type StudentId = keyof typeof FICTIONAL_STUDENTS;

export interface DemoStudent {
  id: StudentId;
  scenario: Scenario;
  profile: DebtProfile;
}

/*
 * The colleges in this demo are made up and GradBuddy only knows real ones. Each student gets a
 * real public college as a stand-in for costs. The students have no link to these colleges.
 */
const PROFILES: Record<StudentId, DebtProfile> = {
  nina: { college: 'Columbus State Community College', major: 'Business Administration, Management and Operations', degreeType: 'associates', state: 'OH', familyIncome: 31_000 },
  maya: { college: 'Century College', major: 'Liberal Arts and Sciences, General Studies and Humanities', degreeType: 'associates', state: 'MN', familyIncome: 34_000 },
  jordan: { college: 'University of Minnesota-Twin Cities', major: 'Economics', degreeType: 'bachelors', state: 'MN', familyIncome: 52_000 },
  sam: { college: 'Clackamas Community College', major: 'Registered Nursing, Nursing Administration, Nursing Research and Clinical Nursing', degreeType: 'associates', state: 'OR', familyIncome: 38_000 },
};

export const STUDENT_IDS = Object.keys(FICTIONAL_STUDENTS) as StudentId[];

export const isStudentId = (id: string): id is StudentId => Object.hasOwn(FICTIONAL_STUDENTS, id);

export const demoStudent = (id: StudentId): DemoStudent => ({ id, scenario: FICTIONAL_STUDENTS[id], profile: PROFILES[id] });
