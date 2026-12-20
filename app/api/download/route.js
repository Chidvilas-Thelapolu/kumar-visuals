import { getAdmin, getUser, json, safe } from '@/lib/server';
export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export const GET = safe(async req => {
  const user = await getUser(req);
  if (!user) return json({ error: 'Please sign in.' }, 401);
  const admin = getAdmin();
  const id = new URL(req.url).searchParams.get('id');
  const { data: bought } = await admin.from('purchases').select('product_id').eq('user_id', user.id);
  const ids = (bought || []).map(b => b.product_id);
  if (!id) {
    if (!ids.length) return json([]);
    const { data } = await admin.from('products').select('id,title,kind').in('id', ids);
    return json(data || []);
  }
  // Only products this customer bought. Files are never public, so guessing a path gets nothing.
  if (!ids.includes(id)) return json({ error: 'You have not bought this yet.' }, 403);
  const { data: p } = await admin.from('products').select('kind,file_path,link_url').eq('id', id).maybeSingle();
  if (!p) return json({ error: 'Product not found.' }, 404);
  if (p.kind === 'link') return json({ url: p.link_url });
  // Short-lived signed link that forces a download. Expires in 2 minutes; press Download again for a new one.
  const { data, error } = await admin.storage.from('files').createSignedUrl(p.file_path, 120, { download: true });
  if (error) { console.error(error); return json({ error: 'File is not available right now. Contact support.' }, 500); }
  return json({ url: data.signedUrl });
});
