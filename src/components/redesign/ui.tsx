import { MailArt, type ArtName } from "./art";
import { motion } from "motion/react";
import { Tabs as RadixTabs } from "radix-ui";
import {
  forwardRef,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
  type ButtonHTMLAttributes,
  type ComponentProps,
  type ReactNode,
} from "react";
import { Link } from "react-router";
import { logoSrc, logoSrcForDomain } from "./logo";
import { cn } from "@/lib/utils";
import { hostOf } from "./format";
import {
  getApplicationStatus,
  getReplyStatus,
  REPLY,
  type Tone,
} from "./status";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";

import { ArrowRightUp, Search, Close } from "./icons";

// ---------- Brand: the iris mark, exported from the sidebar's logo frame
export function IrisMark({ className = "size-5" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 20 20"
      aria-hidden
      className={cn("shrink-0 text-purple-400", className)}
    >
      <path
        fill="currentColor"
        stroke="currentColor"
        strokeWidth={0.3}
        d="M13.6784 1.59985C16.2631 1.63072 18.3726 3.75619 18.3845 6.33351L18.386 13.6673C18.3743 16.245 16.2627 18.3687 13.6772 18.3976L6.32188 18.4002C3.73713 18.3693 1.62769 16.2438 1.61576 13.6665L1.61426 6.33275C1.62602 3.75502 3.73755 1.63131 6.32305 1.60244L13.6784 1.59985ZM13.7647 2.44074C11.6863 2.42589 10.0001 4.11477 10.0001 6.20611C10.0001 4.11477 8.31452 2.4279 6.23661 2.44275C4.15737 2.46269 2.46132 4.16724 2.45298 6.2424C2.44656 8.3173 4.13201 10 6.21726 10C4.13201 10 2.44722 11.6825 2.45448 13.7569C2.46274 15.8317 4.15704 17.5377 6.23561 17.5593C8.31402 17.5741 10.0001 15.8853 10.0001 13.7939C10.0001 15.8853 11.6858 17.5721 13.7637 17.5573C15.843 17.5373 17.539 15.8328 17.5473 13.7576C17.5537 11.6832 15.8691 10.0008 13.7845 10C15.8691 9.99917 17.5531 8.31697 17.5458 6.24315C17.5375 4.16833 15.8432 2.46235 13.7647 2.44074Z"
      />
    </svg>
  );
}

// ---------- Buttons
// One shape everywhere: r10, 16px icon, 6px gap, ts-sm. Two heights only:
//   md = 38px, anything on the page itself (title-row action, toolbars, empty states). Matches the 38px search/view buttons.
//   sm = 32px, anything inside a row, a panel or a strip.
// dark = the one primary action (Apply). outline = every secondary action. quiet = row actions (Grey/50).
// danger = Delete. ghost = low-emphasis text button. "raised" is kept as a name but now renders as outline,
// so Last 7 days / Review matches match the toolbar buttons beside them.
type Variant = "dark" | "quiet" | "raised" | "outline" | "danger" | "ghost";
const VARIANT: Record<Variant, string> = {
  dark: "bg-grey-900 text-white hover:bg-black [&_svg]:text-white",
  quiet: "bg-grey-50 text-grey-900 hover:bg-grey-100",
  raised:
    "border border-grey-100 bg-white text-grey-900 hover:bg-grey-25 [&_svg]:text-grey-500",
  outline:
    "border border-grey-100 bg-white text-grey-900 hover:bg-grey-25 [&_svg]:text-grey-500",
  danger:
    "border border-grey-100 bg-white text-red-600 hover:bg-red-50 [&_svg]:text-red-600",
  ghost:
    "text-grey-500 hover:bg-grey-50 hover:text-grey-900 [&_svg]:text-grey-400",
};
const SIZE = { sm: "h-8 px-2.5 gap-1.5", md: "h-[38px] px-3 gap-1.5" };
type ButtonLook = {
  variant?: Variant;
  size?: keyof typeof SIZE;
  className?: string;
};

function buttonClassName({
  variant = "quiet",
  size = "sm",
  className,
}: ButtonLook) {
  return cn(
    "ts-sm inline-flex shrink-0 items-center justify-center whitespace-nowrap rounded-[10px] transition-[background-color,transform] duration-150 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-45 [&_svg]:size-4 [&_svg]:shrink-0",
    VARIANT[variant],
    SIZE[size],
    className,
  );
}

