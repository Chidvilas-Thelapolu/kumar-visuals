import { SimpleHeader, Footer } from '@/components/Chrome';
export default function NotFound() {
  return (<><SimpleHeader /><main className="wrap legal"><h1>Page not found</h1><p className="updated">This link doesn’t go anywhere.</p><a className="btn" href="/">Go to the shop</a></main><Footer /></>);
}
