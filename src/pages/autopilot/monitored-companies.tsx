import { useEffect, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Add, Search } from "@/components/redesign/icons";
import { Logo } from "@/components/redesign/ui";
import { SuggestionTagField } from "./suggestion-tags";
import {
  companyLookupStatus,
  companySuggestions,
  MAX_MONITORED_COMPANIES,
  startCompanyLookup,
  type MonitoredCompany,
} from "@/services/autopilot";

function CompanyIdentity({ company }: { company: MonitoredCompany }) {
  return (
    <>
      <Logo name={company.name} domain={company.domain} size={24} />
      <span className="min-w-0 text-left">
        <span className="ts-sm block break-words font-medium text-grey-900">
          {company.name}
        </span>
        <span className="ts-xs block break-all text-grey-500">
          {company.domain}
        </span>
      </span>
    </>
  );
}

export function MonitoredCompanies({
  id,
  companies,
  onChange,
}: {
  id: string;
  companies: MonitoredCompany[];
  onChange: (companies: MonitoredCompany[]) => void;
}) {
  const [entry, setEntry] = useState("");
  const [debounced, setDebounced] = useState("");
  const query = entry.trim();
  const full = companies.length >= MAX_MONITORED_COMPANIES;
  useEffect(() => {
    const timeout = window.setTimeout(() => setDebounced(query), 250);
    return () => window.clearTimeout(timeout);
  }, [query]);

  const suggestions = useQuery({
    queryKey: ["autopilot", "company-suggestions", debounced],
    queryFn: ({ signal }) => companySuggestions(debounced, signal),
    enabled: !full && debounced === query && query.length >= 2,
    staleTime: 60_000,
    retry: false,
  });
  const currentSuggestions = debounced === query ? suggestions.data : undefined;
  const domain = currentSuggestions?.website ?? "";
  const searchTerm = domain || query;
  const lookup = useMutation({
    mutationFn: ({ term }: { input: string; term: string }) =>
      startCompanyLookup(term),
  });
  const lookupID =
    lookup.variables?.input === query ? lookup.data?.id : undefined;
  const result = useQuery({
    queryKey: ["autopilot", "company-lookup", lookupID],
    queryFn: ({ signal }) => companyLookupStatus(lookupID!, signal),
    enabled: !!lookupID,
    refetchInterval: ({ state }) =>
      !state.error && (!state.data || state.data.status === "pending")
        ? 1500
        : false,
    retry: false,
  });
  const looking =
    lookup.isPending ||
    (!!lookupID &&
      !result.error &&
      (!result.data || result.data.status === "pending"));
  const lookupError =
    lookup.error || result.error || result.data?.status === "failed";
  const choices = [
    ...(currentSuggestions?.companies ?? []),
    ...(result.data?.companies ?? []),
  ].filter(
    (company, i, list) =>
      list.findIndex((option) => option.domain === company.domain) === i,
  );
  const exact = choices.find((company) => company.domain === domain);
  const savedWebsite = companies.some((company) => company.domain === domain);
  const typedWebsite =
    domain && !exact && !savedWebsite ? { name: domain, domain } : undefined;
  const options = [...choices, ...(typedWebsite ? [typedWebsite] : [])].map(
    (company) => ({
      key: company.domain,
      selected: companies.some((saved) => saved.domain === company.domain),
      content:
        company === typedWebsite ? (
          <>
            <Add aria-hidden className="size-4 shrink-0 text-grey-400" />
            <span className="min-w-0 wrap-anywhere">{`Use “${company.domain}” as typed`}</span>
          </>
        ) : (
          <CompanyIdentity company={company} />
        ),
    }),
  );
  if (searchTerm.length >= 2) {
    options.push({
      key: "find-on-web",
      selected: false,
      content: (
        <>
          <Search aria-hidden className="size-4 shrink-0 text-grey-400" />
          <span className="min-w-0 wrap-anywhere" aria-live="polite">
            {looking
              ? "Looking for official company websites…"
              : "Find on the web"}
          </span>
        </>
      ),
    });
  }

  function clearEntry() {
    setEntry("");
    lookup.reset();
  }

  function remove(domain: string) {
    onChange(companies.filter((company) => company.domain !== domain));
  }

  function add(company: MonitoredCompany) {
    if (!full && !companies.some((saved) => saved.domain === company.domain)) {
      onChange([...companies, company]);
    }
    clearEntry();
  }

  return (
    <SuggestionTagField
      id={id}
      label="Monitored companies"
      text={entry}
      placeholder={
        full
          ? `${MAX_MONITORED_COMPANIES} companies selected`
          : "Type a company website or name"
      }
      disabled={full}
      heading="Suggestions"
      tags={companies.map(({ name, domain }) => ({
        key: domain,
        label: name,
        title: `${name} (${domain})`,
        icon: <Logo name={name} domain={domain} size={20} />,
      }))}
      options={options}
      onInput={(value) => {
        setEntry(value.slice(0, 300));
        lookup.reset();
      }}
      onRemove={remove}
      onEnter={
        domain ? () => add(exact ?? { name: domain, domain }) : undefined
      }
      onPick={(key) => {
        if (key === "find-on-web") {
          if (!looking) lookup.mutate({ input: query, term: searchTerm });
          return;
        }
        const company =
          choices.find((choice) => choice.domain === key) ??
          (typedWebsite?.domain === key ? typedWebsite : undefined);
        if (!company) return;
        if (companies.some((saved) => saved.domain === key)) {
          remove(key);
          clearEntry();
        } else add(company);
      }}
      footer={
        (lookupError ||
          (result.data?.status === "complete" &&
            !result.data.companies?.length)) && (
          <p className="ts-xs px-2.5 py-1 text-grey-500" role="status">
            {lookupError
              ? "Company lookup is unavailable."
              : "No verified website found."}
          </p>
        )
      }
    />
  );
}
