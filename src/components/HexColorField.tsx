"use client";

import { useState, type ClipboardEvent } from "react";
import {
  CMYK,
  cmykToHex,
  hexToCmyk,
  isValidHex,
  normalizeHex,
  parseCmyk,
} from "@/lib/color";

type InputMode = "hex" | "cmyk";

type CmykText = Record<keyof CMYK, string>;

const CMYK_CHANNELS = [
  { key: "c", label: "C", name: "Cyan" },
  { key: "m", label: "M", name: "Magenta" },
  { key: "y", label: "Y", name: "Yellow" },
  { key: "k", label: "K", name: "Black" },
] as const;

interface HexColorFieldProps {
  value: string;
  onChange: (hex: string) => void;
  label?: string;
  /**
   * Shows a button with this label in CMYK mode, and only applies the CMYK
   * values when it's pressed. Without it they apply on leaving the fields.
   */
  cmykButtonLabel?: string;
}

function toCmykText(cmyk: CMYK): CmykText {
  return {
    c: String(cmyk.c),
    m: String(cmyk.m),
    y: String(cmyk.y),
    k: String(cmyk.k),
  };
}

function parseCmykText({ c, m, y, k }: CmykText): CMYK | null {
  // An empty field leaves fewer than four values, which doesn't parse.
  return parseCmyk([c, m, y, k].join(","));
}

function isValidPercentage(text: string): boolean {
  return parseCmykText({ c: text, m: "0", y: "0", k: "0" }) !== null;
}

export function HexColorField({
  value,
  onChange,
  label,
  cmykButtonLabel,
}: HexColorFieldProps) {
  const [mode, setMode] = useState<InputMode>("hex");
  const [text, setText] = useState(value);
  const [cmykText, setCmykText] = useState(() => toCmykText(hexToCmyk(value)));
  const [syncedValue, setSyncedValue] = useState(value);

  const syncTo = (hex: string) => {
    setSyncedValue(hex);
    setText(hex);
    setCmykText(toCmykText(hexToCmyk(hex)));
  };

  if (value !== syncedValue) syncTo(value);

  const parsedHex = isValidHex(text) ? normalizeHex(text) : null;
  const parsedCmyk = parseCmykText(cmykText);
  const valid = mode === "cmyk" ? parsedCmyk !== null : parsedHex !== null;

  const commitHex = () => {
    // Unchanged text must not re-derive (and round) the CMYK values.
    if (parsedHex === value) setText(value);
    else if (parsedHex) onChange(parsedHex);
    else setText(value);
  };

  const commitCmyk = () => {
    if (!parsedCmyk) return;
    const hex = cmykToHex(parsedCmyk);
    // Mark as synced so the fields keep what was typed: converting back from
    // hex can shift the percentages slightly.
    setSyncedValue(hex);
    setText(hex);
    onChange(hex);
  };

  const pasteCmyk = (e: ClipboardEvent) => {
    const pasted = parseCmyk(e.clipboardData.getData("text"));
    if (!pasted) return;
    e.preventDefault();
    setCmykText(toCmykText(pasted));
  };

  return (
    <div className="flex flex-col gap-1">
      {label && (
        <label className="text-sm font-medium text-neutral-700">{label}</label>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <input
          type="color"
          value={mode === "hex" ? (parsedHex ?? value) : value}
          onChange={(e) => {
            syncTo(e.target.value);
            onChange(e.target.value);
          }}
          className="h-10 w-10 rounded border border-neutral-300 cursor-pointer bg-transparent"
        />
        {mode === "hex" ? (
          <input
            type="text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            onBlur={commitHex}
            onKeyDown={(e) => e.key === "Enter" && commitHex()}
            placeholder="#a1b2c3"
            aria-label="Hex color"
            className={`w-32 rounded-md border px-3 py-2 text-sm font-mono focus:outline-none focus:ring-2 ${
              valid
                ? "border-neutral-300 focus:ring-neutral-400"
                : "border-red-400 focus:ring-red-400"
            }`}
          />
        ) : (
          <div
            role="group"
            aria-label="CMYK percentages"
            className="flex items-center gap-2"
            onBlur={(e) => {
              if (cmykButtonLabel || e.currentTarget.contains(e.relatedTarget)) {
                return;
              }
              if (parsedCmyk) commitCmyk();
              else setCmykText(toCmykText(hexToCmyk(value)));
            }}
          >
            {CMYK_CHANNELS.map(({ key, label: channelLabel, name }) => {
              const channelValid = isValidPercentage(cmykText[key]);
              return (
                <label
                  key={key}
                  className="flex items-center gap-1 text-xs font-medium text-neutral-600"
                >
                  {channelLabel}
                  <input
                    type="text"
                    inputMode="decimal"
                    value={cmykText[key]}
                    onChange={(e) =>
                      setCmykText({ ...cmykText, [key]: e.target.value })
                    }
                    onFocus={(e) => e.target.select()}
                    onPaste={pasteCmyk}
                    onKeyDown={(e) => e.key === "Enter" && commitCmyk()}
                    aria-label={`${name} percentage`}
                    aria-invalid={!channelValid}
                    className={`w-14 rounded-md border px-2 py-2 text-sm font-mono focus:outline-none focus:ring-2 ${
                      channelValid
                        ? "border-neutral-300 focus:ring-neutral-400"
                        : "border-red-400 focus:ring-red-400"
                    }`}
                  />
                </label>
              );
            })}
          </div>
        )}
        <div
          role="group"
          aria-label="Color format"
          className="flex overflow-hidden rounded-md border border-neutral-300 text-xs font-medium"
        >
          {(["hex", "cmyk"] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMode(m)}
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
        {mode === "cmyk" && cmykButtonLabel && (
          <button
            type="button"
            onClick={commitCmyk}
            disabled={!valid}
            className="rounded-md bg-neutral-900 px-4 py-2 text-sm font-medium text-white hover:bg-neutral-700 disabled:cursor-not-allowed disabled:bg-neutral-300"
          >
            {cmykButtonLabel}
          </button>
        )}
      </div>
      {!valid && (
        <span className="text-xs text-red-500">
          {mode === "cmyk"
            ? "Enter a value from 0–100 in each field"
            : "Invalid hex color"}
        </span>
      )}
    </div>
  );
}
