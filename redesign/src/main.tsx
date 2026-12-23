import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MotionConfig } from "motion/react";
import { Toaster } from "sonner";
import App from "./App";
import "@fontsource-variable/inter";
import "./index.css";

const queryClient = new QueryClient({
  defaultOptions: { queries: { refetchOnWindowFocus: false, retry: 1 } },
});

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <BrowserRouter>
      <QueryClientProvider client={queryClient}>
        <MotionConfig reducedMotion="user">
          <App />
          <Toaster position="bottom-center" toastOptions={{
            className: "![border-radius:calc(12px*var(--smooth,1))] !border-0 !bg-[#232325] !text-white !text-[13.5px] !px-3.5 !py-2.5 !shadow-[var(--shadow-float)] !w-auto !min-w-0",
          }} />
        </MotionConfig>
      </QueryClientProvider>
    </BrowserRouter>
  </StrictMode>,
);
