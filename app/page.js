'use client';
import { useEffect, useState } from 'react';
import { createClient } from '@supabase/supabase-js';

const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
const card = { background: '#fbf3e6', border: '1px solid #dcc3a0', borderRadius: 14, padding: 18 };
const btn = { background: '#8b5a3c', color: '#fbf3e6', border: 0, borderRadius: 10, padding: '10px 16px', fontWeight: 700, cursor: 'pointer' };
const input = { width: '100%', boxSizing: 'border-box', padding: 12, borderRadius: 8, border: '1px solid #c9a57b', background: '#fffaf2', color: '#5a3825', marginBottom: 10, fontSize: 15 };

export default function Home() {
  const [session, setSession] = useState(undefined); // undefined = still checking
  useEffect(() => {
    sb.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: sub } = sb.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => sub.subscription.unsubscribe();
  }, []);
  if (session === undefined) return <p style={{ padding: 40, textAlign: 'center' }}>Loading…</p>;
  if (!session) return <Login />;
  return <Store session={session} />;
}

function Logo() {
  return (<div style={{ textAlign: 'center' }}>
    <img src="/logo.png" alt="Kumar Visuals logo" style={{ height: 120 }} />
    <h1 style={{ margin: '8px 0 0', color: '#3b1f10' }}>Kumar Visuals</h1>
  </div>);
}

function Login() {
  const [mode, setMode] = useState('signin');
  const [email, setEmail] = useState(''), [pw, setPw] = useState('');
  const [msg, setMsg] = useState(''), [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault(); setBusy(true); setMsg('');
    const res = mode === 'signin'
      ? await sb.auth.signInWithPassword({ email, password: pw })
      : await sb.auth.signUp({ email, password: pw, options: { emailRedirectTo: location.origin } });
    setBusy(false);
    if (res.error) setMsg(res.error.message);
    else if (mode === 'signup' && !res.data.session) setMsg('Account created. Check your email to confirm, then sign in.');
  }
  async function google() {
    const { error } = await sb.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: location.origin } });
    if (error) setMsg(error.message);
  }
  const tab = m => ({ ...btn, flex: 1, background: mode === m ? '#8b5a3c' : '#c9a57b', color: mode === m ? '#fbf3e6' : '#4a2c1a' });

  return (
    <div style={{ maxWidth: 400, margin: '40px auto', padding: 20 }}>
      <Logo />
      <div style={{ ...card, marginTop: 20 }}>
        <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
          <button style={tab('signin')} onClick={() => setMode('signin')}>Sign in</button>
          <button style={tab('signup')} onClick={() => setMode('signup')}>Create account</button>
        </div>
        <form onSubmit={submit}>
          <input style={input} type="email" required placeholder="Email" value={email} onChange={e => setEmail(e.target.value)} />
          <input style={input} type="password" required minLength={6} placeholder="Password (min 6 characters)" value={pw} onChange={e => setPw(e.target.value)} />
          <button style={{ ...btn, width: '100%' }} disabled={busy}>{busy ? 'Please wait…' : mode === 'signin' ? 'Sign in' : 'Create account'}</button>
        </form>
        <div style={{ textAlign: 'center', margin: '16px 0', color: '#8a6a50', fontSize: 14 }}>or</div>
        <button onClick={google} style={{ ...btn, width: '100%', background: '#fffaf2', color: '#3b1f10', border: '1px solid #c9a57b' }}>
          Continue with Google
        </button>
        {msg && <p style={{ color: '#8b5a3c', fontSize: 14, marginBottom: 0 }}>{msg}</p>}
      </div>
    </div>
  );
}

