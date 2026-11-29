import AppShell from "@/components/AppShell";

// Rendered per request so the page arrives fully drawn for any ?v= view (the shell reads it with useSearchParams).
export const dynamic = "force-dynamic";

export default function Home() {
  return <AppShell />;
}
