document.addEventListener("DOMContentLoaded", async function () {
  const client = window.getFloodWatchSupabase ? window.getFloodWatchSupabase() : null;
  const form = document.getElementById("adminLoginForm");
  const status = document.getElementById("loginStatus");
  if (!client) { status.textContent = "Supabase is not configured. Complete the setup instructions first."; form.querySelector("button").disabled = true; return; }
  const { data: sessionData } = await client.auth.getSession();
  if (sessionData.session) {
    const { data: allowed } = await client.rpc("is_floodwatch_admin");
    if (allowed) { location.replace("admin.html"); return; }
  }
  form.addEventListener("submit", async function (event) {
    event.preventDefault();
    const button = form.querySelector("button"); button.disabled = true; status.textContent = "Checking credentials…";
    const values = new FormData(form);
    try {
      const { error: loginError } = await client.auth.signInWithPassword({ email: values.get("email"), password: values.get("password") });
      if (loginError) throw loginError;
      const { data: allowed, error: roleError } = await client.rpc("is_floodwatch_admin");
      if (roleError || allowed !== true) {
        await client.auth.signOut();
        throw new Error("This account is not authorised as the FloodWatch administrator.");
      }
      location.replace("admin.html");
    } catch (error) { status.textContent = error.message || "Sign in failed. Check your credentials."; button.disabled = false; }
  });
});
