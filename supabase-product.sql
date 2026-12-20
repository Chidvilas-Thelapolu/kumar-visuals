-- Run in Supabase SQL Editor. Safe to re-run: updates the pack if it exists, adds it if not.
-- (It no longer deletes products, so past buyers keep access.)
-- Then upload the zip to Storage > bucket "files" (PRIVATE) with the exact name below.
alter table products add column if not exists compare_at_inr int;
update products set
  description = '30+ animated caption and text templates (.mogrt) for Premiere Pro. HD quality, lifetime use, instant download.',
  price_inr = 9, compare_at_inr = 299, kind = 'file', file_path = '30-caption-text-mogrt.zip'
where title = '30+ Text Animation Pack';
insert into products (title, description, price_inr, compare_at_inr, kind, file_path)
select '30+ Text Animation Pack',
  '30+ animated caption and text templates (.mogrt) for Premiere Pro. HD quality, lifetime use, instant download.',
  9, 299, 'file', '30-caption-text-mogrt.zip'
where not exists (select 1 from products where title = '30+ Text Animation Pack');
