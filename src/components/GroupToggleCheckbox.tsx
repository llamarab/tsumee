"use client";

import { Checkbox } from "@/components/ui/checkbox";

export function GroupToggleCheckbox({
  name,
  value,
  label,
  defaultChecked,
}: {
  name: string;
  value: string;
  label: string;
  defaultChecked?: boolean;
}) {
  return (
    <label className="inline-flex items-center gap-2 px-4 py-2 rounded-full border cursor-pointer select-none transition-colors has-[[data-state=checked]]:bg-primary has-[[data-state=checked]]:text-primary-foreground has-[[data-state=checked]]:border-primary">
      <Checkbox name={name} value={value} className="sr-only" defaultChecked={defaultChecked} />
      {label}
    </label>
  );
}
