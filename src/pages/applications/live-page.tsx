import { Link, useLocation, useParams } from "react-router";
import CancelApplicationDialog from "@/components/custom/CancelApplicationDialog";
import { hostOf } from "@/components/redesign/format";
import { ArrowLeft, Lock } from "@/components/redesign/icons";
import { Btn, JobTitle, Logo, Shimmer, StatusPill } from "@/components/redesign/ui";
import type { JobApplicationDetails } from "@/services/job";
import { LiveBrowser } from "./live-browser";
import { useApplicationDetails } from "./use-application-details";

function LiveViewHeader({ application }: { application?: JobApplicationDetails }) {
  const { search } = useLocation();
  const companyName = application?.company?.name ?? application?.companyName;

  return (
    <header className="flex min-h-9 shrink-0 items-center gap-3">
      <Link
        to={{ pathname: "/applications", search }}
        aria-label="Back to Applications"
        title="Back to Applications"
        className="grid size-8 shrink-0 place-items-center rounded-[8px] text-grey-500 transition-colors hover:bg-grey-50 hover:text-grey-900 supports-[corner-shape:squircle]:rounded-[12.8px] supports-[corner-shape:squircle]:[corner-shape:superellipse(1.78)]"
      >
        <ArrowLeft className="size-5" />
      </Link>
      {application && companyName ? (
        <>
          <Logo name={companyName} url={application.url} domain={application.company?.domain} />
          <JobTitle title={application.jobTitle} company={companyName} size="md" />
        </>
      ) : <h1 className="ts-md-bold">Live view</h1>}
    </header>
  );
}

function LiveViewSession({ applicationId, application }: {
  applicationId: string;
  application: JobApplicationDetails;
}) {
  const active = application.status === "processing";
  const companyName = application.company?.name ?? application.companyName;

  return (
    <section
      aria-label="Live browser"
      className="flex min-h-[320px] min-w-0 flex-1 flex-col overflow-hidden rounded-[16px] border border-grey-100 sm:min-h-[420px] supports-[corner-shape:squircle]:rounded-[25.6px] supports-[corner-shape:squircle]:[corner-shape:superellipse(1.78)]"
    >
      <div className="flex h-11 shrink-0 items-center gap-2 border-b border-grey-100 bg-grey-25 px-3">
        <Lock className="size-4 shrink-0 text-grey-400" />
        <span className="ts-sm min-w-0 flex-1 truncate text-grey-600">{hostOf(application.url) || "Application browser"}</span>
        {active && <CancelApplicationDialog applicationId={applicationId} />}
      </div>
      {active ? (
        <LiveBrowser applicationId={applicationId} title={`${companyName} application form`} />
      ) : (
        <div className="ts-sm flex flex-1 flex-col items-center justify-center gap-2 p-4 text-grey-500" role="status">
          <StatusPill status={application.status} />
          <p>Live view has ended.</p>
        </div>
      )}
    </section>
  );
}

export default function ApplicationLivePage() {
  const { id = "" } = useParams();
  const details = useApplicationDetails(id);

  return (
    <div className="flex h-[calc(100svh-3rem)] flex-col gap-6 px-5 py-6 sm:px-10 sm:py-8 lg:h-svh">
      <LiveViewHeader application={details.data} />
      {details.data ? (
        <LiveViewSession key={id} applicationId={id} application={details.data} />
      ) : details.isPending ? (
        <Shimmer className="min-h-0 flex-1" />
      ) : (
        <div className="flex items-center gap-3">
          <p className="ts-sm text-grey-500" role="alert">Couldn’t load the application.</p>
          <Btn variant="outline" disabled={details.isFetching} onClick={() => void details.refetch()}>Try again</Btn>
        </div>
      )}
    </div>
  );
}
