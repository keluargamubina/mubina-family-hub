begin;
create or replace function public.kitchen_purchase_actual(p_id uuid,p_amount numeric,p_date date)
returns void language plpgsql security definer set search_path='' as $$
declare r public.family_records%rowtype;
begin
 if not exists(select 1 from public.family_members where user_id=auth.uid()) then raise exception 'Access denied'; end if;
 if p_amount is null or p_amount<0 or p_amount>1000000000 or p_amount<>round(p_amount) or p_date is null or p_date>timezone('Asia/Makassar',now())::date then raise exception 'Nominal atau tanggal tidak valid'; end if;
 select * into r from public.family_records where id=p_id and module='shopping' and is_private=false for update;
 if not found then raise exception 'Barang tidak ditemukan'; end if;
 if r.status='done' then raise exception 'Barang sudah dibeli. Muat ulang daftar.'; end if;
 perform public.kitchen_purchase(p_id);
 update public.family_records set details=coalesce(details,'{}'::jsonb)||jsonb_build_object('actual_price',p_amount,'purchase_date',p_date)
 where id=p_id and module='shopping' and status='done';
 if not found then raise exception 'Pembelian gagal dicatat'; end if;
end $$;
revoke all on function public.kitchen_purchase_actual(uuid,numeric,date) from public,anon,authenticated;
grant execute on function public.kitchen_purchase_actual(uuid,numeric,date) to authenticated;
commit;
