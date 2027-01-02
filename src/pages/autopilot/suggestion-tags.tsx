import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { Add, CheckFill, Close } from "@/components/redesign/icons";
import { cn } from "@/lib/utils";
import { suggest } from "./suggestions";

const sameTag = (left: string, right: string) => left.toLowerCase() === right.toLowerCase();

interface SuggestionTagsProps {
  id: string;
  label: string;
  value: string[];
  onChange: (value: string[]) => void;
  placeholder: string;
  options: string[];
  popular: string[];
  icon?: (label: string) => ReactNode;
}

interface SuggestionTagFieldProps {
  id: string;
  label: string;
  text: string;
  placeholder: string;
  tags: { key: string; label: string; title?: string; icon?: ReactNode }[];
  options: { key: string; content: ReactNode; selected: boolean }[];
  heading: string;
  footer?: ReactNode;
  disabled?: boolean;
  invalid?: boolean;
  hideDropdown?: boolean;
  onInput: (text: string) => void;
  onRemove: (key: string) => void;
  onPick: (key: string) => void;
  onCommit?: () => void;
  onEnter?: () => void;
}

export function SuggestionTagField({
  id, label, text, placeholder, tags, options, heading, footer, disabled, invalid, hideDropdown, onInput, onRemove, onPick, onCommit, onEnter,
}: SuggestionTagFieldProps) {
  const listId = useId();
  const list = useRef<HTMLUListElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const expanded = open && !disabled && !hideDropdown && (options.length > 0 || Boolean(footer));
  const activeRow = expanded && active >= 0 && active < options.length ? active : -1;
  const commitOnEnter = onEnter ?? onCommit;

  useEffect(() => {
    if (activeRow >= 0) list.current?.children[activeRow]?.scrollIntoView({ block: "nearest" });
  }, [activeRow]);

  function pick(key: string) {
    onPick(key);
    setActive(-1);
    input.current?.focus();
  }

  return (
    <div className="relative" onBlur={(event) => {
      if (event.currentTarget.contains(event.relatedTarget)) return;
      setOpen(false);
      setActive(-1);
      onCommit?.();
    }}>
      <div className={cn("flex min-h-[38px] flex-wrap items-center gap-1.5 rounded-[10px] border border-grey-100 bg-white px-1.5 py-1.5 transition-colors hover:border-grey-200 focus-within:border-purple-300 focus-within:ring-[3px] focus-within:ring-purple-50", invalid && "border-red-300 focus-within:border-red-300 focus-within:ring-red-50")}>
        {tags.map(({ key, label: tag, title, icon }) => (
          <span key={key} title={title} className="ts-sm inline-flex min-h-6 max-w-full items-center gap-1.5 rounded-[6px] bg-grey-50 pl-2 pr-1 text-grey-900">
            {icon}<span className="wrap-anywhere">{tag}</span>
            <button type="button" aria-label={`Remove ${title ?? tag}`} onClick={() => onRemove(key)}
              className="grid size-4 shrink-0 place-items-center rounded-[4px] text-grey-400 hover:bg-grey-100 hover:text-grey-900">
              <Close aria-hidden className="size-3" />
            </button>
          </span>
        ))}
        <input ref={input} id={id} role="combobox" aria-autocomplete="list" aria-expanded={expanded}
          aria-invalid={invalid || undefined}
          aria-controls={expanded ? listId : undefined} aria-activedescendant={activeRow >= 0 ? `${listId}-${activeRow}` : undefined}
          value={text} placeholder={disabled ? placeholder : tags.length ? "Add another" : placeholder}
          disabled={disabled} autoComplete="off"
          onFocus={() => setOpen(true)}
          onClick={() => setOpen(true)}
          onChange={(event) => { onInput(event.target.value); setActive(-1); setOpen(true); }}
          onKeyDown={(event) => {
            if (event.nativeEvent.isComposing) return;
            if (event.key === "ArrowDown" || event.key === "ArrowUp") {
              if (!options.length || hideDropdown) return;
              event.preventDefault();
              setOpen(true);
              setActive(event.key === "ArrowDown" ? Math.min(activeRow + 1, options.length - 1)
                : activeRow < 0 ? options.length - 1 : Math.max(activeRow - 1, 0));
            } else if (event.key === "Enter" && (activeRow >= 0 || (text.trim() && commitOnEnter))) {
              event.preventDefault();
              if (activeRow >= 0) pick(options[activeRow].key);
              else {
                commitOnEnter?.();
                setActive(-1);
              }
            } else if (event.key === "Escape") {
              setOpen(false);
              setActive(-1);
            } else if (event.key === "Backspace" && !text && tags.length) {
              onRemove(tags[tags.length - 1].key);
            }
          }}
          className="ts-sm h-6 min-w-[120px] flex-1 bg-transparent px-1.5 text-grey-900 outline-none placeholder:text-grey-400" />
      </div>
      {expanded && (
        <div className="absolute inset-x-0 top-[calc(100%+6px)] z-30 rounded-[12px] border border-grey-100 bg-white p-1 shadow-lg">
          {options.length > 0 && <p className="ts-xs px-2.5 pb-1 pt-1.5 text-grey-400">{heading}</p>}
          <ul id={listId} ref={list} role="listbox" aria-label={label} aria-multiselectable="true" className="max-h-[264px] overflow-y-auto">
            {options.map(({ key, content, selected }, index) => (
              <li key={key} id={`${listId}-${index}`} role="option" aria-selected={selected}
                onMouseDown={(event) => event.preventDefault()} onClick={() => pick(key)}
                className={cn("ts-sm flex min-h-9 cursor-pointer items-center gap-2 rounded-[8px] px-2.5 py-1 text-grey-900 hover:bg-grey-50", activeRow === index && "bg-grey-50")}>
                {content}
                {selected && <CheckFill aria-hidden className="ml-auto size-4 shrink-0 text-purple-400" />}
              </li>
            ))}
          </ul>
          {footer}
        </div>
      )}
    </div>
  );
}

