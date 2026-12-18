"use client";

import { useState } from "react";
import {
  cmykToHex,
  formatCmyk,
  hexToCmyk,
  isValidHex,
  normalizeHex,
  parseCmyk,
} from "@/lib/color";

type InputMode = "hex" | "cmyk";

interface HexColorFieldProps {
  value: string;
  onChange: (hex: string) => void;
  label?: string;
}

function displayFor(hex: string, mode: InputMode): string {
  return mode === "cmyk" ? formatCmyk(hexToCmyk(hex)) : hex;
}

/** Turns the typed text into a normalized hex, or null if it doesn't parse. */
function toHex(text: string, mode: InputMode): string | null {
  if (mode === "cmyk") {
    const cmyk = parseCmyk(text);
    return cmyk ? cmykToHex(cmyk) : null;
  }
  return isValidHex(text) ? normalizeHex(text) : null;
}

export function HexColorField({ value, onChange, label }: HexColorFieldProps) {
  const [mode, setMode] = useState<InputMode>("hex");
  const [text, setText] = useState(value);
  const [syncedValue, setSyncedValue] = useState(value);

  if (value !== syncedValue) {
    setSyncedValue(value);
    setText(displayFor(value, mode));
  }

  const parsed = toHex(text, mode);
  const valid = parsed !== null;

  const commit = () => {
    if (parsed) {
      onChange(parsed);
      // Show the canonical form (e.g. "0,50,100,0" → "0, 50, 100, 0").
      setText(displayFor(parsed, mode));
    } else {
      setText(displayFor(value, mode));
    }
  };

  const switchMode = (next: InputMode) => {
    if (next === mode) return;
    setMode(next);
    setText(displayFor(parsed ?? value, next));
  };

  return (
    <div className="flex flex-col gap-1">
      {label && (
        <label className="text-sm font-medium text-neutral-700">{label}</label>
      )}
      <div className="flex items-center gap-2">
        <input
          type="color"
          value={parsed ?? value}
          onChange={(e) => {
            setText(displayFor(e.target.value, mode));
            onChange(e.target.value);
          }}
          className="h-10 w-10 rounded border border-neutral-300 cursor-pointer bg-transparent"
        />
        <input
          type="text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => e.key === "Enter" && commit()}
          placeholder={mode === "cmyk" ? "C, M, Y, K" : "#a1b2c3"}
          aria-label={mode === "cmyk" ? "CMYK percentages" : "Hex color"}
          className={`${mode === "cmyk" ? "w-40" : "w-32"} rounded-md border px-3 py-2 text-sm font-mono focus:outline-none focus:ring-2 ${
            valid
              ? "border-neutral-300 focus:ring-neutral-400"
              : "border-red-400 focus:ring-red-400"
          }`}
        />
        <div
          role="group"
          aria-label="Color format"
          className="flex overflow-hidden rounded-md border border-neutral-300 text-xs font-medium"
        >
          {(["hex", "cmyk"] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => switchMode(m)}
              aria-pressed={mode === m}
              className={`px-2 py-2 ${
                mode === m
                  ? "bg-neutral-900 text-white"
                  : "bg-white text-neutral-600 hover:bg-neutral-100"
              }`}
            >
              {m === "hex" ? "Hex" : "CMYK"}
            </button>
          ))}
        </div>
      </div>
      {!valid && (
        <span className="text-xs text-red-500">
          {mode === "cmyk"
            ? "Enter four values from 0–100, e.g. 0, 45, 90, 10"
            : "Invalid hex color"}
        </span>
      )}
    </div>
  );
}