export const Btn = forwardRef<
  HTMLButtonElement,
  ButtonHTMLAttributes<HTMLButtonElement> & {
    variant?: Variant;
    size?: keyof typeof SIZE;
  }
>(function Btn({ variant, size, className, children, ...rest }, ref) {
  return (
    <button
      ref={ref}
      type="button"
      {...rest}
      className={buttonClassName({ variant, size, className })}
    >
      {children}
    </button>
  );
});

export function BtnLink({
  variant,
  size,
  className,
  ...props
}: ComponentProps<typeof Link> & ButtonLook) {
  return (
    <Link
      {...props}
      className={buttonClassName({ variant, size, className })}
    />
  );
}
/** 38px square toolbar button with a 20px icon (the search button beside the tabs). */
export function ToolButton({
  label,
  active,
  className,
  children,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  label: string;
  active?: boolean;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      aria-pressed={active}
      {...rest}
      className={cn(
        "grid size-[38px] shrink-0 place-items-center rounded-[10px] border border-grey-100 text-grey-900 transition-colors hover:bg-grey-25 [&_svg]:size-5",
        active && "bg-grey-50",
        className,
      )}
    >
      {children}
    </button>
  );
}
/** Collapsed: the 38px search button. Open: a 260px field (or full width with `always`). */
export function SearchBox({
  value,
  onChange,
  placeholder,
  always,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  always?: boolean;
}) {
  const [open, setOpen] = useState(always || !!value);
  if (!open)
    return (
      <ToolButton label="Search" onClick={() => setOpen(true)}>
        <Search />
      </ToolButton>
    );
  return (
    <label
      className={cn(
        "ts-sm flex h-[38px] items-center gap-2 rounded-[10px] border border-grey-100 px-3 text-grey-400 focus-within:border-grey-300 [&_svg]:size-5 [&_svg]:shrink-0",
        always ? "w-full max-w-[490px]" : "w-[260px]",
      )}
    >
      <Search />
      <input
        autoFocus={!always}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onBlur={() => !value && !always && setOpen(false)}
        placeholder={placeholder}
        className="min-w-0 flex-1 bg-transparent text-grey-900 outline-none placeholder:text-grey-400"
      />
    </label>
  );
}
export function IconBtn({
  label,
  className,
  children,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      {...rest}
      className={cn(
        "grid size-[26px] shrink-0 place-items-center rounded-[8px] text-grey-400 transition-colors hover:bg-grey-50 hover:text-grey-900 [&_svg]:size-4",
        className,
      )}
    >
      {children}
    </button>
  );
}

// ---------- Page frame: title row, 32/40 padding, 24 gap
export function Page({
  title,
  action,
  children,
  className,
}: {
  title: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex min-w-0 flex-col gap-8 px-5 py-6 sm:px-10 sm:py-8",
        className,
      )}
    >
      <div className="flex min-h-9 flex-wrap items-center justify-between gap-x-4 gap-y-3">
        <h1 className="ts-title text-grey-900">{title}</h1>
        {action}
      </div>
      {children}
    </div>
  );
}

export function AutopilotStrip({
  icon,
  children,
  action,
}: {
  icon: ReactNode;
  children: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="flex min-h-12 items-center gap-3 rounded-[18px] bg-purple-50 py-2 pl-4 pr-2">
      <span className="shrink-0 text-purple-300 [&_svg]:size-[18px]">
        {icon}
      </span>
      <div className="ts-sm min-w-0 flex-1 text-purple-400">{children}</div>
      {action}
    </div>
  );
}

// ---------- Tabs: "To review 5" (active = Grey/50 fill, r10, 8/12)
/** Tabs: the Grey/50 pill slides to the selected tab instead of jumping. Counts morph in place. */
export function Tabs<T extends string>({
  value,
  onChange,
  tabs,
  label,
  children,
  listClassName,
}: {
  value: T;
  onChange: (v: T) => void;
  label?: string;
  children?: ReactNode;
  listClassName?: string;
  tabs: { value: T; label: string; count?: number }[];
}) {
  const id = useId();
  return (
    <RadixTabs.Root value={value} onValueChange={(next) => onChange(next as T)}>
      <RadixTabs.List aria-label={label} className={cn("flex min-w-0 items-center gap-1 overflow-x-auto no-scrollbar", listClassName)}>
        {tabs.map((t) => (
          <RadixTabs.Trigger
            key={t.value}
            value={t.value}
            className={cn(
              "ts-sm relative flex h-9 shrink-0 items-center gap-1.5 rounded-[10px] px-3 text-grey-900 transition-colors",
              value !== t.value && "hover:bg-grey-25",
            )}
          >
            {value === t.value && (
              <motion.span
                layoutId={`tab-${id}`}
                className="absolute inset-0 rounded-[10px] bg-grey-50"
                transition={{ type: "spring", stiffness: 500, damping: 40 }}
              />
            )}
            <span className="relative">{t.label}</span>
            {t.count !== undefined && (
              <span className="relative tabular-nums text-grey-400">
                {t.count}
              </span>
            )}
          </RadixTabs.Trigger>
        ))}
      </RadixTabs.List>
      {children}
    </RadixTabs.Root>
  );
}

