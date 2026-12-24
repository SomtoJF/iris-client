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

export default function SuggestionTags({
  id, label, value, onChange, placeholder, options, popular, icon,
}: SuggestionTagsProps) {
  const listId = useId();
  const list = useRef<HTMLUListElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [text, setText] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const query = text.trim();
  const matches = query ? suggest(query, options) : [];
  const exact = options.find((option) => sameTag(option, query));
  const rows = query
    ? [
        ...matches.map(({ value: tag }) => ({ tag, custom: false })),
        ...(!exact && !value.some((tag) => sameTag(tag, query)) ? [{ tag: query, custom: true }] : []),
      ]
    : popular.map((tag) => ({ tag, custom: false }));
  const expanded = open && rows.length > 0;
  const activeRow = expanded && active >= 0 && active < rows.length ? active : -1;

  useEffect(() => {
    if (activeRow >= 0) list.current?.children[activeRow]?.scrollIntoView({ block: "nearest" });
  }, [activeRow]);

  function commit(tag: string) {
    if (tag && !value.some((item) => sameTag(item, tag))) onChange([...value, tag]);
    setText("");
    setActive(-1);
  }

  function pick(tag: string) {
    if (value.some((item) => sameTag(item, tag))) {
      onChange(value.filter((item) => !sameTag(item, tag)));
      setText("");
      setActive(-1);
    } else {
      commit(tag);
    }
    input.current?.focus();
  }

  return (
    <div className="relative">
      <div className="flex min-h-[38px] flex-wrap items-center gap-1.5 rounded-[10px] border border-grey-100 bg-white px-1.5 py-1.5 transition-colors hover:border-grey-200 focus-within:border-purple-300 focus-within:ring-[3px] focus-within:ring-purple-50">
        {value.map((tag) => (
          <span key={tag} className="ts-sm inline-flex min-h-6 max-w-full items-center gap-1.5 rounded-[6px] bg-grey-50 pl-2 pr-1 text-grey-900">
            {icon?.(tag)}<span className="wrap-anywhere">{tag}</span>
            <button type="button" aria-label={`Remove ${tag}`} onClick={() => onChange(value.filter((item) => item !== tag))}
              className="grid size-4 shrink-0 place-items-center rounded-[4px] text-grey-400 hover:bg-grey-100 hover:text-grey-900">
              <Close aria-hidden className="size-3" />
            </button>
          </span>
        ))}
        <input ref={input} id={id} role="combobox" aria-autocomplete="list" aria-expanded={expanded}
          aria-controls={expanded ? listId : undefined} aria-activedescendant={activeRow >= 0 ? `${listId}-${activeRow}` : undefined}
          value={text} placeholder={value.length ? "Add another" : placeholder}
          onFocus={() => setOpen(true)}
          onBlur={() => { setOpen(false); commit(exact ?? query); }}
          onChange={(event) => { setText(event.target.value); setActive(-1); setOpen(true); }}
          onKeyDown={(event) => {
            if (event.nativeEvent.isComposing) return;
            if (event.key === "ArrowDown" || event.key === "ArrowUp") {
              if (!rows.length) return;
              event.preventDefault();
              setOpen(true);
              setActive(event.key === "ArrowDown" ? Math.min(activeRow + 1, rows.length - 1)
                : activeRow < 0 ? rows.length - 1 : Math.max(activeRow - 1, 0));
            } else if (event.key === "Enter" && (activeRow >= 0 || query)) {
              event.preventDefault();
              if (activeRow >= 0) pick(rows[activeRow].tag);
              else commit(exact ?? query);
            } else if (event.key === "Escape") {
              setOpen(false);
              setActive(-1);
            } else if (event.key === "Backspace" && !text && value.length) {
              onChange(value.slice(0, -1));
            }
          }}
          className="ts-sm h-6 min-w-[120px] flex-1 bg-transparent px-1.5 text-grey-900 outline-none placeholder:text-grey-400" />
      </div>
      {expanded && (
        <div className="absolute inset-x-0 top-[calc(100%+6px)] z-30 rounded-[12px] border border-grey-100 bg-white p-1 shadow-lg">
          <p className="ts-xs px-2.5 pb-1 pt-1.5 text-grey-400">
            {query ? matches.length && matches.every(({ typos }) => typos > 0) ? "Did you mean" : "Suggestions" : "Popular"}
          </p>
          <ul id={listId} ref={list} role="listbox" aria-label={label} aria-multiselectable="true" className="max-h-[264px] overflow-y-auto">
            {rows.map(({ tag, custom }, index) => {
              const selected = value.some((item) => sameTag(item, tag));
              return (
                <li key={tag} id={`${listId}-${index}`} role="option" aria-selected={selected}
                  onMouseDown={(event) => event.preventDefault()} onClick={() => pick(tag)}
                  className={cn("ts-sm flex min-h-9 cursor-pointer items-center gap-2 rounded-[8px] px-2.5 py-1 text-grey-900 hover:bg-grey-50", activeRow === index && "bg-grey-50")}>
                  {custom ? <Add aria-hidden className="size-4 shrink-0 text-grey-400" /> : icon?.(tag)}
                  <span className="min-w-0 wrap-anywhere">{custom ? `Use “${tag}” as typed` : tag}</span>
                  {selected && <CheckFill aria-hidden className="ml-auto size-4 shrink-0 text-purple-400" />}
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
