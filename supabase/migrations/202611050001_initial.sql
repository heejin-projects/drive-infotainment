begin;
create table public.profiles (
 uid uuid primary key references auth.users(id) on delete cascade,
 nickname text not null check(length(nickname) between 1 and 20), email text not null,
 role text not null default 'user' check(role in ('user','admin','superadmin')),
 "photoURL" text not null default '', background text not null default 'night',
 "backgroundURL" text not null default '', "uiAccent" text not null default 'auto',
 "createdAt" timestamptz not null default now()
);
create function public.member_role() returns text language sql stable security definer set search_path='' as $$
 select role from public.profiles where uid=auth.uid();
$$;
create function public.create_member_profile() returns trigger language plpgsql security definer set search_path='' as $$
 begin
 insert into public.profiles(uid,email,nickname) values(new.id,coalesce(new.email,''),left(coalesce(nullif(trim(new.raw_user_meta_data->>'nickname'),''),nullif(new.raw_user_meta_data->>'full_name',''),'드라이버'),20));
 return new;
 end;
$$;
create trigger create_member_profile after insert on auth.users for each row execute function public.create_member_profile();
alter table public.profiles enable row level security;
create policy profiles_read on public.profiles for select to authenticated using(uid=auth.uid() or public.member_role() in ('admin','superadmin'));
create policy profiles_update on public.profiles for update to authenticated using(uid=auth.uid()) with check(uid=auth.uid());
revoke all on public.profiles from anon,authenticated;
grant select on public.profiles to authenticated;
grant update(nickname,"photoURL",background,"backgroundURL","uiAccent") on public.profiles to authenticated;
create function public.set_member_role(target_uid uuid,new_role text) returns void language plpgsql security definer set search_path='' as $$
 begin
 if public.member_role() is distinct from 'superadmin' or target_uid=auth.uid() or new_role not in ('user','admin') then raise exception '권한을 변경할 수 없습니다.'; end if;
 update public.profiles set role=new_role where uid=target_uid and role in ('user','admin');
 if not found then raise exception '변경할 회원을 찾을 수 없습니다.'; end if;
 end;
$$;
create table public.raw_telematics_logs (
 id text primary key,owner_id uuid not null references auth.users(id) on delete cascade,
 source_id text not null,data jsonb not null,created_at timestamptz not null default now(),unique(owner_id,source_id)
);
create table public.telematics_logs (
 id text primary key references public.raw_telematics_logs(id) on delete cascade,
 owner_id uuid not null references auth.users(id) on delete cascade,driver_uid text,data jsonb not null
);
create index raw_owner on public.raw_telematics_logs(owner_id,id);
create index clean_driver on public.telematics_logs(driver_uid,id);
alter table public.raw_telematics_logs enable row level security;
alter table public.telematics_logs enable row level security;
create policy raw_read on public.raw_telematics_logs for select to authenticated using(owner_id=auth.uid() or public.member_role() in ('admin','superadmin'));
create policy clean_read on public.telematics_logs for select to authenticated using(driver_uid=auth.uid()::text or public.member_role() in ('admin','superadmin'));
revoke all on public.raw_telematics_logs,public.telematics_logs from anon,authenticated;
grant select on public.raw_telematics_logs,public.telematics_logs to authenticated;
-- Both representations commit atomically; caller identity never comes from the payload.
create function public.save_telematics_logs(items jsonb) returns void language plpgsql security definer set search_path='' as $$
 declare item jsonb; doc_id text; driver text;
 begin
 if auth.uid() is null or public.member_role() is null then raise exception '회원 로그인이 필요합니다.'; end if;
 if jsonb_typeof(items)<>'array' or jsonb_array_length(items)>100 then raise exception '최대 100행씩 저장하세요.'; end if;
 for item in select value from jsonb_array_elements(items) loop
 if coalesce(length(item->>'id'),0) not between 1 and 200 or coalesce(octet_length(item->'source'->>'log'),0) not between 1 and 100000 or jsonb_typeof(item->'parsed') is distinct from 'object' then raise exception '잘못된 로그입니다.'; end if;
 doc_id=auth.uid()::text || '_' || (item->>'id');
 driver=case when array_length(string_to_array(item->'source'->>'log','|'),1)>=4 then nullif(trim(split_part(trim(both '[]' from trim(item->'source'->>'log')),'|',2)),'') else null end;
 insert into public.raw_telematics_logs(id,owner_id,source_id,data) values(doc_id,auth.uid(),item->>'id',item->'source') on conflict(id) do update set data=excluded.data;
 insert into public.telematics_logs(id,owner_id,driver_uid,data) values(doc_id,auth.uid(),driver,
 (item->'parsed') || jsonb_build_object('user',driver,'ownerId',auth.uid(),'sourceId',doc_id,'filename',item->'source'->>'filename','lineNumber',item->'source'->'lineNumber','batchId',item->'source'->>'batchId','processedAt',now()))
 on conflict(id) do update set driver_uid=excluded.driver_uid,data=excluded.data;
 end loop;
 end;
$$;
create table public.chat_turns (
 id text not null,owner_id uuid not null references auth.users(id) on delete cascade,
 question text not null check(length(question) between 1 and 12000),answer text not null default '',driver text not null default '',
 status text not null default 'queued' check(status in ('queued','pending','complete','failed')),error text not null default '',
 "createdAt" timestamptz not null default now(),"updatedAt" timestamptz not null default now(),version bigint not null default 1,primary key(owner_id,id)
);
create function public.touch_chat_turn() returns trigger language plpgsql set search_path='' as $$
 begin new."createdAt"=old."createdAt";new."updatedAt"=clock_timestamp();new.version=old.version+1;return new;end;
$$;
create trigger touch_chat_turn before update on public.chat_turns for each row execute function public.touch_chat_turn();
alter table public.chat_turns enable row level security;
create policy chat_read on public.chat_turns for select to authenticated using(owner_id=auth.uid());
create policy chat_insert on public.chat_turns for insert to authenticated with check(owner_id=auth.uid() and status='queued' and answer='' and version=1);
create policy chat_update on public.chat_turns for update to authenticated using(owner_id=auth.uid()) with check(owner_id=auth.uid());
revoke all on public.chat_turns from anon,authenticated;
grant select,insert on public.chat_turns to authenticated;
grant update(answer,status,error) on public.chat_turns to authenticated;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('profile-images','profile-images',true,5242880,array['image/jpeg','image/png','image/webp']);
create policy profile_image_insert on storage.objects for insert to authenticated with check(bucket_id='profile-images' and (storage.foldername(name))[1]=auth.uid()::text);
create policy profile_image_delete on storage.objects for delete to authenticated using(bucket_id='profile-images' and (storage.foldername(name))[1]=auth.uid()::text);
create policy profile_image_select on storage.objects for select to authenticated using(bucket_id='profile-images' and (storage.foldername(name))[1]=auth.uid()::text);
revoke all on function public.create_member_profile(),public.touch_chat_turn(),public.member_role(),public.set_member_role(uuid,text),public.save_telematics_logs(jsonb) from public;
grant execute on function public.member_role(),public.set_member_role(uuid,text),public.save_telematics_logs(jsonb) to authenticated;
alter publication supabase_realtime add table public.profiles,public.raw_telematics_logs,public.telematics_logs,public.chat_turns;
commit;
