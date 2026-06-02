"use client";

import { useActionState } from "react";
import { loginAction } from "@/app/actions/auth";
import { Dumbbell, Mail, Lock, Eye, EyeOff, Loader2 } from "lucide-react";
import { useState } from "react";

export default function LoginPage() {
  const [state, formAction, isPending] = useActionState(loginAction, null);
  const [showPassword, setShowPassword] = useState(false);

  return (
    <main className="relative min-h-screen flex items-center justify-center bg-[#09090b] overflow-hidden text-zinc-100 font-sans selection:bg-cyan-500 selection:text-black">
      {/* Dynamic Glowing Background Effects */}
      <div className="absolute top-[-20%] left-[-20%] w-[60%] h-[60%] rounded-full bg-cyan-900/20 blur-[120px] pointer-events-none animate-pulse duration-6000" />
      <div className="absolute bottom-[-20%] right-[-20%] w-[60%] h-[60%] rounded-full bg-violet-900/20 blur-[120px] pointer-events-none animate-pulse duration-[8000ms]" />

      <div className="relative w-full max-w-md p-2 sm:p-4">
        {/* Logo and Header */}
        <div className="flex flex-col items-center mb-8 text-center">
          <div className="p-4 rounded-2xl bg-gradient-to-tr from-cyan-500 to-violet-600 shadow-[0_0_20px_rgba(6,182,212,0.15)] mb-4 animate-bounce duration-[3000ms]">
            <Dumbbell className="w-8 h-8 text-white stroke-[2.5]" />
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight bg-gradient-to-r from-white via-zinc-200 to-zinc-400 bg-clip-text text-transparent">
            AESTHETICS GYM
          </h1>
          <p className="text-sm text-zinc-400 mt-2 font-medium">
            3-Month Transformation Tracker
          </p>
        </div>

        {/* Glassmorphic Form Card */}
        <div className="w-full bg-zinc-900/60 backdrop-blur-xl border border-zinc-800/80 rounded-3xl p-6 sm:p-8 shadow-[0_20px_50px_rgba(0,0,0,0.4)]">
          <div className="mb-6">
            <h2 className="text-xl font-bold text-white">Welcome Back</h2>
            <p className="text-xs text-zinc-400 mt-1">
              Enter your credentials to access your daily workout routine.
            </p>
          </div>

          <form action={formAction} className="space-y-5">
            {state?.error && (
              <div className="p-3.5 rounded-xl bg-red-950/40 border border-red-800/60 text-red-200 text-xs font-semibold animate-shake">
                {state.error}
              </div>
            )}

            {/* Email Field */}
            <div className="space-y-1.5">
              <label htmlFor="email-input" className="text-xs font-semibold tracking-wider text-zinc-400 uppercase">
                Email Address
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-zinc-500">
                  <Mail className="w-4.5 h-4.5" />
                </div>
                <input
                  id="email-input"
                  name="email"
                  type="email"
                  defaultValue="akash@gmail.com"
                  required
                  placeholder="name@example.com"
                  className="w-full pl-10 pr-4 py-3 bg-zinc-950/50 border border-zinc-800/80 focus:border-cyan-500 rounded-xl text-sm focus:outline-none transition-all duration-200 focus:ring-1 focus:ring-cyan-500 placeholder-zinc-600"
                />
              </div>
            </div>

            {/* Password Field */}
            <div className="space-y-1.5">
              <div className="flex justify-between items-center">
                <label htmlFor="password-input" className="text-xs font-semibold tracking-wider text-zinc-400 uppercase">
                  Password
                </label>
              </div>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-zinc-500">
                  <Lock className="w-4.5 h-4.5" />
                </div>
                <input
                  id="password-input"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  defaultValue="1234"
                  required
                  placeholder="••••••••"
                  className="w-full pl-10 pr-10 py-3 bg-zinc-950/50 border border-zinc-800/80 focus:border-cyan-500 rounded-xl text-sm focus:outline-none transition-all duration-200 focus:ring-1 focus:ring-cyan-500 placeholder-zinc-600"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-zinc-500 hover:text-zinc-300 transition-colors"
                >
                  {showPassword ? <EyeOff className="w-4.5 h-4.5" /> : <Eye className="w-4.5 h-4.5" />}
                </button>
              </div>
            </div>

            {/* Test Credentials Hint */}
            <div className="text-2xs bg-cyan-950/20 border border-cyan-800/30 p-3 rounded-xl text-cyan-300/80 font-medium">
              <span className="font-bold text-cyan-400">Demo Mode:</span> Use pre-filled <code className="text-white px-1 py-0.5 rounded bg-zinc-900">akash@gmail.com</code> and password <code className="text-white px-1 py-0.5 rounded bg-zinc-900">1234</code> to access the logs.
            </div>

            {/* Login Button */}
            <button
              id="login-button"
              type="submit"
              disabled={isPending}
              className="relative w-full py-3.5 bg-gradient-to-r from-cyan-500 to-violet-600 hover:from-cyan-400 hover:to-violet-500 disabled:opacity-50 disabled:cursor-not-allowed text-white text-sm font-bold tracking-wide rounded-xl transition-all duration-300 shadow-[0_4px_20px_rgba(6,182,212,0.2)] hover:shadow-[0_4px_25px_rgba(6,182,212,0.3)] flex items-center justify-center gap-2 mt-2"
            >
              {isPending ? (
                <>
                  <Loader2 className="w-4.5 h-4.5 animate-spin" />
                  Verifying Session...
                </>
              ) : (
                "Access Tracker"
              )}
            </button>
          </form>
        </div>

        {/* Footer info */}
        <p className="text-center text-zinc-600 text-xs mt-8">
          Made for Akash • Focused Workout Progression
        </p>
      </div>
    </main>
  );
}
