"use client";

import { Share2 } from "lucide-react";

export default function ShareReview({ year, watched, hours }: { year: string; watched: number; hours: number }) {
  const share = async () => {
    const text = `My ${year}: ${watched} stories and ${hours} hours watched.`;
    if (navigator.share) {
      await navigator.share({ title: `${year} in review`, text }).catch(() => undefined);
    } else {
      await navigator.clipboard?.writeText(text).catch(() => undefined);
    }
  };
  return <button className="continue-button" onClick={share}><Share2 size={16}/> Share recap</button>;
}