/** List / board switch: a 38px bordered pair, the selected half filled Grey/50. */
export function ViewSwitch<T extends string>({
  value,
  onChange,
  options,
}: {
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: string; icon: ReactNode }[];
}) {
  return (
    <div className="flex h-[38px] shrink-0 items-center gap-px rounded-[10px] border border-grey-100 p-px">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-label={o.label}
          title={o.label}
          aria-pressed={value === o.value}
          onClick={() => onChange(o.value)}
          className={cn(
            "grid size-[34px] place-items-center rounded-[9px] text-grey-900 transition-colors [&_svg]:size-[18px]",
            value === o.value
              ? "bg-grey-50"
              : "text-grey-500 hover:text-grey-900",
          )}
        >
          {o.icon}
        </button>
      ))}
    </div>
  );
}

// ---------- Checkbox: 14px, r4, Grey/200 border (Grey/300 in the header row)
export function Check({
  checked,
  onChange,
  label,
  header,
  indeterminate,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
  header?: boolean;
  indeterminate?: boolean;
}) {
  return (
    <span className="grid size-[38px] shrink-0 place-items-center">
      <button
        type="button"
        role="checkbox"
        aria-checked={indeterminate ? "mixed" : checked}
        aria-label={label}
        onClick={(e) => {
          e.stopPropagation();
          onChange(!checked);
        }}
        className={cn(
          "grid size-3.5 place-items-center rounded-[4px] border transition-colors",
          checked || indeterminate
            ? "border-purple-400 bg-purple-400"
            : header
              ? "border-grey-300 hover:border-grey-500"
              : "border-grey-200 hover:border-grey-400",
        )}
      >
        {indeterminate ? (
          <span className="h-0.5 w-2 rounded bg-white" />
        ) : (
          checked && (
            <svg viewBox="0 0 12 12" className="size-2.5 text-white">
              <path
                d="M2.5 6.2 5 8.5l4.5-5"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          )
        )}
      </button>
    </span>
  );
}

// ---------- Logos: 32px r8 in tables and panels, 20px r5 in the inbox
export function Logo({
  name,
  url,
  domain,
  size = 32,
}: {
  name?: string | null;
  url?: string;
  domain?: string;
  size?: 20 | 24 | 32;
}) {
  const src = domain ? logoSrcForDomain(domain) : logoSrc(url, name ?? "");
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const r = size === 20 ? 5 : 8;
  if (src && src !== failedSrc) {
    return (
      <img
        src={src}
        alt=""
        aria-hidden
        loading="lazy"
        onError={() => setFailedSrc(src)}
        draggable={false}
        className="shrink-0 bg-white object-cover"
        style={{ width: size, height: size, borderRadius: r }}
      />
    );
  }
  return <CompanyAvatar name={name} size={size} />;
}

const COMPANY_TONES = [
  "bg-purple-50 text-purple-600",
  "bg-blue-50 text-blue-600",
  "bg-green-50 text-green-600",
  "bg-orange-50 text-orange-600",
  "bg-pink-50 text-pink-600",
];

export function CompanyAvatar({
  name,
  size = 32,
}: {
  name?: string | null;
  size?: 20 | 24 | 32;
}) {
  const normalized = name?.trim() ?? "";
  const toneIndex =
    Array.from(normalized.toLowerCase()).reduce(
      (sum, char) => sum + char.codePointAt(0)!,
      0,
    ) % COMPANY_TONES.length;
  const initials = normalized
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => Array.from(word)[0])
    .join("")
    .toUpperCase();
  return (
    <span
      aria-hidden
      className={cn(
        "grid shrink-0 place-items-center font-semibold",
        COMPANY_TONES[toneIndex],
      )}
      style={{
        width: size,
        height: size,
        borderRadius: size === 20 ? 5 : 8,
        fontSize: size * 0.36,
      }}
    >
      {initials || "?"}
    </span>
  );
}

