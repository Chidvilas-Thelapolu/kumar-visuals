import { admin } from '@/lib/server';
export async function GET() {
  const { data } = await admin.from('products').select('id,title,description,price_inr,kind').order('created_at', { ascending: false });
  return Response.json(data || []);
}
