"use client";

import React, { createContext, useContext, useEffect, useState } from "react";

interface SeniorModeContextValue {
  seniorMode: boolean;
  toggleSeniorMode: () => void;
  setSeniorMode: (value: boolean) => void;
}

const SeniorModeContext = createContext<SeniorModeContextValue>({
  seniorMode: false,
  toggleSeniorMode: () => {},
  setSeniorMode: () => {},
});

const STORAGE_KEY = "benteng-privasi-senior-mode";

export function SeniorModeProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [seniorMode, setSeniorModeState] = useState(false);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved === "true") {
        setSeniorModeState(true);
        document.documentElement.classList.add("senior-mode");
      }
    } catch {
      // Ignore storage errors in restricted private browsing modes
    }
  }, []);

  const setSeniorMode = (value: boolean) => {
    setSeniorModeState(value);
    if (value) {
      document.documentElement.classList.add("senior-mode");
    } else {
      document.documentElement.classList.remove("senior-mode");
    }
    try {
      window.localStorage.setItem(STORAGE_KEY, value ? "true" : "false");
    } catch {
      // Ignore storage errors
    }
  };

  const toggleSeniorMode = () => setSeniorMode(!seniorMode);

  return (
    <SeniorModeContext.Provider
      value={{ seniorMode, toggleSeniorMode, setSeniorMode }}
    >
      {children}
    </SeniorModeContext.Provider>
  );
}

export function useSeniorMode(): SeniorModeContextValue {
  return useContext(SeniorModeContext);
}
