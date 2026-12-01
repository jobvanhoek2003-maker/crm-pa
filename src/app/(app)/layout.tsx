import { Sidebar } from "@/components/nav/Sidebar";
import { SearchPalette } from "@/components/search/SearchPalette";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col md:flex-row">
      <Sidebar />
      <main className="min-w-0 flex-1 px-4 py-6 md:px-8 md:py-8">
        <div className="mx-auto w-full max-w-7xl">
          <div className="mb-6 flex justify-end">
            <SearchPalette />
          </div>
          {children}
        </div>
      </main>
    </div>
  );
}
