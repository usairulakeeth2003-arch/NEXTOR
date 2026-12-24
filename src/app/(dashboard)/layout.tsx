import Sidebar from "@/components/Sidebar";

export default function DashboardLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className="flex min-h-screen flex-col bg-slate-50 lg:flex-row">
      <Sidebar />
      <main className="flex min-w-0 flex-1 flex-col px-4 pt-6 pb-24 sm:px-6 sm:pb-10 lg:px-10 lg:py-9">
        <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col animate-nextor-fade">
          {children}
        </div>
      </main>
    </div>
  );
}


