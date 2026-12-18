import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";
import { cn } from "@/lib/utils";
import * as I from "./icons";

const FIELD = "ts-sm w-full rounded-[10px] border border-grey-100 bg-white text-grey-900 outline-none transition-[border-color,box-shadow] placeholder:text-grey-400 hover:border-grey-200 focus:border-purple-300 focus:ring-[3px] focus:ring-purple-50 disabled:opacity-50 aria-[invalid=true]:border-red-300 aria-[invalid=true]:focus:ring-red-50";

export function Input({ className, icon, ...p }: InputHTMLAttributes<HTMLInputElement> & { icon?: ReactNode }) {
  if (!icon) return <input {...p} className={cn(FIELD, "h-[38px] px-3", className)} />;
  return (
    <label className="relative block">
      <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-grey-400 [&_svg]:size-4">{icon}</span>
      <input {...p} className={cn(FIELD, "h-[38px] pl-9 pr-3", className)} />
    </label>
  );
}
export function Textarea({ className, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea {...props} className={cn(FIELD, "min-h-24 resize-y px-3 py-2", className)} />;
}

export function Select({ className, children, ...p }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <span className={cn("relative block", className)}>
      <select {...p} className={cn(FIELD, "h-[38px] cursor-pointer appearance-none pl-3 pr-9")}>{children}</select>
      <I.Down className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-grey-500" />
    </span>
  );
}

/** Free text that turns into chips on Enter or comma. Backspace on an empty input removes the last one. */
