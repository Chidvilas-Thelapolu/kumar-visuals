'use client';
import { useEffect, useState } from 'react';
import { createClient } from '@supabase/supabase-js';
const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
const btn = { background: '#8b5a3c', color: '#fbf3e6', border: 0, borderRadius: 10, padding: '12px 18px', fontWeight: 700, cursor: 'pointer', margin: 4 };
const card = { background: '#fbf3e6', border: '1px solid #dcc3a0', borderRadius: 14, padding: 20, maxWidth: 560, margin: '40px auto' };

export default function OrderPage({ params }) {
  const [data, setData] = useState(null), [msg, setMsg] = useState('Checking your payment…');
  async function headers() {
    const { data: s } = await sb.auth.getSession();
    if (!s.session) { location.href = '/'; return null; }
    return { Authorization: 'Bearer ' + s.session.access_token };
  }
  async function load(sync) {
    const h = await headers(); if (!h) return;
    if (sync) await fetch(`/api/orders/${params.id}`, { method: 'POST', headers: h }); // server asks Razorpay directly
    const d = await (await fetch(`/api/orders/${params.id}`, { headers: h })).json();
    setData(d);
    return d;
  }
  useEffect(() => {
    let tries = 0, timer;
    const tick = async () => {
      const d = await load(true);
      if (!d || d.error) { setMsg(d?.error || 'Order not found'); return; }
      if (d.status === 'paid') { setMsg('Payment successful ✅ Your files are ready.'); return; }
      if (d.status === 'failed') { setMsg('Payment failed or was cancelled. No money was taken for a paid order, and no files were unlocked.'); return; }
      if (++tries < 20) timer = setTimeout(tick, 3000); else setMsg('Payment is still pending. Your files unlock automatically once Razorpay confirms it; check My Purchases shortly.');
    };
    tick();
    return () => clearTimeout(timer);
  }, [params.id]);

  async function download(id) {
    const h = await headers(); if (!h) return;
    const d = await (await fetch('/api/download?id=' + id, { headers: h })).json();
    d.url ? window.open(d.url, '_blank') : alert(d.error);
  }
  return (
    <div style={{ padding: 16, background: 'linear-gradient(#f3e6d0,#e6d0b0)', minHeight: '100vh', color: '#5a3825' }}>
      <div style={card}>
        <h2 style={{ marginTop: 0 }}>Order {params.id.slice(-8)}</h2>
        <p>{msg}</p>
        {data?.status === 'paid' && data.items.map(i => (
          <p key={i.id}>{i.title} <button style={btn} onClick={() => download(i.id)}>{i.kind === 'link' ? 'Open link' : 'Download Now'}</button></p>))}
        <a href="/" style={{ color: '#8b5a3c' }}>Back to Kumar Visuals · My Purchases</a>
      </div>
    </div>);
}
