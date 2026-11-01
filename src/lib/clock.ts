import { useEffect, useState } from "react";

/** The current time, updated every minute, so labels like "Open · closes 20:00" don't go stale. */
export function useMinuteClock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(id);
  }, []);
  return now;
}
