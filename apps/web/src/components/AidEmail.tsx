'use client';

import type { AidEmail as Email } from '@before-you-drop/engine';
import { useRef, useState } from 'react';

export function AidEmail({ email }: { email: Email }) {
  const [message, setMessage] = useState('');
  const body = useRef<HTMLTextAreaElement>(null);
  const copy = async (): Promise<void> => {
    const text = `Subject: ${email.subject}\n\n${body.current?.value ?? email.body}`;
    try {
      await navigator.clipboard.writeText(text);
      setMessage('Copied. Paste it into your email app.');
    } catch {
      body.current?.select();
      setMessage('Your browser blocked copying. The text is selected, so you can copy it yourself.');
    }
  };
  return (
    <section id="email" aria-labelledby="email-title">
      <h2 id="email-title">Email your aid office</h2>
      <p>Filled in from the numbers above by a fixed template, with no AI. Add your student ID, change anything you like, and send it yourself.</p>
      <div className="field"><p className="label">Subject</p><p>{email.subject}</p></div>
      <div className="field"><label htmlFor="email-body">Message</label><textarea id="email-body" ref={body} defaultValue={email.body} rows={22} /></div>
      <p className="row"><button type="button" className="button solid" onClick={() => { void copy(); }}>Copy email</button><span role="status">{message}</span></p>
    </section>
  );
}
