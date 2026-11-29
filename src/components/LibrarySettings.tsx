"use client";

import { useEffect, useState } from "react";
import { createBrowserSupabase } from "@/lib/supabase-browser";
import { Trash2 } from "lucide-react";
import { MEDIA_STATUSES, STATUS_LABELS } from "@/lib/status";

export default function LibrarySettings() {
  const [accent, setAccent] = useState("#ffb454");
  const [ratingSystem, setRatingSystem] = useState("10");
  const [defaultStatus, setDefaultStatus] = useState("watchlist");
  const [targetTitles, setTargetTitles] = useState(50);
  const [targetHours, setTargetHours] = useState(120);
  const [streamingRegion, setStreamingRegion] = useState("US");
  const [streamingServices, setStreamingServices] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    let active = true;
    void (async () => {
      const supabase = createBrowserSupabase();
      const { data } = await supabase.auth.getSession();
      const token = data.session?.access_token;
      if (!token) return;
      const [settingsResponse, goalResponse] = await Promise.all([
        fetch("/api/settings", { headers: { Authorization: `Bearer ${token}` } }),
        fetch("/api/goals", { headers: { Authorization: `Bearer ${token}` } }),
      ]);
      const settingsPayload = await settingsResponse.json();
      const goalPayload = await goalResponse.json();
      if (!active) return;
      const settings = settingsPayload.settings;
      if (settings) {
        setAccent(settings.accent ?? "#ffb454");
        setRatingSystem(settings.rating_system ?? "10");
        setDefaultStatus(settings.default_status ?? "watchlist");
        setStreamingRegion(settings.data?.streamingRegion ?? "US");
        const savedServices = settings.data?.streamingServices;
        setStreamingServices(Array.isArray(savedServices)
          ? savedServices.filter((service: unknown): service is string => typeof service === "string").join(", ")
          : "");
      }
      const currentGoal = (goalPayload.goals ?? []).find((goal: { year: number }) => goal.year === new Date().getFullYear());
      if (currentGoal) {
        setTargetTitles(currentGoal.target_titles);
        setTargetHours(currentGoal.target_hours);
      }
    })();
    return () => { active = false; };
  }, []);

  const save = async () => {
    const supabase = createBrowserSupabase();
    const { data } = await supabase.auth.getSession();
    const token = data.session?.access_token;
    if (!token) return;
    const [settingsResponse, goalResponse] = await Promise.all([
      fetch("/api/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          theme: "dark",
          accent,
          ratingSystem,
          defaultStatus,
          data: {
            streamingRegion,
            streamingServices: [...new Set(streamingServices.split(",").map((service) => service.trim()).filter(Boolean))],
          },
        }),
      }),
      fetch("/api/goals", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          year: new Date().getFullYear(),
          targetTitles,
          targetHours,
        }),
      }),
    ]);
    if (!settingsResponse.ok || !goalResponse.ok) {
      const failedResponse = !settingsResponse.ok ? settingsResponse : goalResponse;
      const payload = await failedResponse.json();
      throw new Error(payload.error ?? "Could not save preferences.");
    }
    setMessage("Preferences saved.");
  };

  const deleteAll = async () => {
    const confirmation = window.prompt('Type DELETE to remove every title, entry, list, and goal');
    if (confirmation !== "DELETE") return;
    const supabase = createBrowserSupabase();
    const { data } = await supabase.auth.getSession();
    const token = data.session?.access_token;
    const response = await fetch("/api/library/delete", {
      method: "POST",
      headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: JSON.stringify({ confirm: "DELETE" }),
    });
    if (response.ok) {
      setMessage("Your library has been deleted.");
      window.location.reload();
    } else {
      const payload = await response.json();
      setMessage(payload.error ?? "Could not delete your library.");
    }
  };

  return (
    <div className="library-settings-form">
      <label>Accent<input type="color" value={accent} onChange={(event) => setAccent(event.target.value)} /></label>
      <label>Rating system<select value={ratingSystem} onChange={(event) => setRatingSystem(event.target.value)}><option value="10">10-point decimals</option><option value="5">5 stars</option><option value="100">100-point</option></select></label>
      <label>Default status<select value={defaultStatus} onChange={(event) => setDefaultStatus(event.target.value)}>{MEDIA_STATUSES.filter((status) => status !== "archived").map((status) => <option value={status} key={status}>{STATUS_LABELS[status]}</option>)}</select></label>
      <label>Year title goal<input type="number" min="1" value={targetTitles} onChange={(event) => setTargetTitles(Number(event.target.value))}/></label>
      <label>Year hours goal<input type="number" min="1" value={targetHours} onChange={(event) => setTargetHours(Number(event.target.value))}/></label>
      <label>Streaming region<select value={streamingRegion} onChange={(event) => setStreamingRegion(event.target.value)}>
        <option value="US">United States</option><option value="GB">United Kingdom</option>
        <option value="CA">Canada</option><option value="AU">Australia</option>
        <option value="IN">India</option><option value="NZ">New Zealand</option>
      </select></label>
      <label>Streaming services (comma-separated)<input value={streamingServices} onChange={(event) => setStreamingServices(event.target.value)} placeholder="Netflix, Max, Disney+" /></label>
      <button className="continue-button settings-save" onClick={() => void save().catch((error: unknown) => setMessage(error instanceof Error ? error.message : "Could not save preferences."))}>Save preferences</button>
      <button className="danger-button" onClick={deleteAll}><Trash2 size={15}/> Delete all data</button>
      {message && <p className="attribution" role="status">{message}</p>}
    </div>
  );
}
