begin;
create or replace function public.correct_savings_entry(p_entry uuid,p_expected_amount numeric,p_expected_date date,p_expected_notes text,p_amount numeric,p_date date,p_notes text,p_delete boolean)
returns void language plpgsql security definer set search_path='' as $$
declare e public.savings_entries%rowtype; g public.savings_goals%rowtype; gid uuid; delta numeric;
begin
 if auth.uid() is null or not exists(select 1 from public.family_members where user_id=auth.uid()) then raise exception 'Access denied'; end if;
 select goal_id into gid from public.savings_entries where id=p_entry;
 if not found then raise exception 'Riwayat tidak ditemukan'; end if;
 select * into g from public.savings_goals where id=gid for update;
 if not found then raise exception 'Kantong tidak ditemukan'; end if;
 select * into e from public.savings_entries where id=p_entry and goal_id=gid for update;
 if not found then raise exception 'Riwayat tidak ditemukan'; end if;
 if e.amount is distinct from p_expected_amount or e.entry_date is distinct from p_expected_date or e.notes is distinct from p_expected_notes then raise exception 'Riwayat berubah. Muat ulang.'; end if;
 if p_delete is null then raise exception 'Aksi tidak valid'; end if;
 if not p_delete and (p_amount is null or p_amount=0 or p_amount::text in ('NaN','Infinity','-Infinity') or p_amount<>round(p_amount,2) or p_date is null or p_date>timezone('Asia/Makassar',now())::date) then raise exception 'Nominal atau tanggal tidak valid'; end if;
 delta:=case when p_delete then -e.amount else p_amount-e.amount end;
 if g.current_amount+delta<0 then raise exception 'Koreksi menyebabkan saldo negatif. Periksa riwayat penarikan.'; end if;
 update public.savings_goals set current_amount=current_amount+delta where id=gid;
 if p_delete then delete from public.savings_entries where id=p_entry;
 else update public.savings_entries set amount=p_amount,entry_date=p_date,notes=p_notes where id=p_entry; end if;
end $$;
revoke all on function public.correct_savings_entry(uuid,numeric,date,text,numeric,date,text,boolean) from public,anon,authenticated;
grant execute on function public.correct_savings_entry(uuid,numeric,date,text,numeric,date,text,boolean) to authenticated;
notify pgrst,'reload schema';
commit;
