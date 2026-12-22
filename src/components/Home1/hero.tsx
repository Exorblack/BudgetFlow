"use client";

import Link from "next/link";

export default function Hero() {
  const items = [
    {
      name: "Engineering Infra",
      amount: "$18,200",
      sharedWith: "@alex, @sara",
    },
    { name: "Marketing Ads", amount: "$14,300", sharedWith: "@mona" },
    { name: "Team Travel", amount: "$10,000", sharedWith: "All Employees" },
  ];
  const steps = [
    {
      number: "01 / CREATE",
      title: "Set your budget",
      description: "Create company or department limits in seconds.",
    },
    {
      number: "02 / SHARE",
      title: "Invite employees",
      description:
        "Assign view or spend permissions securely with role control.",
    },
    {
      number: "03 / TRACK",
      title: "Watch spending",
      description: "Live progress bars and instant alerts before overspending.",
    },
  ];
  return (
    <main>
      <div className="px-6 pt-16 text-center">
        <div className="mx-auto inline-flex items-center gap-2 rounded-full border border-emerald-500/25 bg-emerald-950/60 px-3.5 py-1 text-xs font-medium text-emerald-400">
          <span className="h-2 w-2 rounded-full bg-emerald-400" />
          <span>Team Budget Control, Simplified</span>
        </div>
      </div>

      <div className="px-10 pt-13 text-center">
        <div>
          <h1 className="text-5xl font-bold ">Track every budget.</h1>
          <h1 className="text-6xl pt-1.5 font-bold ">
            Share it with your team.
          </h1>
        </div>
        <p className="pt-6 text-gray-400 max-w-2xl items-center inline-flex">
          add your company budget and share it securely with your employees
          real-time limits,zero spreadsheets
        </p>
        <div className="mt-7 flex justify-center">
          <Link
            href="/login"
            className="inline-flex items-center justify-center rounded-lg bg-emerald-500 px-5 py-2.5 text-xl font-semibold text-black duration-700 hover:bg-emerald-500/90"
          >
            Log in to Dashboard
          </Link>
        </div>
      </div>

      <div>
        <div className="mx-auto mt-10 max-w-xl rounded-xl border border-zinc-800 bg-zinc-900/70 p-5 text-left shadow-2xl backdrop-blur-sm">
          {/* Top Row: Title + Totals */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
            <span className="font-semibold text-zinc-100">
              Q4 Operations Budget
            </span>

            <div className="flex items-center gap-2 font-mono text-xs sm:text-sm">
              <span className="font-semibold text-zinc-100">$42,500</span>
              <span className="text-zinc-500">/ $60,000</span>
              <span className="rounded bg-emerald-500/10 px-1.5 py-0.5 text-xs font-medium text-emerald-400">
                [72% Used]
              </span>
            </div>
          </div>

          {/* Progress Bar */}
          <div className="mt-3 h-3 w-full overflow-hidden rounded-full bg-zinc-800">
            <div className="h-full w-[71%] rounded-full bg-emerald-500 transition-all duration-700" />
          </div>

          {/* Budget Breakdown List */}
          <ul className="mt-5 space-y-2.5 border-t border-zinc-800/80 pt-4 text-xs sm:text-sm">
            {items.map((item) => (
              <li
                key={item.name}
                className="flex items-center justify-between gap-4"
              >
                <div className="flex items-center gap-2 text-zinc-200">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                  <span>{item.name}</span>
                </div>

                <div className="flex items-center gap-4">
                  <span className="font-mono font-medium text-zinc-100">
                    {item.amount}
                  </span>
                  <span className="hidden text-xs text-zinc-400 sm:inline">
                    Shared with:{" "}
                    <span className="text-zinc-300">{item.sharedWith}</span>
                  </span>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="mx-auto mt-14 max-w-4xl px-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {steps.map((step) => (
            <div
              key={step.number}
              className="group rounded-xl border border-zinc-800/80 bg-zinc-900/50 p-5 text-left transition-colors duration-200 hover:border-zinc-700 hover:bg-zinc-900/80"
            >
              <p className="font-mono text-xs font-medium tracking-wider text-zinc-400 transition-colors group-hover:text-emerald-400">
                {step.number}
              </p>
              <h2 className="mt-2.5 text-base font-semibold text-zinc-100">
                {step.title}
              </h2>
              <p className="mt-1.5 text-xs leading-relaxed text-zinc-400 sm:text-sm">
                {step.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}
