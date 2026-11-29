import AppShell from "@/components/AppShell";
import SignOutButton from "@/components/SignOutButton";
import ReduceTransparencyToggle from "@/components/ReduceTransparencyToggle";
import DataControls from "@/components/DataControls";
import LibrarySettings from "@/components/LibrarySettings";

export default function SettingsPage() {
  return (
    <AppShell title="Settings" eyebrow="YOUR VESPERA">
      <div className="settings-grid">
        <section className="glass-panel settings-section">
          <p className="eyebrow">APPEARANCE</p><h2>Personalize the glass</h2>
          <LibrarySettings />
          <ReduceTransparencyToggle />
        </section>
        <section className="glass-panel settings-section">
          <p className="eyebrow">TRACKING</p><h2>Defaults</h2>
          <label>Rating system<select defaultValue="10" disabled><option value="10">10-point decimals</option><option>5 stars</option><option>100-point</option></select></label>
          <label>Default status<select defaultValue="watchlist" disabled><option value="watchlist">Watchlist</option><option>Watching</option></select></label>
          <label>Default view<select defaultValue="grid"><option value="grid">Poster grid</option><option>List</option></select></label>
          <label>Spoiler protection<input type="checkbox" defaultChecked /></label>
        </section>
        <section className="glass-panel settings-section">
          <p className="eyebrow">DATA & SAFETY</p><h2>Own your library</h2>
          <DataControls />
        </section>
        <section className="glass-panel settings-section">
          <p className="eyebrow">ABOUT</p><h2>Movie data</h2>
          <p className="attribution">This product uses the TMDB API but is not endorsed or certified by TMDB.</p>
          <SignOutButton />
        </section>
      </div>
    </AppShell>
  );
}
