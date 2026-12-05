import {
  Form,
  Link,
  redirect,
  useActionData,
  useNavigation,
  useSearchParams,
  type ActionFunctionArgs,
} from 'react-router';
import { useEffect, useRef, useState } from 'react';
import { sameOrigin, safeReturn, sendCode, verifyCode, sessionHeader } from '../server/auth.server.ts';

export async function action({ request }: ActionFunctionArgs) {
  sameOrigin(request);
  const form = await request.formData();
  const email = String(form.get('email') ?? '').trim();
  const back = safeReturn(form.get('returnTo'));
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    return { email: '', message: 'Enter a valid email address.', sentAt: 0 };
  if (form.get('intent') === 'send') {
    await sendCode(email);
    return {
      email,
      message: 'If this address has an invitation, its sign-in code is in the inbox.',
      sentAt: Date.now(),
    };
  }
  const code = String(form.get('code') ?? '');
  if (!/^\d{6}$/.test(code)) return { email, message: 'Enter the six-digit code.', sentAt: 0 };
  const { session, message } = await verifyCode(email, code);
  if (session)
    throw redirect(back, {
      headers: { 'Set-Cookie': sessionHeader(request, session.access_token, session.expires_in) },
    });
  return { email, message, sentAt: 0 };
}
export default function SignIn() {
  const data = useActionData<typeof action>();
  const nav = useNavigation();
  const [params] = useSearchParams();
  const [address, setAddress] = useState('');
  const [codeStep, setStep] = useState(false);
  const [code, setCode] = useState('');
  const [sent, setSent] = useState(0);
  const [now, setNow] = useState(Date.now);
  const field = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (data?.email) {
      setAddress(data.email);
      setStep(true);
      setCode('');
      if (data.sentAt) setSent(data.sentAt);
    }
  }, [data]);
  useEffect(() => {
    if (codeStep) field.current?.focus();
  }, [codeStep, data]);
  useEffect(() => {
    if (!codeStep) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [codeStep]);
  const remaining = Math.max(0, Math.ceil((sent + 600000 - now) / 1000));
  const resend = Math.max(0, Math.ceil((sent + 30000 - now) / 1000));
  return (
    <main className="auth-page">
      <section className="review-card">
        <p>Nestfolio</p>
        <h1>{codeStep ? 'Enter your code' : 'Sign in to your workspace'}</h1>
        <p>{codeStep ? 'Use the six-digit code from your email.' : 'Enter your invited email address.'}</p>
        <Form method="post">
          <input type="hidden" name="returnTo" value={params.get('returnTo') ?? '/today'} />
          <label>
            Email{' '}
            <input
              type="email"
              name="email"
              required
              autoComplete="email"
              value={address}
              readOnly={codeStep && Boolean(data?.email)}
              onChange={(e) => setAddress(e.target.value)}
            />
          </label>
          {codeStep && (
            <>
              <label>
                Sign-in code{' '}
                <span className="code-entry">
                  <span className="code-boxes" aria-hidden="true">
                    {Array.from({ length: 6 }, (_, i) => (
                      <span key={i}>{code[i] ?? ''}</span>
                    ))}
                  </span>
                  <input
                    ref={field}
                    name="code"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    value={code}
                    onChange={(e) => {
                      const value = e.currentTarget.value.replace(/\D/g, '').slice(0, 6);
                      e.currentTarget.value = value;
                      setCode(value);
                      if (value.length === 6) e.currentTarget.form?.requestSubmit();
                    }}
                  />
                </span>
              </label>
              {sent > 0 && (
                <p>
                  Code expires in {Math.floor(remaining / 60)}m {remaining % 60}s.
                </p>
              )}
            </>
          )}
          <button name="intent" value={codeStep ? 'verify' : 'send'} disabled={nav.state !== 'idle'}>
            {codeStep ? 'Verify code' : 'Email a code'}
          </button>
          {codeStep && (
            <button name="intent" value="send" disabled={resend > 0 || nav.state !== 'idle'}>
              {resend > 0 ? `Resend in ${resend}s` : 'Send a new code'}
            </button>
          )}
        </Form>
        {!codeStep && <button onClick={() => setStep(true)}>I already have a code</button>}
        {data?.message && <p role="status">{data.message}</p>}
        <Link to="/sample/today">Explore read-only sample</Link>
      </section>
    </main>
  );
}
