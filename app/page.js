'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { sb, authHeaders } from '@/lib/supabase-browser';
import { Brand, Footer } from '@/components/Chrome';
import { SITE } from '@/lib/site';

// Effect names shown on the poster, laid out like clips on an editing timeline.
const CLIPS_V1 = [['Smooth Cross', 1.3], ['Shine', .8], ['Gradient Text', 1.4], ['Smooth Slide', 1.2], ['Bounce Text', 1.1], ['Metallic Text', 1.3], ['Creative', 1], ['Sparrow', .9]];
const CLIPS_V2 = [['Graphics', 1], ['Shadow Text', 1.2], ['Hero Text', 1.1], ['Neon Text', 1.1], ['Pop Text', .9], ['Super Trendy', 1.3], ['+ more', 1.4]];
const PENDING_KEY = 'kv_pending_buy';

export default function Home() {
  const [session, setSession] = useState(undefined);
  const [products, setProducts] = useState(null);
  const [owned, setOwned] = useState([]);
  const [orders, setOrders] = useState([]);
  const [view, setView] = useState('shop');
  const [authOpen, setAuthOpen] = useState(false);
  const [paying, setPaying] = useState(false);
  const [toast, setToast] = useState('');
  const toastTimer = useRef();

  const say = useCallback(t => {
    setToast(t); clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(''), 4500);
  }, []);

  useEffect(() => {
    sb().auth.getSession().then(({ data }) => setSession(data.session));
    const { data: sub } = sb().auth.onAuthStateChange((_e, s) => setSession(s));
    fetch('/api/products').then(r => r.json()).then(d => setProducts(Array.isArray(d) ? d : [])).catch(() => setProducts([]));
    if (location.hash === '#purchases') setView('purchases');
    return () => sub.subscription.unsubscribe();
  }, []);

  const loadMine = useCallback(async () => {
    const h = await authHeaders(); if (!h) { setOwned([]); setOrders([]); return []; }
    const [m, o] = await Promise.all([
      fetch('/api/download', { headers: h }).then(r => r.json()).catch(() => []),
      fetch('/api/orders', { headers: h }).then(r => r.json()).catch(() => []),
    ]);
    const mine = Array.isArray(m) ? m : [];
    setOwned(mine); setOrders(Array.isArray(o) ? o : []);
    return mine;
  }, []);

  useEffect(() => { if (session !== undefined) loadMine(); }, [session, loadMine]);

  const product = products?.[0];
  const isOwned = product && owned.some(m => m.id === product.id);

  const checkout = useCallback(async productId => {
    if (paying) return;
    setPaying(true);
    try {
      const h = await authHeaders();
      if (!h) { setAuthOpen(true); return setPaying(false); }
      const res = await fetch('/api/create-order', { method: 'POST', headers: { ...h, 'Content-Type': 'application/json' }, body: JSON.stringify({ ids: [productId] }) });
      const o = await res.json();
      if (!res.ok || o.error) { say(o.error || 'Could not start checkout.'); loadMine(); return setPaying(false); }
      await loadRazorpay();
      const rz = new window.Razorpay({
        key: o.key, order_id: o.order_id, amount: o.amount, currency: 'INR',
        name: SITE.name, description: product?.title || 'Digital download', image: location.origin + '/logo.png',
        prefill: { email: o.email }, theme: { color: '#c98a4b' },
        handler: async r => {
          // The browser only passes on the payment proof. The server verifies it with Razorpay and unlocks files.
          await fetch('/api/verify-payment', { method: 'POST', headers: { ...h, 'Content-Type': 'application/json' }, body: JSON.stringify(r) }).catch(() => {});
          location.href = '/order/' + r.razorpay_order_id;
        },
        modal: { ondismiss: () => setPaying(false) },
      });
      rz.on('payment.failed', e => say(e?.error?.description ? `Payment failed: ${e.error.description}` : 'Payment failed. No files were unlocked; you can try again.'));
      rz.open();
    } catch (e) {
      say(e.message === 'razorpay' ? 'Could not load the payment window. Check your connection and try again.' : 'Could not start checkout. Please try again.');
      setPaying(false);
    }
  }, [paying, product, say, loadMine]);

  // After signing in (including the Google redirect), finish the purchase the visitor started.
  useEffect(() => {
    if (!session || !products) return;
    const pending = sessionStorage.getItem(PENDING_KEY);
    if (!pending) return;
    sessionStorage.removeItem(PENDING_KEY);
    setAuthOpen(false);
    loadMine().then(mine => {
      if (mine.some(m => m.id === pending)) { say('You already own this pack.'); setView('purchases'); }
      else checkout(pending);
    });
  }, [session, products]); // eslint-disable-line react-hooks/exhaustive-deps

  function buy() {
    if (!product) return;
    if (!session) { sessionStorage.setItem(PENDING_KEY, product.id); setAuthOpen(true); return; }
    checkout(product.id);
  }

  async function download(id) {
    const h = await authHeaders(); if (!h) return setAuthOpen(true);
    const d = await fetch('/api/download?id=' + id, { headers: h }).then(r => r.json()).catch(() => ({}));
    if (d.url) { say('Starting your download…'); location.href = d.url; } // same tab: never blocked as a popup
    else say(d.error || 'Download failed. Please try again.');
  }

  function goPurchases() {
    if (!session) { setAuthOpen(true); return; }
    setView('purchases'); history.replaceState(null, '', '#purchases'); window.scrollTo(0, 0);
  }
  function goShop() { setView('shop'); history.replaceState(null, '', '/'); }

  return (
    <>
      <header className="top"><div className="wrap">
        <Brand />
        <nav>
          {view === 'purchases'
            ? <button className="btn btn-ghost btn-small" onClick={goShop}>Shop</button>
            : <button className="btn btn-ghost btn-small" onClick={goPurchases}>My purchases</button>}
          {session
            ? <button className="linkish" onClick={() => { sb().auth.signOut(); goShop(); }}>Sign out</button>
            : session === null && <button className="btn btn-small" onClick={() => setAuthOpen(true)}>Sign in</button>}
        </nav>
      </div></header>

      {view === 'purchases' && session
        ? <Purchases owned={owned} orders={orders} email={session.user.email} onDownload={download} onShop={goShop} />
        : <Shop product={product} loading={products === null} isOwned={isOwned} paying={paying} onBuy={buy} onDownload={download} />}

      <Footer />
      {authOpen && <Auth onClose={() => { setAuthOpen(false); sessionStorage.removeItem(PENDING_KEY); }} />}
      {toast && <div className="toast" role="status">{toast}</div>}
    </>
  );
}

