-- Run in Supabase SQL Editor. Replaces all products with the single offer.
-- Then upload the zip to Storage > bucket "files" (PRIVATE) with the exact name below.
delete from products;
insert into products (title, description, price_inr, kind, file_path) values (
  '30+ Text Animation Pack',
  '30+ animated caption and text templates (.mogrt) for Premiere Pro. HD quality, lifetime use, instant download.',
  9, 'file', '30-caption-text-mogrt.zip');
