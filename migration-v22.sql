begin;
alter table public.savings_goals add column if not exists start_date date not null default current_date;
alter table public.savings_goals add column if not exists monthly_amount numeric(16,2) check(monthly_amount>0);
alter table public.savings_goals add column if not exists yearly boolean not null default false;
alter table public.savings_goals add column if not exists previous_goal_id uuid references public.savings_goals(id);
create unique index if not exists savings_next_cycle_unique on public.savings_goals(previous_goal_id) where previous_goal_id is not null;
alter table public.savings_entries add column if not exists request_id uuid;
create unique index if not exists savings_request_unique on public.savings_entries(request_id) where request_id is not null;
create or replace function public.savings_monthly_add(p_goal uuid,p_amount numeric,p_month date,p_request uuid,p_expected numeric) returns void language plpgsql security definer set search_path='' as $$
declare g public.savings_goals%rowtype; actual numeric;
begin
 if not exists(select 1 from public.family_members where user_id=auth.uid()) then raise exception 'Access denied'; end if;
 if p_amount is null or p_amount<=0 or p_request is null or p_month is null or extract(day from p_month)<>1 or p_month>date_trunc('month', timezone('Asia/Makassar',now()))::date then raise exception 'Setoran tidak valid'; end if;
 select * into g from public.savings_goals where id=p_goal for update;
 if not found then raise exception 'Kantong tidak ditemukan'; end if;
 if exists(select 1 from public.savings_entries where request_id=p_request) then return; end if;
 select coalesce(sum(amount),0) into actual from public.savings_entries where goal_id=p_goal and entry_date>=p_month and entry_date<(p_month+interval '1 month')::date;
 if actual is distinct from p_expected then raise exception 'Setoran berubah. Muat ulang sebelum melanjutkan.'; end if;
 if p_month<date_trunc('month',g.start_date)::date then raise exception 'Belum mulai'; end if;
 if g.current_amount>=g.target_amount then raise exception 'Target sudah tercapai'; end if;
 update public.savings_goals set current_amount=current_amount+p_amount where id=p_goal;
 insert into public.savings_entries(goal_id,amount,entry_date,notes,request_id) values(p_goal,p_amount,least((p_month+interval '1 month - 1 day')::date,timezone('Asia/Makassar',now())::date),'Checklist bulanan',p_request);
end $$;
revoke all on function public.savings_monthly_add(uuid,numeric,date,uuid,numeric) from public,anon,authenticated;
grant execute on function public.savings_monthly_add(uuid,numeric,date,uuid,numeric) to authenticated;
commit;
