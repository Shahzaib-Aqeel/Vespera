"use client";

import { useRef, useState } from "react";
import { createBrowserSupabase } from "@/lib/supabase-browser";
import { Download, Upload } from "lucide-react";

export default function DataControls() {
  const inputRef = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState("");

  const download = async (format: "json" | "csv") => {
    const supabase = createBrowserSupabase();
    const { data } = await supabase.auth.getSession();
    const token = data.session?.access_token;
    const response = await fetch(`/api/export?format=${format}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (!response.ok) {
      setMessage("Export could not be created.");
      return;
    }
    const blob = await response.blob();
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `vespera-library.${format}`;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  const importCsv = async (file: File) => {
    const supabase = createBrowserSupabase();
    const { data } = await supabase.auth.getSession();
    const token = data.session?.access_token;
    const form = new FormData();
    form.append("file", file);
    const response = await fetch("/api/import/csv", {
      method: "POST",
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: form,
    });
    const payload = await response.json();
    if (!response.ok) {
      setMessage(payload.error ?? "Import failed.");
      return;
    }
    const errors = Array.isArray(payload.errors) ? payload.errors as Array<{ row?: number; error?: string }> : [];
    const firstError = errors[0];
    setMessage(errors.length
      ? `${payload.imported} titles imported; ${errors.length} rows need attention.${firstError?.row ? ` Row ${firstError.row}: ${firstError.error ?? "could not import"}` : ""}`
      : `${payload.imported} titles imported.`);
  };

  return (
    <>
      <button className="secondary-button" onClick={() => download("json")}><Download size={16}/> Export JSON</button>
      <button className="secondary-button" onClick={() => download("csv")}><Download size={16}/> Export CSV</button>
      <input ref={inputRef} type="file" accept=".csv,text/csv" hidden onChange={(event) => {
        const file = event.target.files?.[0];
        if (file) void importCsv(file);
      }} />
      <button className="secondary-button" onClick={() => inputRef.current?.click()}><Upload size={16}/> Import CSV</button>
      {message && <p className="attribution" role="status">{message}</p>}
    </>
  );
}
