import type { Cents, Outcome } from '@before-you-drop/engine';

/** What GradBuddy needs to know. It only knows real colleges, so a made-up one needs a stand-in. */
export interface DebtProfile {
  college: string;
  major: string;
  degreeType: 'associates' | 'bachelors';
  state: string;
  familyIncome: number;
}

export type OptionId = 'idea' | 'best';

/** Only cash lost now is sent. Risks and loan access stay out: the API cannot represent them. */
export interface DebtChange {
  id: OptionId;
  /** Federal grants and scholarships lost this term. */
  grantsLostCents: Cents;
  /** Change in this term's tuition bill. Below zero means money back. */
  billChangeCents: Cents;
}

export interface DebtRequest {
  profile: DebtProfile;
  changes: DebtChange[];
}

export interface DebtPlan {
  /** Whole dollars and cents, as GradBuddy returns them. */
  borrowed: number;
  repaid: number;
  url: string;
}

export type DebtOption = { id: OptionId; kind: 'plan'; plan: DebtPlan } | { id: OptionId; kind: 'same' } | { id: OptionId; kind: 'noPlan'; url: string };

export type DebtAnswer =
  | { status: 'ok'; checkedAt: string; testServer: boolean; college: string; years: number; before: DebtPlan; after: DebtOption[] }
  | { status: 'noPlan'; checkedAt: string; testServer: boolean; college: string; reason: string; url: string }
  | { status: 'badInput'; message: string; suggestions: string[] }
  | { status: 'unavailable'; message: string };

export const changeFor = (id: OptionId, o: Outcome): DebtChange => ({
  id,
  grantsLostCents: o.cashLost.federalGrantsCents + o.cashLost.scholarshipsCents,
  billChangeCents: o.cashLost.tuitionBillCents,
});