function Store({ session }) {
  const [products, setProducts] = useState([]), [cart, setCart] = useState([]), [mine, setMine] = useState([]);
  const [tab, setTab] = useState('shop'), [paying, setPaying] = useState(false), [orders, setOrders] = useState([]);
  const auth = { Authorization: 'Bearer ' + session.access_token };
  const name = session.user.email;

  useEffect(() => { fetch('/api/products').then(r => r.json()).then(setProducts); loadMine(); }, []);
  function loadMine() {
    fetch('/api/download', { headers: auth }).then(r => r.json()).then(d => setMine(Array.isArray(d) ? d : []));
    fetch('/api/orders', { headers: auth }).then(r => r.json()).then(d => setOrders(Array.isArray(d) ? d : []));
  }
  const owned = id => mine.some(m => m.id === id);
  const total = cart.reduce((s, id) => s + (products.find(p => p.id === id)?.price_inr || 0), 0);

  async function checkout() {
    if (paying) return;
    setPaying(true);
    try {
      const o = await (await fetch('/api/create-order', { method: 'POST', headers: { ...auth, 'Content-Type': 'application/json' }, body: JSON.stringify({ ids: cart }) })).json();
      if (o.error) return alert(o.error);
      await new Promise(res => { if (window.Razorpay) return res(); const s = document.createElement('script'); s.src = 'https://checkout.razorpay.com/v1/checkout.js'; s.onload = res; document.body.appendChild(s); });
      const rz = new window.Razorpay({
        key: o.key, order_id: o.order_id, amount: o.amount, currency: 'INR', name: 'Kumar Visuals', description: 'Digital files', prefill: { email: o.email },
        theme: { color: '#8b5a3c' },
        handler: async r => {
          // Browser only sends the payment proof. The server verifies it and unlocks files.
          await fetch('/api/verify-payment', { method: 'POST', headers: { ...auth, 'Content-Type': 'application/json' }, body: JSON.stringify(r) });
          location.href = '/order/' + r.razorpay_order_id;
        },
        modal: { ondismiss: () => { setPaying(false); } },
      });
      rz.on('payment.failed', () => { setPaying(false); alert('Payment failed. You were not charged for unlocked files; please try again.'); });
      rz.open();
    } finally { /* setPaying(false) is handled by dismiss/failure; success navigates away */ }
  }
  async function download(id) {
    const d = await (await fetch('/api/download?id=' + id, { headers: auth })).json();
    d.url ? window.open(d.url, '_blank') : alert(d.error);
  }

  return (
    <div style={{ maxWidth: 960, margin: '0 auto', padding: 20 }}>
      <header style={{ background: '#fbf3e6', border: '1px solid #dcc3a0', borderBottom: '4px solid #8b5a3c', borderRadius: 16, padding: '10px 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <img src="/logo.png" alt="Kumar Visuals logo" style={{ height: 72 }} />
          <div><h1 style={{ margin: 0, color: '#3b1f10' }}>Kumar Visuals</h1>
            <a href="https://instagram.com/kumar.visuals_" style={{ color: '#8b5a3c', fontSize: 14 }}>@kumar.visuals_</a></div>
        </div>
        <nav style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
          <button style={btn} onClick={() => setTab('shop')}>Shop</button>
          <button style={btn} onClick={() => setTab('cart')}>Cart ({cart.length})</button>
          <button style={btn} onClick={() => setTab('mine')}>My Purchases</button>
          <button style={{ ...btn, background: '#c9a57b', color: '#4a2c1a' }} onClick={() => sb.auth.signOut()}>Logout</button>
        </nav>
      </header>

      <div style={{ ...card, marginTop: 18, display: 'flex', gap: 18, alignItems: 'center', flexWrap: 'wrap' }}>
        <img src="/kumar.jpg" alt="Kumar" style={{ width: 150, height: 150, borderRadius: '50%', objectFit: 'cover', border: '4px solid #8b5a3c' }} />
        <div style={{ flex: 1, minWidth: 220 }}>
          <h2 style={{ margin: '0 0 6px' }}>Hi, I’m Kumar 👋</h2>
          <p style={{ margin: 0, color: '#8a6a50' }}>Visual creator behind <b>@kumar.visuals_</b>. Grab the presets, files and links I use in my own work, and get access after your payment is verified.</p>
        </div>
      </div>
      <p style={{ color: '#8a6a50', fontSize: 14 }}>Logged in as {name}</p>

      {tab === 'shop' && (
        <div style={{ ...card, marginTop: 10, textAlign: 'center' }}>
          <img src="/product.jpg" alt="30+ Text Animation Pack" style={{ width: '100%', maxWidth: 640, borderRadius: 12 }} />
          {products.slice(0, 1).map(p => (
            <div key={p.id} style={{ marginTop: 14 }}>
              <h2 style={{ margin: '0 0 6px' }}>{p.title}</h2>
              <p style={{ color: '#8a6a50' }}>{p.description}</p>
              <p><b style={{ fontSize: 22 }}>₹{p.price_inr}</b></p>
              {owned(p.id)
                ? <p>✅ You own this. Open My Purchases to download it.</p>
                : <button style={btn} disabled={cart.includes(p.id)} onClick={() => setCart([p.id])}>{cart.includes(p.id) ? 'In cart' : 'Buy now'}</button>}
            </div>))}
          {!products.length && <p>Product coming soon.</p>}
        </div>)}

      {tab === 'cart' && (
        <div style={{ ...card, marginTop: 10 }}>
          {!cart.length && 'Cart is empty'}
          {cart.map(id => { const p = products.find(x => x.id === id); return (
            <p key={id}>{p?.title} – ₹{p?.price_inr} <a href="#" onClick={e => { e.preventDefault(); setCart(cart.filter(c => c !== id)); }}>remove</a></p>); })}
          {cart.length > 0 && <><h3>Total ₹{total}</h3><button style={btn} onClick={checkout}>Pay now</button></>}
        </div>)}

      {tab === 'mine' && (
        <div style={{ ...card, marginTop: 10 }}>
          <h3 style={{ marginTop: 0 }}>My files</h3>
          {!mine.length && <p>No purchases yet.</p>}
          {mine.map(m => (<p key={m.id}>{m.title} <button style={btn} onClick={() => download(m.id)}>{m.kind === 'link' ? 'Open link' : 'Download'}</button></p>))}
          <h3>Order history</h3>
          {!orders.length && <p>No orders yet.</p>}
          {orders.map(o => (<p key={o.razorpay_order_id}>₹{o.amount} · {o.titles.join(', ')} · <b>{o.status}</b> · <a href={'/order/' + o.razorpay_order_id} style={{ color: '#8b5a3c' }}>details</a></p>))}
        </div>)}

      <footer style={{ marginTop: 40, background: '#8b5a3c', color: '#f3e6d0', borderRadius: 14, padding: 16, textAlign: 'center', fontSize: 14 }}>
        © Kumar Visuals · <a href="https://instagram.com/kumar.visuals_" style={{ color: '#f3e6d0' }}>@kumar.visuals_</a>
      </footer>
    </div>);
}