function loadRazorpay() {
  return new Promise((res, rej) => {
    if (window.Razorpay) return res();
    const s = document.createElement('script');
    s.src = 'https://checkout.razorpay.com/v1/checkout.js';
    s.onload = res; s.onerror = () => { s.remove(); rej(new Error('razorpay')); };
    document.body.appendChild(s);
  });
}

function Shop({ product, loading, isOwned, paying, onBuy, onDownload }) {
  const off = product?.compare_at_inr > product?.price_inr ? Math.round(100 - (product.price_inr / product.compare_at_inr) * 100) : 0;
  return (
    <main>
      <section className="hero"><div className="wrap">
        <div className="reel"><img src="/product.jpg" alt="Preview of the 30+ Text Animation Pack: neon, metallic, gradient and bounce text styles" width="1000" height="563" /></div>
        <div className="pitch">
          <h1>{product?.title || '30+ Text Animation Pack'}</h1>
          <p className="desc">{product?.description || 'Animated caption and text templates (.mogrt) for Premiere Pro. Drop them on your timeline, type your words, done.'}</p>

          {product && <div className="price">
            <span className="now">₹{product.price_inr}</span>
            {off > 0 && <><s>₹{product.compare_at_inr}</s><span className="off">{off}% off</span></>}
          </div>}

          {loading && <p className="desc">Loading price…</p>}
          {!loading && !product && <p className="desc">This pack isn’t on sale right now. Check back soon or follow <a href={`https://instagram.com/${SITE.instagram}`}>@{SITE.instagram}</a>.</p>}

          {product && (isOwned
            ? <><p className="owned">You own this pack</p><button className="btn btn-block" onClick={() => onDownload(product.id)}>Download</button></>
            : <button className="btn btn-block" onClick={onBuy} disabled={paying}>{paying ? 'Opening payment…' : `Buy for ₹${product.price_inr}`}</button>)}

          {product && !isOwned && <p className="secure">
            <svg width="14" height="16" viewBox="0 0 14 16" aria-hidden="true"><path fill="currentColor" d="M7 0 0 3v5c0 4 3 7 7 8 4-1 7-4 7-8V3L7 0Zm-1 11.4L2.6 8 4 6.6l2 2 4-4L11.4 6 6 11.4Z"/></svg>
            Secure checkout by Razorpay. Pay with UPI, card or netbanking.
          </p>}

          <div className="facts">
            <span><b>Premiere Pro</b> .mogrt files</span>
            <span><b>HD</b> quality</span>
            <span><b>Lifetime</b> access</span>
          </div>
        </div>
      </div></section>

      <section className="wrap timeline" aria-labelledby="inside">
        <h2 id="inside">What’s in the pack</h2>
        <p className="sub">Over 30 text styles, ready to drag onto your sequence.</p>
        <div className="tl" role="img" aria-label={'Included styles: ' + [...CLIPS_V1, ...CLIPS_V2].map(c => c[0]).join(', ')}>
          <div className="tl-ruler" />
          <div className="tl-track v1">{CLIPS_V1.map(([n, w]) => <div key={n} className="clip" style={{ '--w': w }}>{n}</div>)}</div>
          <div className="tl-track v2">{CLIPS_V2.map(([n, w]) => <div key={n} className="clip" style={{ '--w': w }}>{n}</div>)}</div>
          <div className="tl-head" />
        </div>
      </section>

      <section className="section"><div className="wrap">
        <h2>How you get it</h2>
        <ol className="steps">
          <li><h3>Sign in</h3><p>Use your email or Google, so your purchase is saved to your account.</p></li>
          <li><h3>Pay ₹{product?.price_inr ?? 9}</h3><p>UPI, card or netbanking through Razorpay. Your payment is confirmed in seconds.</p></li>
          <li><h3>Download</h3><p>The zip unlocks right away. It stays in My purchases, so you can download it again any time.</p></li>
        </ol>
      </div></section>

      <section className="section"><div className="wrap">
        <div className="creator">
          <img src="/kumar.jpg" alt="Kumar" width="120" height="120" />
          <div>
            <h3>Made by Kumar</h3>
            <p>I edit the videos on <a href={`https://instagram.com/${SITE.instagram}`}>@{SITE.instagram}</a>. These are the text animations I use in my own edits, packed so you can use them in yours.</p>
          </div>
        </div>
      </div></section>

      <section className="section faq"><div className="wrap">
        <h2>Questions</h2>
        <details><summary>Which software do I need?</summary><p>Adobe Premiere Pro (2020 or newer recommended). Double-click a .mogrt file or drag it into the Essential Graphics panel to install it.</p></details>
        <details><summary>I paid but don’t see my download</summary><p>Most payments confirm in a few seconds. If yours shows as pending, wait a minute and open My purchases. If the money left your account and nothing unlocked within an hour, email <a href={`mailto:${SITE.email}`}>{SITE.email}</a> with your order reference.</p></details>
        <details><summary>Can I download it again later?</summary><p>Yes. Sign in with the same email and open My purchases. There’s no download limit.</p></details>
        <details><summary>Can I use these in client work?</summary><p>Yes, you can use them in your own and client videos. You can’t resell or share the template files themselves.</p></details>
      </div></section>
    </main>
  );
}

