'use client';

import { dateInWords, joinNames, niceDate, type Option } from '@before-you-drop/engine';
import { BORROWING_EVENT, CHOOSE_EVENT, DROP_ATTRIBUTE, guardDropButtons, NEXT_LINK, NEXT_STEP, RESULTS_ATTRIBUTE, SCENARIO_ATTRIBUTE } from '@before-you-drop/panel';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { borrowingFor } from '../lib/askDebt.ts';
import type { StudentId } from '../lib/demo.ts';
import { gradeName } from '../lib/grades.ts';
import { useOpenPanel } from '../lib/panelHost.ts';
import { scenarioWithIdea, usePortal } from '../lib/session.ts';
import { readOption, stepFor } from '../lib/steps.ts';
import { STORY, STORY_EMAIL, type StoryStep } from '../lib/story.ts';
import { useExtension } from '../lib/useExtension.ts';
import { DetailsForm, TodayField } from './DetailsForm.tsx';
import { StoryPath } from './StoryPath.tsx';
import { Words } from './Words.tsx';
import { Crumb } from './parts.tsx';

/** `story` turns the page into the guided path. The page, the panel and the numbers stay the same. */
export function MyClasses({ id, story }: { id: StudentId; story?: StoryStep[] }) {
  const inStory = story !== undefined;
  const portal = usePortal(id, inStory);
  const router = useRouter();
  const panel = useOpenPanel();
  const extension = useExtension();
  const [notice, setNotice] = useState('');
  const message = useRef<HTMLDivElement>(null);
  const { scenario, done, planned, builtIn, edited, profile, update } = portal;
  const { student, school } = scenario;
  const nameOf = (classId: string): string => [...student.classes, ...school.lateClasses].find((c) => c.id === classId)?.name ?? classId;
  const added = school.lateClasses.filter((c) => done.addIds.includes(c.id));
  const enrolled = [...student.classes.filter((c) => !done.dropIds.includes(c.id)), ...added];
  const credits = enrolled.reduce((n, c) => n + c.credits, 0);

  // The panel that needs no installation. It is the same code the extension runs.
  useEffect(() => (builtIn ? guardDropButtons({ owner: 'page' }) : undefined), [builtIn]);

  // The panel tells the page which option the student picked.
  useEffect(() => {
    const onChoose = (event: Event): void => {
      const option: Option | null = event instanceof CustomEvent ? readOption(event.detail, scenario) : null;
      if (!option) return;
      if (inStory) {
        router.push(STORY_EMAIL); // Nina writes to the aid office first, so nothing is changed yet.
        return;
      }
      setNotice(option.kind === 'keep' ? 'You kept every class. Nothing was changed.' : '');
      update(stepFor(option, student.today));
      message.current?.focus();
    };
    document.addEventListener(CHOOSE_EVENT, onChoose);
    return () => { document.removeEventListener(CHOOSE_EVENT, onChoose); };
  }, [scenario, student.today, update, inStory, router]);

  // One more line for the open panel: what borrowing the loss could add. The panel never waits for it.
  const openClass = panel?.classId;
  useEffect(() => {
    if (openClass === undefined || edited) return; // Someone's own details are only sent when they agree.
    const stop = new AbortController();
    void borrowingFor(scenarioWithIdea({ scenario, done }, [openClass]), openClass, profile, stop.signal).then((answer) => {
      if (answer && !stop.signal.aborted) document.dispatchEvent(new CustomEvent(BORROWING_EVENT, { detail: JSON.stringify(answer) }));
    });
    return () => { stop.abort(); };
  }, [openClass, edited, scenario, done, profile]);

  const drop = (classId: string): void => {
    setNotice('');
    update({ done: { ...done, dropIds: [...done.dropIds, classId] }, planned: null });
    message.current?.focus();
  };

  const changed = done.dropIds.length > 0 || planned !== null;
  return (
    <div {...{ [SCENARIO_ATTRIBUTE]: JSON.stringify(scenarioWithIdea(portal, [])), [RESULTS_ATTRIBUTE]: `/students/${id}/results` }}>
      {!inStory && <Crumb href="/">All students</Crumb>}
      <div className="headline">
        <div>
          <h1>{student.name}</h1>
          <p>{school.name}</p>
          {!edited && <p>{student.story}</p>}
        </div>
        {inStory ? <p className="day"><span className="small">Today in the demo</span>{dateInWords(student.today)}</p> : <TodayField portal={portal} />}
      </div>

      {!inStory && (
        <div className="mode">
          <p className="grow">
            {extension
              ? <><strong>The browser extension is on.</strong> It pauses the Drop buttons on this page.</>
              : builtIn
                ? <><strong>Before You Drop is on.</strong> Click Drop to see the real cost first.</>
                : <><strong>Before You Drop is off.</strong> Drop works at once, as on most college sites.</>}
          </p>
          {!extension && (
            <button type="button" role="switch" aria-checked={builtIn} className="switch" onClick={() => { update({ builtIn: !builtIn }); }}>
              <span aria-hidden="true" />Try without installing
            </button>
          )}
        </div>
      )}

      <div className="message" role="status" tabIndex={-1} ref={message} data-empty={!changed && notice === ''}>
        {done.dropIds.length > 0 && (
          <p><strong>{joinNames(done.dropIds.map(nameOf))} dropped on {niceDate(student.today)}.</strong> {added.length > 0 && `You joined ${joinNames(added.map((c) => c.name))}, which starts ${niceDate(added[0]?.startDate ?? student.today)}. `}This is a demo, so no real school was told.</p>
        )}
        {planned && <p><strong>Nothing is dropped yet.</strong> Your plan: {planned.kind === 'withdraw' ? 'withdraw from every class' : `drop ${joinNames(planned.dropIds.map(nameOf))}`}{planned.addIds.length > 0 && ` and join ${joinNames(planned.addIds.map(nameOf))}`} on {niceDate(planned.date)}. Keep going to class until then.</p>}
        {notice !== '' && !changed && <p><strong>{notice}</strong></p>}
        {changed && (
          <>
            <p><strong>{NEXT_STEP}</strong> <Link href={`/students/${id}/results${planned ? `?drop=${planned.dropIds.join(',')}` : ''}#email`}>{NEXT_LINK}</Link></p>
            <p className="row"><button type="button" className="button" onClick={() => { portal.undo(); setNotice('Undone. Every class is back.'); }}>Undo</button></p>
          </>
        )}
      </div>

      <section aria-labelledby="classes">
        <div className="headline">
          <h2 id="classes">My classes</h2>
          <p><strong>{credits} credits</strong>{credits < school.fullTimeCredits && <> (full-time is {school.fullTimeCredits})</>}</p>
        </div>
        <p className="small">New to US credits? {school.fullTimeCredits} credits is usually full-time, about {Math.round(school.fullTimeCredits / 3)} classes.</p>
        {enrolled.length === 0 ? (
          <p className="empty">You have no classes left this term. Undo to start again.</p>
        ) : (
          <ul className="classes">
            {enrolled.map((c) => {
              const late = added.some((a) => a.id === c.id);
              return (
                <li key={c.id}>
                  <div>
                    <h3>{c.name}</h3>
                    <p>{c.credits} credits. {late ? `Starts ${niceDate(c.startDate)}` : `Expected grade: ${gradeName(c.expectedGradePoints)}`}{planned?.dropIds.includes(c.id) === true && `. Planned drop: ${niceDate(planned.date)}`}</p>
                  </div>
                  {!late && <button type="button" className={inStory && c.id === STORY.classId ? 'button drop spot' : 'button drop'} {...{ [DROP_ATTRIBUTE]: c.id }} onClick={() => { drop(c.id); }}>Drop<span className="hidden"> {c.name}</span></button>}
                </li>
              );
            })}
          </ul>
        )}
        {!inStory && <p><Link href={`/students/${id}/results`}>See every option and its cost</Link></p>}
      </section>
      <Words />

      {story
        ? <StoryPath steps={story} portal={portal} panel={panel} />
        : <DetailsForm key={JSON.stringify([scenario, profile])} portal={portal} onSaved={(text) => { setNotice(text); message.current?.focus(); }} />}
    </div>
  );
}
