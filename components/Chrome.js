import { SITE } from '@/lib/site';

export function Brand() {
  return (
    <a className="brand" href="/">
      <img src="/logo.png" alt="" width="44" height="44" />
      <b>{SITE.name}</b>
    </a>
  );
}

export function SimpleHeader() {
  return (
    <header className="top"><div className="wrap">
      <Brand />
      <nav><a className="btn btn-ghost btn-small" href="/">Back to shop</a></nav>
    </div></header>
  );
}

export function Footer() {
  return (
    <footer className="foot"><div className="wrap">
      <span>© {new Date().getFullYear()} {SITE.name} · <a href={`https://instagram.com/${SITE.instagram}`}>@{SITE.instagram}</a></span>
      <nav aria-label="Policies">
        <a href="/contact">Contact</a>
        <a href="/terms">Terms</a>
        <a href="/privacy">Privacy</a>
        <a href="/refund-policy">Refunds</a>
        <a href="/delivery-policy">Delivery</a>
      </nav>
    </div></footer>
  );
}
