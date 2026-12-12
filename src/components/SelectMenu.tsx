"use client";

import { Select } from "antd";
import { ChevronDown } from "lucide-react";

export function SelectMenu({
  value,
  options,
  onChange,
  label,
  disabled = false,
}: {
  value: string;
  options: Array<{ value: string; label: string }>;
  onChange: (value: string) => void;
  label: string;
  disabled?: boolean;
}) {
  return (
    <Select
      aria-label={label}
      className="coco-select"
      value={value}
      options={options}
      onChange={onChange}
      disabled={disabled}
      suffixIcon={<ChevronDown size={15} aria-hidden="true" />}
      popupMatchSelectWidth={false}
      styles={{ popup: { root: { minWidth: 180, padding: 6, borderRadius: 12 } } }}
    />
  );
}