function Purchases({ owned, orders, email, onDownload, onShop }) {
  return (
    <main className="wrap">
      <h1 className="page-title">My purchases</h1>
      <div className="panel">
        <h2 style={{ fontSize: 20, marginBottom: 6 }}>Your files</h2>
        {!owned.length && <p className="empty">Nothing here yet. <button className="linkish" onClick={onShop}>Go to the shop</button> to get the pack.</p>}
        {owned.map(m => (
          <div className="row" key={m.id}>
            <b>{m.title}</b>
            <button className="btn btn-small" onClick={() => onDownload(m.id)}>{m.kind === 'link' ? 'Open link' : 'Download'}</button>
          </div>))}
      </div>

      <div className="panel" style={{ marginTop: 18 }}>
        <h2 style={{ fontSize: 20, marginBottom: 6 }}>Orders</h2>
        {!orders.length && <p className="empty">No orders yet.</p>}
        {orders.map(o => (
          <div className="row" key={o.razorpay_order_id}>
            <div>
              <div><b>₹{o.amount}</b> · {o.titles.join(', ') || 'Order'}</div>
              <div className="meta">{new Date(o.created_at).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })} · Ref {o.razorpay_order_id.slice(-8)}</div>
            </div>
            <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
              <span className={'badge ' + o.status}>{o.status === 'created' ? 'not paid' : o.status.replace('_', ' ')}</span>
              <a href={'/order/' + o.razorpay_order_id}>Details</a>
            </div>
          </div>))}
      </div>
      <p className="meta" style={{ color: 'var(--muted)', marginTop: 14, fontSize: 14 }}>Signed in as {email}</p>
    </main>
  );
}