/** Figma node 1326:7242, the link style: Light Blue/50 fill, 0.6px Light Blue/100 border, r6, 2/2/2/6 padding,
 *  Light Blue/600 text with a dotted Light Blue/400 underline, then a 16px arrow-right-up. Every external link uses it. */
export function LinkPill({
  href,
  children,
  className,
}: {
  href: string;
  children?: ReactNode;
  className?: string;
}) {
  const url =
    href.startsWith("http") || href.startsWith("mailto:")
      ? href
      : `https://${href}`;
  return (
    <a
      href={url}
      target="_blank"
      rel="noreferrer"
      onClick={(e) => e.stopPropagation()}
      className={cn(
        "ts-sm group/link inline-flex h-6 min-w-0 max-w-full shrink-0 items-center gap-0.5 rounded-[6px] border-[0.6px] border-sky-100 bg-sky-50 py-0.5 pl-1.5 pr-0.5 text-sky-600 transition-colors hover:border-sky-400/50",
        className,
      )}
    >
      <span className="truncate underline decoration-sky-400 decoration-dotted decoration-[1.4px] underline-offset-[3px] group-hover/link:decoration-solid">
        {children ?? hostOf(href) ?? href}
      </span>
      <ArrowRightUp className="size-4 shrink-0" />
    </a>
  );
}

/** Title over company, the two-line cell every table and panel uses. */
export function JobTitle({
  title,
  company,
  size = "sm",
}: {
  title: string;
  company: string;
  url?: string;
  size?: "sm" | "md";
}) {
  return (
    <div className="min-w-0">
      <div
        className={cn(
          "truncate text-grey-900",
          size === "md" ? "ts-md-bold" : "ts-sm",
        )}
      >
        {title}
      </div>
      <div className="ts-sm truncate text-grey-400">{company}</div>
    </div>
  );
}

// ---------- Status pills (Grey/Blue/Green/… 50 fill, 600 text, r6, 2/6, 16px icon)
const TONE: Record<Tone, string> = {
  grey: "bg-grey-50 text-grey-600",
  blue: "bg-blue-50 text-blue-600",
  sky: "bg-sky-50 text-sky-600",
  green: "bg-green-50 text-green-600",
  orange: "bg-orange-50 text-orange-600",
  red: "bg-red-50 text-red-600",
  purple: "bg-purple-50 text-purple-600",
  pink: "bg-pink-50 text-pink-600",
};
/** Icon colour for each tone: the same text colour the pill uses, so a menu icon matches its badge. */
const TONE_TEXT: Record<Tone, string> = {
  grey: "text-grey-500",
  blue: "text-blue-600",
  sky: "text-sky-600",
  green: "text-green-600",
  orange: "text-orange-600",
  red: "text-red-600",
  purple: "text-purple-600",
  pink: "text-pink-600",
};
export function Pill({
  tone,
  icon,
  children,
  className,
}: {
  tone: Tone;
  icon?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "ts-sm inline-flex h-6 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-[6px] px-1.5 [&_svg]:size-4",
        TONE[tone],
        className,
      )}
    >
      {icon}
      {children}
    </span>
  );
}

export function StatusPill({ status }: { status: string | null | undefined }) {
  const { label, tone, icon } = getApplicationStatus(status);
  return (
    <Pill tone={tone} icon={icon}>
      {label}
    </Pill>
  );
}

// Reply: a 10px r3 square and the label (Figma "Frame 2147226720").
export const Square = ({
  color,
  className,
}: {
  color: string;
  className?: string;
}) => (
  <span
    aria-hidden
    className={cn("inline-block size-2.5 shrink-0 rounded-[3px]", className)}
    style={{ background: color }}
  />
);
export function ReplyLabel({ reply }: { reply: string | null | undefined }) {
  const r = REPLY[getReplyStatus(reply)];
  return (
    <span className="ts-sm inline-flex items-center gap-2 whitespace-nowrap text-grey-800">
      <Square color={r.color} />
      {r.label}
    </span>
  );
}

