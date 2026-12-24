import { solve, usd } from '@before-you-drop/engine';
import { headingFor } from '@before-you-drop/panel';
import Link from 'next/link';
import { Shell } from '../components/Shell.tsx';
import { demoStudent, STUDENT_IDS } from '../lib/demo.ts';

export default function Home() {
  const students = STUDENT_IDS.map((id) => {
    const { scenario } = demoStudent(id);
    const { idea, best } = solve(scenario);
    return { id, scenario, idea: idea?.outcome, best: best?.outcome };
  });
  const [first] = students;

  return (
    <Shell place="product">
      <section className="hero">
        <div>
          <h1>The Drop button does not show the price.</h1>
          <p className="lead">Dropping one class can cut a grant, end a scholarship and shrink the next loan. We pause the click, show what it could cost, and find the cheapest alternative.</p>
          <p className="row"><Link className="button go start" href="/story">See Nina’s story</Link><span className="small">5 steps, under a minute</span></p>
        </div>
        {first?.idea && first.best && (
          <div className="ticket">
            <p><span>{first.idea.title} today</span><strong>{usd(first.idea.totalCostCents)}</strong></p>
            <p className="gain"><span>{headingFor(first.best, first.scenario.student.today)}</span><strong>{usd(first.best.totalCostCents)}</strong></p>
            <p className="small">Estimates for {first.scenario.student.name}, a made-up student. Part of the first amount is a risk, not a certain cost.</p>
          </div>
        )}
      </section>

      <section aria-labelledby="pick">
        <h2 id="pick">Or try it yourself</h2>
        <p>Pick a student and click Drop on one of their classes. They use a separate, made-up college portal. There is nothing to install.</p>
        <ul className="students">
          {students.map(({ id, scenario: { student, school } }) => (
            <li key={id}>
              <Link href={`/students/${id}`}>
                <strong>{student.name}</strong>
                <span>{student.story}</span>
                <span className="small">{school.name}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </Shell>
  );
}
