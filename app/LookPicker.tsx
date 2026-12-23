"use client";

import { useEffect, useState } from "react";

// Temporary, for comparing looks. The colours are in looks.css.
const looks = ["Simple", "Raised", "Arena", "Beach", "Night"];
const STORAGE_KEY = "look";

export function LookPicker() {
  const [look, setLook] = useState(looks[0]);

  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved && looks.includes(saved)) setLook(saved);
  }, []);

  useEffect(() => {
    document.documentElement.dataset.look = look.toLowerCase();
  }, [look]);

  return (
    <div className="look-picker" role="group" aria-label="Look">
      {looks.map((name) => (
        <button
          key={name}
          aria-pressed={name === look}
          onClick={() => {
            setLook(name);
            localStorage.setItem(STORAGE_KEY, name);
          }}
        >
          {name}
        </button>
      ))}
    </div>
  );
}
