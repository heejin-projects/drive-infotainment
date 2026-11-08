export function config(env){return {url:env.VITE_SUPABASE_URL?.replace(/\/$/,''),key:env.VITE_SUPABASE_PUBLISHABLE_KEY};}
export function headers(request,env){return {apikey:config(env).key,Authorization:request.headers.get('authorization'),'Content-Type':'application/json'};}
