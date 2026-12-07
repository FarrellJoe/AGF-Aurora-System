import type { ReactNode } from "react";
import { StafShell } from "@/components/layout/staf-shell";
import { QueryProvider } from "@/components/providers/query-provider";

export default function StafLayout({ children }: { children: ReactNode }) {
  return (
    <QueryProvider>
      <StafShell>{children}</StafShell>
    </QueryProvider>
  );
}
