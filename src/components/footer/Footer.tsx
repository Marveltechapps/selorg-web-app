export function Footer() {
  return (
    <footer className="mt-16 border-t border-stone-200 bg-stone-50">
      <div className="mx-auto max-w-6xl px-4 py-10 text-sm text-stone-500">
        <p className="font-semibold text-stone-700">Selorg</p>
        <p className="mt-1">Fresh groceries, delivered.</p>
        <p className="mt-6 text-xs">© {new Date().getFullYear()} Selorg. All rights reserved.</p>
      </div>
    </footer>
  )
}
