import { CircleFlag } from "react-circle-flags";
import { Add, Close } from "@/components/redesign/icons";
import { Btn, IconBtn } from "@/components/redesign/ui";
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { SalaryRange } from "@/services/autopilot";

const CURRENCIES = [
  { code: "USD", flag: "us", country: "United States" },
  { code: "GBP", flag: "gb", country: "United Kingdom" },
  { code: "EUR", flag: "eu", country: "Euro area" },
  { code: "NGN", flag: "ng", country: "Nigeria" },
  { code: "CAD", flag: "ca", country: "Canada" },
  { code: "AUD", flag: "au", country: "Australia" },
  { code: "GHS", flag: "gh", country: "Ghana" },
  { code: "KES", flag: "ke", country: "Kenya" },
  { code: "ZAR", flag: "za", country: "South Africa" },
  { code: "INR", flag: "in", country: "India" },
  { code: "AED", flag: "ae", country: "United Arab Emirates" },
];

const EMPTY_RANGE = { currency: "USD", min: null, max: null };
const AMOUNT = "min-w-0 flex-1 bg-transparent px-2 tabular-nums outline-none placeholder:text-grey-400 sm:px-3";

function readAmount(input: string, previous: number | null): number | null {
  const digits = input.replace(/\D/g, "");
  if (!digits) return null;
  const amount = Number(digits);
  return Number.isSafeInteger(amount) ? amount : previous;
}

function SalaryRangeField({ id, range, currencies, onChange }: {
  id?: string;
  range: SalaryRange;
  currencies: typeof CURRENCIES;
  onChange: (range: SalaryRange) => void;
}) {
  const { currency, min, max } = range;
  const selected = currencies.find(({ code }) => code === currency);

  return (
    <div
      className="ts-sm flex h-[38px] min-w-0 flex-1 rounded-[10px] border border-grey-100 bg-white text-grey-900 focus-within:border-purple-300 focus-within:ring-[3px] focus-within:ring-purple-50"
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget) && min !== null && max !== null && min > max) {
          onChange({ currency, min: max, max: min });
        }
      }}
    >
      <Select value={currency} onValueChange={(code) => onChange({ ...range, currency: code })}>
        <SelectTrigger
          aria-label={`Currency for ${currency} salary range`}
          size="form"
          className="h-full shrink-0 rounded-none rounded-l-[9px] border-0 border-r border-grey-100 px-2 hover:border-grey-100 hover:bg-grey-25 focus-visible:ring-0 sm:px-3"
        >
          <SelectValue>
            {selected && <CircleFlag countryCode={selected.flag} className="size-4 shrink-0" aria-hidden />}
            {currency}
          </SelectValue>
        </SelectTrigger>
        <SelectContent position="popper" align="start" className="iris-redesign min-w-[180px] rounded-[12px] bg-white">
          <SelectGroup>
            {currencies.map(({ code, country, flag }) => (
              <SelectItem key={code} value={code} textValue={`${code} ${country}`} className="ts-sm">
                <CircleFlag countryCode={flag} className="size-4 shrink-0" aria-hidden />
                <span>{code} · {country}</span>
              </SelectItem>
            ))}
          </SelectGroup>
        </SelectContent>
      </Select>
      <input
        id={id}
        inputMode="numeric"
        aria-label={`${currency} minimum yearly salary`}
        placeholder="From"
        className={AMOUNT}
        value={min?.toLocaleString() ?? ""}
        onChange={(event) => onChange({ ...range, min: readAmount(event.target.value, min) })}
      />
      <span aria-hidden className="self-center text-grey-400">to</span>
      <input
        inputMode="numeric"
        aria-label={`${currency} maximum yearly salary`}
        placeholder="Any"
        className={AMOUNT}
        value={max?.toLocaleString() ?? ""}
        onChange={(event) => onChange({ ...range, max: readAmount(event.target.value, max) })}
      />
    </div>
  );
}

export function SalaryRanges({ id, ranges, onChange }: {
  id: string;
  ranges: SalaryRange[];
  onChange: (ranges: SalaryRange[]) => void;
}) {
  const rows = ranges.length ? ranges : [EMPTY_RANGE];
  const available = CURRENCIES.filter(({ code }) => rows.every(({ currency }) => currency !== code));
  const next = available[0];

  return (
    <div className="flex w-full max-w-[360px] flex-col gap-2">
      {rows.map((range, index) => (
        <div key={index} className="flex items-center gap-1.5">
          <SalaryRangeField
            id={index === 0 ? id : undefined}
            range={range}
            currencies={CURRENCIES.filter(({ code }) => code === range.currency || available.some((option) => option.code === code))}
            onChange={(updated) => onChange(rows.map((row, i) => i === index ? updated : row))}
          />
          {ranges.length > 0 && (
            <IconBtn label={`Remove ${range.currency} salary range`}
              onClick={() => onChange(ranges.filter((_, i) => i !== index))}>
              <Close />
            </IconBtn>
          )}
        </div>
      ))}
      <Btn variant="outline" className="self-start" disabled={!next}
        onClick={() => next && onChange([...rows, { ...EMPTY_RANGE, currency: next.code }])}>
        <Add />Add currency
      </Btn>
    </div>
  );
}
