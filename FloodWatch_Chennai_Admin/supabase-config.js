/* FloodWatch Chennai Supabase public configuration.
   Paste your Project URL and anon/public key from Supabase here.
   NEVER put a service_role key in this file or in frontend code. */
window.FLOODWATCH_SUPABASE_URL = "https://vymgwncpqjdgeppialvu.supabase.co";
window.FLOODWATCH_SUPABASE_ANON_KEY = "sb_publishable_aZzQJQqvmQ68-PFQwu8Vfg_ywgB6of_";

window.getFloodWatchSupabase = function () {
  if (!window.supabase || !window.supabase.createClient) return null;
  const url = window.FLOODWATCH_SUPABASE_URL;
  const key = window.FLOODWATCH_SUPABASE_ANON_KEY;
  if (!url || !key || url.includes("PASTE_YOUR") || key.includes("PASTE_YOUR")) return null;
  if (!window.__floodwatchSupabase) {
    window.__floodwatchSupabase = window.supabase.createClient(url, key, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
    });
  }
  return window.__floodwatchSupabase;
};
