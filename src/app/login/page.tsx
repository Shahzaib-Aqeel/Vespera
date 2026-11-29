"use client";

import { useState } from "react";
import { createBrowserSupabase } from "@/lib/supabase-browser";
import { LoaderCircle, LogIn } from "lucide-react";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [mode, setMode] = useState<"signin" | "signup" | "reset">("signin");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  const signIn = async (event: React.FormEvent) => {
    event.preventDefault();
    setLoading(true);
    setMessage("");
    const supabase = createBrowserSupabase();
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      setMessage(error.message);
    } else {
      router.replace("/");
    }
    setLoading(false);
  };

  const signUp = async (event: React.FormEvent) => {
    event.preventDefault();
    setLoading(true);
    setMessage("");
    const supabase = createBrowserSupabase();
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
    });
    setMessage(error ? error.message : "Check your email to confirm your account.");
    setLoading(false);
  };

  const resetPassword = async (event: React.FormEvent) => {
    event.preventDefault();
    setLoading(true);
    setMessage("");
    const supabase = createBrowserSupabase();
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/auth/callback`,
    });
    setMessage(error ? error.message : "Password reset instructions have been sent.");
    setLoading(false);
  };

  return (
    <main className="login-page">
      <div className="ambient ambient-one" />
      <div className="ambient ambient-two" />
      <div className="ambient ambient-three" />
      <div className="ambient ambient-four" />
      <section className="login-card glass-panel">
        <div className="brand-mark login-brand">V</div>
        <p className="eyebrow">YOUR PERSONAL WATCH JOURNAL</p>
        <h1>Welcome to Vespera</h1>
        <p className="login-copy">Sign in to keep every story, rating, and thought yours.</p>
        <div className="auth-tabs">
          <button className={mode === "signin" ? "active" : ""} onClick={() => { setMode("signin"); setMessage(""); }} type="button">Sign in</button>
          <button className={mode === "signup" ? "active" : ""} onClick={() => { setMode("signup"); setMessage(""); }} type="button">Create account</button>
        </div>
        <form onSubmit={mode === "signin" ? signIn : mode === "signup" ? signUp : resetPassword}>
          <label>Email<input type="email" value={email} onChange={(event) => setEmail(event.target.value)} required /></label>
          {mode !== "reset" && <label>Password<input type="password" value={password} onChange={(event) => setPassword(event.target.value)} required /></label>}
          {message && <p className="login-error">{message}</p>}
          <button className="continue-button login-button" disabled={loading}>
            {loading ? <LoaderCircle size={18} className="spin" /> : <LogIn size={18} />}
            {loading ? "Please wait" : mode === "signin" ? "Sign in" : mode === "signup" ? "Create account" : "Send reset link"}
          </button>
          {mode === "signin" && <button type="button" className="auth-reset" onClick={() => { setMode("reset"); setMessage(""); }}>Forgot password?</button>}
        </form>
      </section>
    </main>
  );
}
