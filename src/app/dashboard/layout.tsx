import { getCurrentUser } from "@/lib/auth";
import { redirect } from "next/navigation";
import { logoutAction } from "@/app/actions/auth";
import Link from "next/link";
import {
  Dumbbell,
  Calendar,
  LogOut,
  User,
  History
} from "lucide-react";

interface DashboardLayoutProps {
  children: React.ReactNode;
}

export default async function DashboardLayout({ children }: DashboardLayoutProps) {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  return (
    <div className="min-h-screen bg-[#09090b] text-zinc-100 font-sans flex flex-col md:flex-row relative overflow-hidden">
      {/* Background gradients */}
      <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] rounded-full bg-cyan-900/10 blur-[100px] pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] rounded-full bg-violet-900/10 blur-[100px] pointer-events-none" />

      {/* Desktop Left Sidebar (hidden on mobile) */}
      <aside className="hidden md:flex w-64 border-r border-zinc-800/80 bg-zinc-950/40 backdrop-blur-md flex-col z-20 shrink-0 h-screen sticky top-0">
        {/* Sidebar Header */}
        <div className="p-6 border-b border-zinc-800/60 flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-gradient-to-tr from-cyan-500 to-violet-600 shadow-[0_0_15px_rgba(6,182,212,0.2)]">
            <Dumbbell className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="font-extrabold tracking-tight text-white leading-none">AESTHETICS</h1>
            <span className="text-3xs font-semibold tracking-widest text-cyan-400 uppercase mt-1 block">GYM TRACKER</span>
          </div>
        </div>

        {/* User Info Quick View */}
        <div className="p-6 border-b border-zinc-800/40 flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-zinc-800/80 border border-zinc-700/60 flex items-center justify-center text-cyan-400">
            <User className="w-5 h-5" />
          </div>
          <div className="overflow-hidden">
            <p className="text-sm font-semibold text-white truncate">{user.name}</p>
            <p className="text-2xs text-zinc-400 truncate">{user.email}</p>
          </div>
        </div>

        {/* Nav Links */}
        <nav className="flex-1 p-4 space-y-1.5">
          <Link
            id="nav-today"
            href="/dashboard"
            className="flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium hover:bg-zinc-900/60 hover:text-white transition-all text-zinc-300 group"
          >
            <Calendar className="w-4.5 h-4.5 text-cyan-400 group-hover:scale-110 transition-transform" />
            Today's Routine
          </Link>
          <Link
            id="nav-history"
            href="/dashboard/history"
            className="flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium hover:bg-zinc-900/60 hover:text-white transition-all text-zinc-300 group"
          >
            <History className="w-4.5 h-4.5 text-violet-400 group-hover:scale-110 transition-transform" />
            Workout History
          </Link>
        </nav>

        {/* Sidebar Footer / Logout */}
        <div className="p-4 border-t border-zinc-800/40">
          <form action={logoutAction}>
            <button
              id="logout-button"
              type="submit"
              className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium text-red-400 hover:bg-red-950/20 hover:text-red-300 transition-all cursor-pointer group"
            >
              <LogOut className="w-4.5 h-4.5 text-red-500 group-hover:translate-x-0.5 transition-transform" />
              Sign Out
            </button>
          </form>
        </div>
      </aside>

      {/* Mobile Top Bar (hidden on desktop) */}
      <header className="flex md:hidden items-center justify-between px-5 py-4 border-b border-zinc-800/80 bg-zinc-950/60 backdrop-blur-lg sticky top-0 z-30">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-gradient-to-tr from-cyan-500 to-violet-600">
            <Dumbbell className="w-5 h-5 text-white" />
          </div>
          <span className="font-extrabold text-sm tracking-tight text-white">AESTHETICS GYM</span>
        </div>
        
        {/* Logout form directly in header */}
        <form action={logoutAction} className="flex items-center gap-2">
          <span className="text-[10px] text-zinc-400 font-semibold bg-zinc-900 px-2.5 py-1 rounded-md max-w-[100px] truncate">
            {user.name}
          </span>
          <button
            type="submit"
            className="p-2 rounded-lg bg-red-950/20 border border-red-900/30 text-red-400 hover:bg-red-950/40 transition-colors cursor-pointer"
            title="Sign Out"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </form>
      </header>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 z-10 relative overflow-y-auto max-h-screen pb-20 md:pb-0">
        <main className="flex-1 p-4 sm:p-6 md:p-8">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation Bar (hidden on desktop) */}
      <nav className="flex md:hidden fixed bottom-0 left-0 right-0 h-16 bg-zinc-950/80 backdrop-blur-xl border-t border-zinc-800/80 items-center justify-around z-30 px-6 pb-safe">
        <Link
          href="/dashboard"
          className="flex flex-col items-center gap-1 text-zinc-400 hover:text-cyan-400 transition-colors"
        >
          <Calendar className="w-5 h-5 text-cyan-400" />
          <span className="text-[10px] font-bold tracking-wide">Today</span>
        </Link>
        <Link
          href="/dashboard/history"
          className="flex flex-col items-center gap-1 text-zinc-400 hover:text-violet-400 transition-colors"
        >
          <History className="w-5 h-5 text-violet-400" />
          <span className="text-[10px] font-bold tracking-wide">History</span>
        </Link>
      </nav>
    </div>
  );
}