function Auth({ onClose }) {
  const [mode, setMode] = useState('signin');
  const [email, setEmail] = useState(''), [pw, setPw] = useState('');
  const [msg, setMsg] = useState(''), [busy, setBusy] = useState(false);
  const first = useRef();
  useEffect(() => {
    first.current?.focus();
    const esc = e => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [onClose]);

  async function submit(e) {
    e.preventDefault(); setBusy(true); setMsg('');
    const res = mode === 'signin'
      ? await sb().auth.signInWithPassword({ email, password: pw })
      : await sb().auth.signUp({ email, password: pw, options: { emailRedirectTo: location.origin } });
    setBusy(false);
    if (res.error) setMsg(res.error.message === 'Invalid login credentials' ? 'Wrong email or password.' : res.error.message);
    else if (mode === 'signup' && !res.data.session) setMsg('Account created. Open the link we emailed you, then sign in here.');
    else onClose();
  }
  async function google() {
    const { error } = await sb().auth.signInWithOAuth({ provider: 'google', options: { redirectTo: location.origin } });
    if (error) setMsg(error.message);
  }
  async function reset() {
    if (!email) return setMsg('Type your email above first.');
    const { error } = await sb().auth.resetPasswordForEmail(email, { redirectTo: location.origin + '/reset-password' });
    setMsg(error ? error.message : 'Check your email for a link to set a new password.');
  }

  return (
    <div className="scrim" onMouseDown={e => e.target === e.currentTarget && onClose()}>
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="auth-title">
        <button className="x" onClick={onClose} aria-label="Close">×</button>
        <h2 id="auth-title">{mode === 'signin' ? 'Sign in' : 'Create your account'}</h2>
        <p className="sub">Your purchases are saved to this account.</p>
        <button className="btn btn-ghost btn-block" onClick={google}>
          <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>
          Continue with Google
        </button>
        <div className="or">or use email</div>
        <form onSubmit={submit}>
          <label className="field"><span>Email</span><input ref={first} type="email" required autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} /></label>
          <label className="field"><span>Password{mode === 'signup' && ' (at least 6 characters)'}</span><input type="password" required minLength={6} autoComplete={mode === 'signin' ? 'current-password' : 'new-password'} value={pw} onChange={e => setPw(e.target.value)} /></label>
          <button className="btn btn-block" disabled={busy}>{busy ? 'Please wait…' : mode === 'signin' ? 'Sign in' : 'Create account'}</button>
        </form>
        {msg && <p className="msg" role="alert">{msg}</p>}
        <p className="switch">
          {mode === 'signin'
            ? <>New here? <button className="linkish" onClick={() => { setMode('signup'); setMsg(''); }}>Create an account</button> · <button className="linkish" onClick={reset}>Forgot password</button></>
            : <>Already have an account? <button className="linkish" onClick={() => { setMode('signin'); setMsg(''); }}>Sign in</button></>}
        </p>
      </div>
    </div>
  );
}
