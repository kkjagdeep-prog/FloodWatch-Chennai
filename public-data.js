document.addEventListener("DOMContentLoaded", async function () {
  const client = window.getFloodWatchSupabase ? window.getFloodWatchSupabase() : null;
  const form = document.getElementById("publicFloodReportForm");
  const status = document.getElementById("publicReportStatus");

  if (client) {
    try {
      const { data, error } = await client.from("rainfall_records")
        .select("year,month,rainfall_mm").eq("is_published", true)
        .order("year", { ascending: true }).order("month", { ascending: true });
      if (error) throw error;
      if (data && data.length) window.dispatchEvent(new CustomEvent("floodwatch:rainfall-updated", { detail: data }));
    } catch (error) { console.warn("Could not load published rainfall records:", error.message); }
  }

  if (form) {
    form.addEventListener("submit", async function (event) {
      event.preventDefault();
      if (!client) { status.textContent = "Reporting is not configured yet. Please try again later."; return; }
      const submit = form.querySelector("button[type=submit]");
      const values = new FormData(form);
      const observed = new Date(values.get("observed_at"));
      if (Number.isNaN(observed.getTime())) { status.textContent = "Please enter a valid observation date and time."; return; }
      submit.disabled = true; status.textContent = "Submitting report…";
      const payload = {
        location: String(values.get("location")).trim(),
        zone: String(values.get("zone") || "").trim() || null,
        report_type: String(values.get("report_type")),
        observed_at: observed.toISOString(),
        description: String(values.get("description")).trim(),
        status: "pending"
      };
      try {
        const { error } = await client.from("flood_reports").insert(payload);
        if (error) throw error;
        form.reset();
        status.textContent = "Thank you. Your report has been submitted for administrator review.";
      } catch (error) {
        console.error(error);
        status.textContent = "Your report could not be submitted. Please check your connection and try again.";
      } finally { submit.disabled = false; }
    });
  }
});