export function Chip({
  icon,
  children,
}: {
  icon?: ReactNode;
  children: ReactNode;
}) {
  return (
    <span className="ts-sm inline-flex h-[29px] shrink-0 items-center gap-2 rounded-[12px] border-[0.66px] border-grey-100 px-2 text-grey-700 [&_svg]:size-[18px] [&_svg]:text-grey-400">
      {icon}
      {children}
    </span>
  );
}

// ---------- Tables: header row Grey/50 r10, rows split by Grey/50 hairlines
export function TableHead({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "ts-sm flex h-11 items-center rounded-[10px] bg-grey-50 px-2 text-grey-500",
        className,
      )}
    >
      {children}
    </div>
  );
}
export function GroupRow({
  label,
  className,
  children,
}: {
  label: string;
  className?: string;
  children?: ReactNode;
}) {
  return (
    <div
      className={cn(
        "ts-sm flex h-9 items-center rounded-[10px] px-2 text-grey-500",
        className,
      )}
    >
      {children}
      <span className="px-3">{label}</span>
    </div>
  );
}
export function Footer({ shown, total }: { shown: number; total: number }) {
  return (
    <div className="ts-sm text-grey-400">
      {total ? `1–${shown} of ${total}` : "Nothing here yet"}
    </div>
  );
}

// ---------- Right panel: 440 wide, white, Grey/100 left rule, 24/20 padding
const dockedPanel = "(min-width: 1536px)";

function subscribeToDockedPanel(onChange: () => void) {
  const media = window.matchMedia(dockedPanel);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}

export function ResponsivePanel({
  open,
  onClose,
  children,
  label,
}: {
  open: boolean;
  onClose: () => void;
  children: ReactNode;
  label: string;
}) {
  const docked = useSyncExternalStore(
    subscribeToDockedPanel,
    () => window.matchMedia(dockedPanel).matches,
    () => false,
  );
  const previousFocus = useRef<HTMLElement | null>(null);
  if (!open) return null;
  if (docked) {
    return (
      <aside
        aria-label={label}
        className="sticky top-0 flex h-svh w-[440px] shrink-0 flex-col overflow-y-auto border-l border-grey-100 bg-white"
      >
        {children}
      </aside>
    );
  }
  return (
    <Sheet
      open={open}
      onOpenChange={(value) => {
        if (!value) onClose();
      }}
    >
      <SheetContent
        showCloseButton={false}
        aria-describedby={undefined}
        onOpenAutoFocus={() => {
          previousFocus.current = document.activeElement as HTMLElement | null;
        }}
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          previousFocus.current?.focus();
        }}
        className="iris-redesign gap-0 overflow-y-auto border-grey-100 bg-white data-[side=right]:w-full data-[side=right]:sm:max-w-[440px]"
      >
        <SheetTitle className="sr-only">{label}</SheetTitle>
        {children}
      </SheetContent>
    </Sheet>
  );
}

export function PanelHead({
  logo,
  title,
  company,
  url,
  onClose,
  children,
}: {
  logo?: ReactNode;
  title: string;
  company: string;
  url?: string;
  onClose: () => void;
  children?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-3">
        {logo}
        <div className="min-w-0 flex-1">
          <JobTitle title={title} company={company} url={url} size="md" />
        </div>
        <IconBtn
          label="Close"
          onClick={onClose}
          className="size-7 self-start [&_svg]:size-5"
        >
          <Close />
        </IconBtn>
      </div>
      {children && (
        <div className="flex flex-wrap items-center gap-2">{children}</div>
      )}
    </div>
  );
}
export const Rule = () => <div className="h-px shrink-0 bg-grey-50" />;
export function PanelSection({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="flex flex-col gap-2">
      <h3 className="ts-sm-bold text-grey-900">{title}</h3>
      {children}
    </section>
  );
}
/** "Confidence 89%": a 120px label column with an 18px icon. */
export function Detail({
  icon,
  label,
  children,
}: {
  icon: ReactNode;
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-6 items-center gap-4">
      <span className="ts-sm flex w-[120px] shrink-0 items-center gap-2 text-grey-500 [&_svg]:size-[18px] [&_svg]:text-grey-400">
        {icon}
        {label}
      </span>
      <div className="ts-sm min-w-0 flex-1">{children}</div>
    </div>
  );
}

