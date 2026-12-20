import { SimpleHeader, Footer } from '@/components/Chrome';
export default function Legal({ title, children }) {
  return (<>
    <SimpleHeader />
    <main className="wrap legal">
      <h1>{title}</h1>
      <p className="updated">Last updated: 20 December 2026</p>
      {children}
    </main>
    <Footer />
  </>);
}
