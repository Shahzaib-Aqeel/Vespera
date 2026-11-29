"use client";

import type { ReelTitle } from "@/lib/types";
import WatchedDateFields from "@/components/WatchedDateFields";
import { MEDIA_STATUSES, STATUS_LABELS } from "@/lib/status";

const statusDescriptions: Record<(typeof MEDIA_STATUSES)[number], string> = {
  want_to_watch: "Interested, not started",
  watchlist: "Saved for later",
  queued: "In your ordered queue",
  watching: "Currently in progress",
  rewatching: "Watching again",
  on_hold: "Paused temporarily",
  completed: "Finished",
  dropped: "Stopped intentionally",
  archived: "Hidden, kept safe",
  unsorted: "Choose later",
};

export default function EntryPersonalFields({
  status,
  onStatusChange,
}: {
  status: ReelTitle["status"];
  onStatusChange: (status: ReelTitle["status"]) => void;
}) {
  return (
    <>
      <div className="entry-section">
        <p className="entry-section-label">Where does it belong?</p>
        <div className="status-choice-grid">
          {MEDIA_STATUSES.map((value) => (
            <label className="status-choice" key={value}>
              <input
                type="radio"
                name="status"
                value={value}
                checked={status === value}
                onChange={() => onStatusChange(value)}
              />
              <span><strong>{STATUS_LABELS[value]}</strong><small>{statusDescriptions[value]}</small></span>
            </label>
          ))}
        </div>
      </div>

      <div className="form-grid entry-section personal-details-section">
        <p className="entry-section-label">
          {status === "completed" ? "Your viewing details" : ["watchlist", "want_to_watch", "queued"].includes(status) ? "Your plans" : "Personal details"}
        </p>
        {["watchlist", "want_to_watch", "queued"].includes(status) && (
          <>
            <label>Priority<select name="priority" defaultValue="medium"><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option><option value="must">Must watch</option></select></label>
            <label>Excitement<input name="expectations" type="number" min="1" max="10" placeholder="1–10" /></label>
            <label>Moods<input name="moods" placeholder="cozy, dreamy" /></label>
            <label>Recommended by<input name="recommendedBy" /></label>
            <label>Tags<input name="tags" placeholder="favorites, hidden gem" /></label>
            <label className="span-2">Why I want to watch<textarea name="why" rows={2} /></label>
            <label className="span-2">Why it was recommended<textarea name="recommendedWhy" rows={2} /></label>
            <label className="span-2">Notes<textarea name="notes" rows={2} /></label>
          </>
        )}

        {status === "completed" && (
          <>
            <label>My rating<input name="rating" type="number" min="0" max="10" step="0.1" placeholder="0–10" /></label>
            <WatchedDateFields className="span-2" />
            <label>Where watched<input name="watchedWhere" placeholder="Cinema, Netflix..." /></label>
            <label>Format<input name="watchedFormat" placeholder="Subbed, 4K..." /></label>
            <label>Watched with<input name="watchedWith" placeholder="Names, separated" /></label>
            <label>Moods<input name="moods" placeholder="cozy, dreamy" /></label>
            <label>Recommended by<input name="recommendedBy" /></label>
            <label>Tags<input name="tags" placeholder="favorites, hidden gem" /></label>
            <label className="span-2">My thoughts<textarea name="favoriteThoughts" rows={2} placeholder="What stayed with you?" /></label>
            <label className="span-2">Random thoughts<textarea name="randomThoughts" rows={2} /></label>
            <label className="span-2">General / random notes<textarea name="notes" rows={2} /></label>
            <label>Highlights<textarea name="highlights" rows={3} placeholder="One highlight per line" /></label>
            <label>Lowlights<textarea name="lowlights" rows={3} placeholder="One lowlight per line" /></label>
            <label className="span-2">Spoiler-protected notes<textarea name="spoilerNotes" rows={3} /></label>
          </>
        )}

        {(status === "watching" || status === "rewatching") && (
          <>
            <label>Started watching<input name="startedAt" type="date" /></label>
            <label>Where watching<input name="watchedWhere" placeholder="Netflix, cinema..." /></label>
            <label>Format<input name="watchedFormat" placeholder="Subbed, 4K..." /></label>
            <label>Watching with<input name="watchedWith" placeholder="Names, separated" /></label>
            <label>Moods<input name="moods" placeholder="cozy, dreamy" /></label>
            <label>Tags<input name="tags" placeholder="favorites, hidden gem" /></label>
            <label className="span-2">Notes<textarea name="notes" rows={3} /></label>
          </>
        )}

        {(status === "on_hold" || status === "dropped") && (
          <>
            <label className="span-2">{status === "on_hold" ? "Why it's on hold" : "Why you stopped"}<textarea name="statusReason" rows={3} /></label>
            <label>Tags<input name="tags" placeholder="favorites, hidden gem" /></label>
          </>
        )}

        <label>{["watchlist", "want_to_watch", "queued"].includes(status) ? "Planned viewing language" : "Language watched in"}<input name="watchedLanguage" placeholder="English, Japanese..." /></label>

        <label className="favorite-entry-field">
          <input className="check-input" name="isFavorite" type="checkbox" />
          <span>Favorite (based on your preference)</span>
        </label>
        <label className="favorite-entry-field">
          <input className="check-input" name="closeToHeart" type="checkbox" />
          <span>Close to My Heart (personal meaning, separate from rating)</span>
        </label>
        <label className="span-2">Why it is close to your heart <span className="field-note">(optional and private)</span><textarea name="closeToHeartReason" rows={2} placeholder="A memory, person, comfort watch, or personal connection" /></label>
      </div>
    </>
  );
}
