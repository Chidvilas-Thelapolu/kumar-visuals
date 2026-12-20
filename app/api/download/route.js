import { admin, getUser } from '@/lib/server';
export async function GET(req) {
  const user = await getUser(req);
  if (!user) return Response.json({ error: 'Login required' }, { status: 401 });
  const id = new URL(req.url).searchParams.get('id');
  const { data: bought } = await admin.from('purchases').select('product_id').eq('user_id', user.id);
  const ids = (bought || []).map(b => b.product_id);
  if (!id) {
    const { data } = await admin.from('products').select('id,title,kind').in('id', ids);
    return Response.json(data || []);
  }
  // Only products this customer bought. Files are never public, so guessing a path gets nothing.
  if (!ids.includes(id)) return Response.json({ error: 'Not purchased' }, { status: 403 });
  const { data: p } = await admin.from('products').select('kind,file_path,link_url').eq('id', id).single();
  if (p.kind === 'link') return Response.json({ url: p.link_url });
  const { data, error } = await admin.storage.from('files').createSignedUrl(p.file_path, 60); // expires in 60 seconds
  if (error) return Response.json({ error: 'File unavailable' }, { status: 500 });
  return Response.json({ url: data.signedUrl });
}
