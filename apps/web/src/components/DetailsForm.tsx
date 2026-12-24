'use client';

import { dollars, findProblems, isIsoDate, type Scenario, type Scholarship } from '@before-you-drop/engine';
import { useEffect, useRef, useState, type ReactNode, type SyntheticEvent } from 'react';
import type { DebtProfile } from '../lib/debt.ts';
import { gradeName, GRADES } from '../lib/grades.ts';
import type { Portal } from '../lib/session.ts';

const money = (cents: number): string => String(cents / 100);

export function TodayField({ portal }: { portal: Portal }) {
  const { scenario, profile, edited, update } = portal;
  const { term } = scenario.school;
  const [text, setText] = useState(scenario.student.today);
  const [problem, setProblem] = useState('');
  // The date can also change from the outside, for example after "Start again".
  const [shown, setShown] = useState(scenario.student.today);
  if (shown !== scenario.student.today) {
    setShown(scenario.student.today);
    setText(scenario.student.today);
    setProblem('');
  }

  const change = (today: string): void => {
    setText(today);
    if (!isIsoDate(today)) {
      setProblem('Enter a full date.');
      return;
    }
    const next: Scenario = { ...scenario, student: { ...scenario.student, today } };
    const [first] = findProblems(next);
    setProblem(first ?? '');
    if (first === undefined) {
      portal.edit(next, profile);
      update({ edited });
    }
  };
  return (
    <div className="field today">
      <label htmlFor="today">Today’s date in the demo</label>
      <input id="today" type="date" value={text} min={term.start} max={term.end} aria-invalid={problem !== ''} aria-describedby="today-note" onChange={(e) => { change(e.target.value); }} />
      <p id="today-note" role={problem === '' ? undefined : 'alert'} className={problem === '' ? 'small' : 'fault'}>{problem === '' ? 'Change it to see how the price moves.' : problem}</p>
    </div>
  );
}

function Field({ id, label, note, children }: { id: string; label: string; note?: string; children: ReactNode }) {
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {children}
      {note !== undefined && <p className="small" id={`${id}-note`}>{note}</p>}
    </div>
  );
}

/** Reads the form. Returns the new facts, or every problem in plain English. */
export function readForm(form: FormData, scenario: Scenario): { scenario: Scenario; profile: DebtProfile } | string[] {
  const problems: string[] = [];
  const text = (name: string): string => {
    const value = form.get(name);
    return typeof value === 'string' ? value.trim() : '';
  };
  const amount = (name: string, label: string): number => {
    const value = text(name).replace(/[$,\s]/g, '');
    if (!/^\d+(\.\d{1,2})?$/.test(value)) {
      problems.push(`${label}: enter a number, for example 1200.`);
      return 0;
    }
    return Number(value);
  };
  const optional = (name: string, label: string): number | undefined => (text(name) === '' ? undefined : amount(name, label));

  const { student } = scenario;
  const name = text('name');
  if (name === '' || name.length > 80) problems.push('Name: enter 1 to 80 letters.');
  const [award] = student.scholarships;
  const checkedOn = text('awardChecked');
  const scholarships: Scholarship[] = award
    ? [
        {
          ...award,
          minCredits: amount('awardCredits', 'Scholarship credits'),
          thisTermCents: dollars(amount('awardNow', 'Scholarship this term')),
          nextTermCents: dollars(amount('awardNext', 'Scholarship next term')),
          checkedOn: checkedOn === '' ? null : checkedOn,
        },
        ...student.scholarships.slice(1),
      ]
    : student.scholarships;

  const minCredits = optional('minCredits', 'Fewest credits');
  const maxCash = optional('maxCash', 'Most cash');
  const { minCredits: _oldCredits, maxCashNeededCents: _oldCash, ...limits } = student.limits;
  const next: Scenario = {
    ...scenario,
    student: {
      ...student,
      name,
      fictional: student.fictional && name === student.name,
      classes: student.classes.map((c) => ({ ...c, expectedGradePoints: amount(`grade-${c.id}`, c.name) })),
      pell: { ...student.pell, scheduledAwardCents: dollars(amount('pell', 'Pell Grant')) },
      loans: { ...student.loans, requested: { subsidizedCents: dollars(amount('subsidized', 'Subsidized loan')), unsubsidizedCents: dollars(amount('unsubsidized', 'Unsubsidized loan')) } },
      scholarships,
      record: {
        ...student.record,
        attemptedCredits: amount('attempted', 'Credits attempted'),
        completedCredits: amount('completed', 'Credits completed'),
        gpa: amount('gpa', 'GPA'),
      },
      onAidWarning: form.get('warning') === 'on',
      limits: { ...limits, ...(minCredits === undefined ? {} : { minCredits }), ...(maxCash === undefined ? {} : { maxCashNeededCents: dollars(maxCash) }) },
    },
  };
  const nextProfile: DebtProfile = {
    college: text('college'),
    major: text('major'),
    state: text('state').toUpperCase(),
    degreeType: text('degree') === 'bachelors' ? 'bachelors' : 'associates',
    familyIncome: amount('income', 'Family income'),
  };
  if (problems.length === 0) problems.push(...findProblems(next));
  return problems.length > 0 ? problems : { scenario: next, profile: nextProfile };
}

