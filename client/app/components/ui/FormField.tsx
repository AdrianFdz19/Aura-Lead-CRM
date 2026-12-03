// components/ui/FormField.tsx
"use client";

import React from "react";

interface SelectOption {
  value: string;
  label: string;
}

interface FormFieldProps {
  id: string;
  label: string;
  name: string;
  value: string;
  onChange: (
    e: React.ChangeEvent<
      HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
    >
  ) => void;
  as?: "input" | "select" | "textarea";
  type?: "text" | "number";
  step?: string;
  min?: string;
  max?: string;
  placeholder?: string;
  options?: SelectOption[];
  rows?: number;
  required?: boolean;
  prefix?: React.ReactNode;
  compact?: boolean;
}

const NO_NUMBER_ARROWS =
  "[appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none";

export default function FormField({
  id,
  label,
  name,
  value,
  onChange,
  as = "input",
  type = "text",
  step,
  min,
  max,
  placeholder,
  options = [],
  rows = 3,
  required = false,
  prefix,
  compact = false,
}: FormFieldProps) {
  const baseControlClass = `w-full bg-white border border-zinc-200 rounded-md text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:border-zinc-400 transition ${
    compact ? "px-2.5 py-1.5 text-xs" : "px-3 py-2 text-sm"
  }`;

  return (
    <div className="min-w-0">
      <label
        htmlFor={id}
        className={`block font-medium text-zinc-700 ${
          compact ? "text-[11px] text-zinc-500 mb-1" : "text-xs mb-1.5"
        }`}
      >
        {label}
      </label>

      {as === "select" ? (
        <select
          id={id}
          name={name}
          value={value}
          onChange={onChange}
          required={required}
          className={`${baseControlClass} font-medium text-zinc-800 shadow-[0_1px_1px_rgba(0,0,0,0.03)]`}
        >
          {options.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      ) : as === "textarea" ? (
        <textarea
          id={id}
          name={name}
          value={value}
          onChange={onChange}
          rows={rows}
          placeholder={placeholder}
          required={required}
          className={`${baseControlClass} resize-none`}
        />
      ) : (
        <div className="relative flex items-center">
          {prefix && (
            <span className="absolute left-2.5 text-zinc-400 pointer-events-none">
              {prefix}
            </span>
          )}
          <input
            id={id}
            type={type}
            step={step}
            min={min}
            max={max}
            name={name}
            value={value}
            onChange={onChange}
            placeholder={placeholder}
            required={required}
            className={`${baseControlClass} ${
              type === "number" ? `tabular-nums ${NO_NUMBER_ARROWS}` : ""
            } ${prefix ? "pl-8" : ""}`}
          />
        </div>
      )}
    </div>
  );
}