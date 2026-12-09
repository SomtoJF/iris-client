import { LinkButton, Mark } from "@/ui";

export default function NotFound() {
  return (
    <div className="grid min-h-svh place-items-center px-5 text-center">
      <div>
        <Mark className="mx-auto size-12" />
        <h1 className="t-page mt-8">This page isn&apos;t here</h1>
        <p className="mt-2 text-[15px] text-ink/55">The link may be old, or the page has moved.</p>
        <LinkButton to="/" className="mt-8">Back to Iris</LinkButton>
      </div>
    </div>
  );
}