export default function SuggestionTags({
  id, label, value, onChange, placeholder, options, popular, icon,
}: SuggestionTagsProps) {
  const [text, setText] = useState("");
  const query = text.trim();
  const matches = query ? suggest(query, options) : [];
  const exact = options.find((option) => sameTag(option, query));
  const rows = query
    ? [
        ...matches.map(({ value: tag }) => ({ tag, custom: false })),
        ...(!exact && !value.some((tag) => sameTag(tag, query)) ? [{ tag: query, custom: true }] : []),
      ]
    : popular.map((tag) => ({ tag, custom: false }));

  function commit(tag: string) {
    if (tag && !value.some((item) => sameTag(item, tag))) onChange([...value, tag]);
    setText("");
  }

  return (
    <SuggestionTagField id={id} label={label} text={text} placeholder={placeholder}
      heading={query ? matches.length && matches.every(({ typos }) => typos > 0) ? "Did you mean" : "Suggestions" : "Popular"}
      tags={value.map((tag) => ({ key: tag, label: tag, icon: icon?.(tag) }))}
      options={rows.map(({ tag, custom }) => ({
        key: tag,
        selected: value.some((item) => sameTag(item, tag)),
        content: <>
          {custom ? <Add aria-hidden className="size-4 shrink-0 text-grey-400" /> : icon?.(tag)}
          <span className="min-w-0 wrap-anywhere">{custom ? `Use “${tag}” as typed` : tag}</span>
        </>,
      }))}
      onInput={setText} onRemove={(tag) => onChange(value.filter((item) => item !== tag))}
      onCommit={() => commit(exact ?? query)} onPick={(tag) => {
        if (value.some((item) => sameTag(item, tag))) {
          onChange(value.filter((item) => !sameTag(item, tag)));
          setText("");
        } else commit(tag);
      }} />
  );
}
