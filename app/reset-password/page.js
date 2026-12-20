'use client';
import { useEffect, useState } from 'react';
import { sb } from '@/lib/supabase-browser';
import { SimpleHeader, Footer } from '@/components/Chrome';

export default function ResetPassword() {
  const [ready, setReady] = useState(false), [pw, setPw] = useState(''), [msg, setMsg] = useState(''), [busy, setBusy] = useState(false);
  useEffect(() => {
    sb().auth.getSession().then(({ data }) => data.session && setReady(true));
    const { data: sub } = sb().auth.onAuthStateChange((e, s) => { if (s) setReady(true); });
    return () => sub.subscription.unsubscribe();
  }, []);
  async function save(e) {
    e.preventDefault(); setBusy(true);
    const { error } = await sb().auth.updateUser({ password: pw });
    setBusy(false);
    if (error) setMsg(error.message); else { setMsg('Password updated. Taking you back to the shop…'); setTimeout(() => (location.href = '/'), 1500); }
  }
  return (<>
    <SimpleHeader />
    <main className="wrap" style={{ maxWidth: 440 }}>
      <h1 className="page-title">Set a new password</h1>
      <div className="panel">
        {!ready ? <p className="empty">Open this page from the link in your password reset email.</p> :
          <form onSubmit={save}>
            <label className="field"><span>New password (at least 6 characters)</span><input type="password" minLength={6} required autoComplete="new-password" value={pw} onChange={e => setPw(e.target.value)} /></label>
            <button className="btn btn-block" disabled={busy}>{busy ? 'Saving…' : 'Save password'}</button>
          </form>}
        {msg && <p className="msg" role="status">{msg}</p>}
      </div>
    </main>
    <Footer />
  </>);
}
