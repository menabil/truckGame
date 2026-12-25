"use client";

import { useEffect, useState } from "react";
import { fetchMe, getStoredAuth } from "./authApi";

/**
 * Returns the logged-in user (or null) and reacts to login/logout events.
 */
export function useAuthUser() {
  const [user, setUser] = useState(null);

  useEffect(() => {
    const stored = getStoredAuth();
    setUser(stored.user);
    fetchMe().then((profile) => {
      if (profile) setUser(profile);
    });

    const handleAuth = (event) => {
      setUser(event.detail || null);
    };
    window.addEventListener("truck-game:auth", handleAuth);
    return () => window.removeEventListener("truck-game:auth", handleAuth);
  }, []);

  return user;
}
