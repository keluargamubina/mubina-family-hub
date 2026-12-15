-- Mubina Family Hub: read-only security audit.
-- Run in Supabase SQL Editor; returns metadata only, no family records or credentials.
begin transaction read only;
with target_tables(name) as (
  values ('family_members'),('family_records'),('savings_goals'),('savings_entries'),
         ('transactions'),('budgets'),('little_learners_state')
), rels as (
  select c.oid,c.relname,c.relrowsecurity,c.relforcerowsecurity,c.relkind
  from pg_catalog.pg_class c join pg_catalog.pg_namespace n on n.oid=c.relnamespace
  join target_tables t on t.name=c.relname where n.nspname='public'
), functions as (
  select p.oid,p.proname,p.prosecdef,p.proconfig,pg_catalog.pg_get_function_identity_arguments(p.oid) as args
  from pg_catalog.pg_proc p join pg_catalog.pg_namespace n on n.oid=p.pronamespace
  where n.nspname='public' and p.prokind='f'
), result as (
 select 1 as sort,'TABLES & RLS' as section,
 coalesce(jsonb_agg(jsonb_build_object('table',t.name,'exists',r.oid is not null,'rls',r.relrowsecurity,'force_rls',r.relforcerowsecurity) order by t.name),'[]'::jsonb) as findings
 from target_tables t left join rels r on r.relname=t.name
 union all
 select 2,'ROW POLICIES',coalesce(jsonb_agg(to_jsonb(p) order by p.tablename,p.policyname),'[]'::jsonb)
 from pg_catalog.pg_policies p join target_tables t on t.name=p.tablename where p.schemaname='public'
 union all
 select 3,'EFFECTIVE TABLE PERMISSIONS',coalesce(jsonb_agg(jsonb_build_object(
 'table',r.relname,'role',roles.role,'select',has_table_privilege(roles.role,r.oid,'SELECT'),
 'insert',has_table_privilege(roles.role,r.oid,'INSERT'),'update',has_table_privilege(roles.role,r.oid,'UPDATE'),
 'delete',has_table_privilege(roles.role,r.oid,'DELETE'),'truncate',has_table_privilege(roles.role,r.oid,'TRUNCATE')) order by r.relname,roles.role),'[]'::jsonb)
 from rels r cross join (values ('anon'),('authenticated')) roles(role)
 union all
 select 4,'COLUMNS (NAMES AND TYPES ONLY)',coalesce(jsonb_agg(jsonb_build_object('table',r.relname,'column',a.attname,'type',pg_catalog.format_type(a.atttypid,a.atttypmod),'not_null',a.attnotnull) order by r.relname,a.attnum),'[]'::jsonb)
 from rels r join pg_catalog.pg_attribute a on a.attrelid=r.oid where a.attnum>0 and not a.attisdropped
 union all
 select 5,'FUNCTION EXECUTE PERMISSIONS',coalesce(jsonb_agg(jsonb_build_object('function',proname,'args',args,'security_definer',prosecdef,'config',proconfig,'anon_execute',has_function_privilege('anon',oid,'EXECUTE'),'authenticated_execute',has_function_privilege('authenticated',oid,'EXECUTE')) order by proname,args),'[]'::jsonb) from functions
 union all
 select 6,'PUBLIC VIEWS',coalesce(jsonb_agg(jsonb_build_object('view',c.relname,'options',c.reloptions,'anon_select',has_table_privilege('anon',c.oid,'SELECT'),'authenticated_select',has_table_privilege('authenticated',c.oid,'SELECT')) order by c.relname),'[]'::jsonb)
 from pg_catalog.pg_class c join pg_catalog.pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and c.relkind in ('v','m')
)
select section,findings from result order by sort;
rollback;