export function DetailsForm({ portal, onSaved }: { portal: Portal; onSaved: (notice: string) => void }) {
  const { scenario, profile, edited } = portal;
  const { student } = scenario;
  const [award] = student.scholarships;
  const [problems, setProblems] = useState<string[]>([]);
  const summary = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (problems.length > 0) summary.current?.focus();
  }, [problems]);

  const save = (event: SyntheticEvent<HTMLFormElement>): void => {
    event.preventDefault();
    const result = readForm(new FormData(event.currentTarget), scenario);
    if (Array.isArray(result)) setProblems(result);
    else {
      portal.edit(result.scenario, result.profile);
      onSaved('Details saved. Every cost now uses them.');
    }
  };
  const amountField = (name: string, label: string, value: string, note?: string) => (
    <Field id={name} label={label} {...(note === undefined ? {} : { note })}>
      <input id={name} name={name} inputMode="decimal" autoComplete="off" defaultValue={value} {...(note === undefined ? {} : { 'aria-describedby': `${name}-note` })} />
    </Field>
  );

  return (
    <details className="details" open={problems.length > 0 || undefined}>
      <summary>Edit the student’s details</summary>
      <form onSubmit={save} noValidate>
        <p>Changes stay in this browser tab and are erased when you close it. {edited && <strong>You are using your own details.</strong>}</p>
        {problems.length > 0 && (
          <div className="problems" role="alert" tabIndex={-1} ref={summary}>
            <p><strong>Nothing was saved. Please fix this first:</strong></p>
            <ul>{problems.map((p) => <li key={p}>{p}</li>)}</ul>
          </div>
        )}
        <fieldset>
          <legend>Student</legend>
          <Field id="name" label="Name"><input id="name" name="name" autoComplete="off" defaultValue={student.name} /></Field>
          {student.classes.map((c) => (
            <Field key={c.id} id={`grade-${c.id}`} label={`${c.name}: expected grade`}>
              <select id={`grade-${c.id}`} name={`grade-${c.id}`} defaultValue={String(GRADES.find(([, name]) => name === gradeName(c.expectedGradePoints))?.[0] ?? 0)}>
                {GRADES.map(([value, name]) => <option key={value} value={value}>{name}</option>)}
              </select>
            </Field>
          ))}
        </fieldset>
        <fieldset>
          <legend>Aid this year</legend>
          {amountField('pell', 'Pell Grant for the full year ($)', money(student.pell.scheduledAwardCents), 'At most 7,395 for 2026-27.')}
          {amountField('subsidized', 'Subsidized loan asked for ($)', money(student.loans.requested.subsidizedCents))}
          {amountField('unsubsidized', 'Unsubsidized loan asked for ($)', money(student.loans.requested.unsubsidizedCents))}
          {award && (
            <>
              {amountField('awardNow', `${award.name}: this term ($)`, money(award.thisTermCents))}
              {amountField('awardNext', `${award.name}: next term ($)`, money(award.nextTermCents))}
              {amountField('awardCredits', `${award.name}: credits needed`, String(award.minCredits))}
              <Field id="awardChecked" label={`${award.name}: day credits are checked`} note="Leave empty if they are checked at the end of the term.">
                <input id="awardChecked" name="awardChecked" type="date" defaultValue={award.checkedOn ?? ''} aria-describedby="awardChecked-note" />
              </Field>
            </>
          )}
        </fieldset>
        <fieldset>
          <legend>Record so far</legend>
          {amountField('attempted', 'Credits attempted', String(student.record.attemptedCredits))}
          {amountField('completed', 'Credits completed', String(student.record.completedCredits))}
          {amountField('gpa', 'GPA', String(student.record.gpa))}
          <div className="field check"><input id="warning" name="warning" type="checkbox" defaultChecked={student.onAidWarning} /><label htmlFor="warning">Already on a financial aid warning</label></div>
        </fieldset>
        <fieldset>
          <legend>Limits (optional)</legend>
          {amountField('minCredits', 'Fewest credits the student can have', String(student.limits.minCredits ?? ''), 'For example 12 for a visa, a team or housing.')}
          {amountField('maxCash', 'Most cash the student can find this term ($)', student.limits.maxCashNeededCents === undefined ? '' : money(student.limits.maxCashNeededCents))}
        </fieldset>
        <fieldset>
          <legend>For the debt estimate</legend>
          <Field id="college" label="Real college to use for costs" note="GradBuddy only knows real colleges, so the demo college needs a stand-in."><input id="college" name="college" autoComplete="off" defaultValue={profile.college} aria-describedby="college-note" /></Field>
          <Field id="major" label="Major"><input id="major" name="major" autoComplete="off" defaultValue={profile.major} /></Field>
          <Field id="degree" label="Degree">
            <select id="degree" name="degree" defaultValue={profile.degreeType}><option value="associates">Associate’s</option><option value="bachelors">Bachelor’s</option></select>
          </Field>
          <Field id="state" label="Home state (two letters)"><input id="state" name="state" maxLength={2} autoComplete="off" defaultValue={profile.state} /></Field>
          {amountField('income', 'Family income per year ($)', String(profile.familyIncome))}
        </fieldset>
        <p className="row">
          <button type="submit" className="button solid">Save details</button>
          <button type="button" className="button" onClick={() => { portal.reset(); onSaved('The demo student is back to the start.'); }}>Start again with the demo student</button>
        </p>
      </form>
    </details>
  );
}
