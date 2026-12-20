'use client';
import { useEffect, useState } from 'react';
import { sb, authHeaders } from '@/lib/supabase-browser';
import { SimpleHeader, Footer } from '@/components/Chrome';
import { SITE } from '@/lib/site';

export default function OrderPage({ params }) {
  const [data, setData] = useState(null);
  const [state, setState] = useState('checking'); // checking | paid | failed | pending | error
  const [msg, setMsg] = useState('Confirming your payment with Razorpay…');
  const [toast, setToast] = useState('');

  useEffect(() => {
    let tries = 0, timer, alive = true;
    const tick = async () => {
      const h = await authHeaders();
      if (!h) { location.href = '/'; return; }
      await fetch(`/api/orders/${params.id}`, { method: 'POST', headers: h }).catch(() => {}); // server asks Razorpay directly
      const d = await fetch(`/api/orders/${params.id}`, { headers: h }).then(r => r.json()).catch(() => null);
      if (!alive) return;
      setData(d);
      if (!d || d.error) { setState('error'); setMsg(d?.error || 'We could not load this order.'); return; }
      if (d.status === 'paid') { setState('paid'); setMsg('Payment received. Your files are ready.'); return; }
      if (d.status === 'failed') { setState('failed'); setMsg('This payment failed or was cancelled, so nothing was unlocked. If money left your account, it is refunded automatically by your bank or Razorpay.'); return; }
      if (d.status === 'amount_mismatch') { setState('failed'); setMsg(`The amount paid didn’t match this order, so it needs a manual check. Email ${SITE.email} with the reference below.`); return; }
      if (++tries < 20) timer = setTimeout(tick, 3000);
      else { setState('pending'); setMsg('Your payment is still being confirmed. Files unlock automatically once it clears; check My purchases in a few minutes.'); }
    };
    tick();
    return () => { alive = false; clearTimeout(timer); };
  }, [params.id]);

  async function download(id) {
    const h = await authHeaders(); if (!h) return (location.href = '/');
    const d = await fetch('/api/download?id=' + id, { headers: h }).then(r => r.json()).catch(() => ({}));
    if (d.url) { setToast('Starting your download…'); location.href = d.url; }
    else setToast(d.error || 'Download failed. Please try again.');
  }

  const dot = state === 'paid' ? 'dot ok' : state === 'failed' || state === 'error' ? 'dot bad' : 'dot';
  return (<>
    <SimpleHeader />
    <main className="wrap" style={{ maxWidth: 640 }}>
      <h1 className="page-title">{state === 'paid' ? 'Thanks for your order' : state === 'failed' ? 'Payment not completed' : 'Your order'}</h1>
      <div className="panel">
        <div className="status"><span className={dot} aria-hidden="true" /><p role="status">{msg}</p></div>
        {state === 'paid' && data.items.map(i => (
          <div className="row" key={i.id} style={{ marginTop: 12 }}>
            <b>{i.title}</b>
            <button className="btn btn-small" onClick={() => download(i.id)}>{i.kind === 'link' ? 'Open link' : 'Download'}</button>
          </div>))}
        <p className="meta" style={{ color: 'var(--muted)', fontSize: 14, marginTop: 18 }}>
          Order ref {params.id}{data?.amount ? ` · ₹${data.amount}` : ''}
        </p>
      </div>
      <p style={{ marginTop: 18 }}>
        <a href="/#purchases">My purchases</a>{state === 'failed' && <> · <a href="/">Try again</a></>}
      </p>
    </main>
    <Footer />
    {toast && <div className="toast" role="status">{toast}</div>}
  </>);
}
