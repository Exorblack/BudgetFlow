export default function Footer() {
  return (
    <main>
      <footer className="mt-20 border-t border-zinc-800/70 px-6 py-6">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 text-xs text-zinc-500 sm:flex-row">
          <div className="flex items-center gap-2">
            <span className="text-emerald-400">◈</span>
            <span className="font-medium text-zinc-300">BudgetFlow</span>
            <span>— Company budgeting built for clarity.</span>
          </div>

          <span>© 2026</span>
        </div>
      </footer>
    </main>
  );
}