/** Underline tabs inside panels: "Answers 4 · Cover letter · Activity". */
export function PanelTabs<T extends string>({
  value,
  onChange,
  tabs,
}: {
  value: T;
  onChange: (v: T) => void;
  tabs: { value: T; label: string; count?: number }[];
}) {
  return (
    <RadixTabs.Root value={value} onValueChange={(next) => onChange(next as T)}>
      <RadixTabs.List className="flex gap-3 border-b border-grey-50">
        {tabs.map((t) => (
          <RadixTabs.Trigger
            key={t.value}
            value={t.value}
            className={cn(
              "-mb-px flex items-center gap-1.5 border-b pb-2",
              value === t.value
                ? "ts-sm-bold border-grey-900 text-grey-900"
                : "ts-sm border-transparent text-grey-500 hover:text-grey-900",
            )}
          >
            {t.label}
            {t.count !== undefined && (
              <span className="ts-sm text-grey-400">{t.count}</span>
            )}
          </RadixTabs.Trigger>
        ))}
      </RadixTabs.List>
    </RadixTabs.Root>
  );
}

/** Empty states: one of the Figma mail illustrations (art.tsx), a title, one line of why, and the next step.
 *  Sits on the grey-25 surface the panels use for body cards, so it reads as part of the page, not a hole in it. */
export function EmptyState({
  art,
  title,
  body,
  action,
  className,
}: {
  art: ArtName;
  title: string;
  body?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center rounded-[16px] bg-grey-25 px-6 py-16 text-center",
        className,
      )}
    >
      <MailArt name={art} className="size-[60px]" />
      <div className="ts-md-bold mt-4 text-grey-900">{title}</div>
      {body && (
        <p className="ts-sm mt-1 max-w-[380px] text-pretty text-grey-500">
          {body}
        </p>
      )}
      {action && (
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
          {action}
        </div>
      )}
    </div>
  );
}
export const Shimmer = ({ className }: { className?: string }) => (
  <div className={cn("skeleton rounded-[10px]", className)} />
);

// ---------- Menus (v2 look: white, Grey/100 border, r16, 4px inset, 32px rows)
export function Menu({
  trigger,
  children,
  disabled,
  align = "start",
  side = "bottom",
  className,
}: {
  trigger: ReactNode;
  children: ReactNode;
  disabled?: boolean;
  align?: "start" | "center" | "end";
  side?: "top" | "right" | "bottom" | "left";
  className?: string;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild disabled={disabled}>{trigger}</DropdownMenuTrigger>
      <DropdownMenuContent
        side={side}
        align={align}
        sideOffset={8}
        className={cn(
          "iris-redesign w-[220px] rounded-[16px] border border-grey-100 bg-white p-1 shadow-[0_12px_32px_-8px_rgba(0,0,0,0.14)] ring-0",
          className,
        )}
      >
        <DropdownMenuGroup>{children}</DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function MenuItem({
  children,
  onClick,
  active,
  icon,
  tone,
  danger,
  disabled,
}: {
  children: ReactNode;
  onClick: () => void;
  active?: boolean;
  icon?: ReactNode;
  tone?: Tone;
  danger?: boolean;
  disabled?: boolean;
}) {
  return (
    <DropdownMenuItem
      onSelect={onClick}
      disabled={disabled}
      className={cn(
        "ts-sm flex h-8 w-full cursor-pointer items-center gap-2 rounded-[10px] px-2 text-left focus:bg-grey-25",
        danger
          ? "text-red-600 focus:text-red-600"
          : "text-grey-900 focus:text-grey-900",
      )}
    >
      {icon && (
        <span
          className={cn(
            "grid size-4 shrink-0 place-items-center [&_svg]:size-4",
            tone ? TONE_TEXT[tone] : "text-grey-400",
          )}
        >
          {icon}
        </span>
      )}
      <span className="min-w-0 flex-1 truncate">{children}</span>
      {active && <CheckFillIcon />}
    </DropdownMenuItem>
  );
}
const CheckFillIcon = () => (
  <svg
    viewBox="0 0 24 24"
    className="size-4 shrink-0 text-grey-900"
    fill="none"
    stroke="currentColor"
    strokeWidth={2}
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden
  >
    <path d="m5 12.5 4.5 4.5L19 7.5" />
  </svg>
);
export const MenuLabel = ({ children }: { children: ReactNode }) => (
  <div className="ts-xs px-2 pb-1 pt-2 text-grey-400">{children}</div>
);
export const MenuRule = () => <div className="-mx-1 my-1 h-px bg-grey-50" />;
