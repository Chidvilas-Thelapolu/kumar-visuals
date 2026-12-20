import '@fontsource-variable/bricolage-grotesque';
import '@fontsource-variable/manrope';
import './globals.css';
import { SITE } from '@/lib/site';

const base = process.env.URL || process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'; // Netlify sets URL automatically

export const metadata = {
  metadataBase: new URL(base),
  title: `${SITE.name} – 30+ Text Animation Pack for Premiere Pro`,
  description: '30+ animated caption and text templates (.mogrt) for Premiere Pro by @kumar.visuals_. Instant download after payment.',
  openGraph: { title: `${SITE.name} – 30+ Text Animation Pack`, description: 'Animated text templates for Premiere Pro. Instant download.', images: ['/product.jpg'], type: 'website' },
};
export const viewport = { themeColor: '#1a1512', width: 'device-width', initialScale: 1 };

export default function Layout({ children }) {
  return <html lang="en"><body>{children}</body></html>;
}
