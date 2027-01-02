import { useState } from "react";
import { CheckFill, Down } from "@/components/redesign/icons";
import { Btn } from "@/components/redesign/ui";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

export function SearchableSelect({ id, label, value, onChange, options, placeholder, search, invalid, describedBy }: {
  id: string;
  label?: string;
  value: string;
  onChange: (value: string) => void;
  options: readonly { value: string; label: string; description?: string }[];
  placeholder: string;
  search: string;
  invalid?: boolean;
  describedBy?: string;
}) {
  const [open, setOpen] = useState(false);
  const selectedLabel = options.find((option) => option.value === value)?.label;
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Btn id={id} variant="outline" size="md" aria-label={label} aria-invalid={invalid} aria-describedby={describedBy}
          className={cn("w-full min-w-0 justify-between px-3 focus-visible:outline-purple-400 aria-invalid:border-red-300", !selectedLabel && "text-grey-400")}>
          <span className="truncate">{selectedLabel ?? (value || placeholder)}</span><Down aria-hidden />
        </Btn>
      </PopoverTrigger>
      <PopoverContent align="start" collisionPadding={10}
        className="iris-redesign w-(--radix-popover-trigger-width) min-w-[200px] max-w-(--radix-popover-content-available-width) rounded-[10px] border-grey-100 p-0">
        <Command>
          <CommandInput placeholder={search} />
          <CommandList>
            <CommandEmpty>No matches.</CommandEmpty>
            <CommandGroup>
              {options.map((option) => (
                <CommandItem key={option.value} value={option.value} keywords={[option.label, option.description ?? ""]}
                  onSelect={() => { onChange(option.value); setOpen(false); }}>
                  <span className="min-w-0 flex-1">
                    <span className="block">{option.label}</span>
                    {option.description && <span className="ts-xs block text-grey-500">{option.description}</span>}
                  </span>
                  {value === option.value && <CheckFill aria-hidden className="size-4 shrink-0" />}
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
