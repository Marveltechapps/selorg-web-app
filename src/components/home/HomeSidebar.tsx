import Image from "next/image";
import Link from "next/link";
import { CATEGORIES } from "@/lib/data/catalog";

export function HomeSidebar() {
  return (
    <aside className="hidden lg:sticky lg:top-24 lg:flex lg:flex-col lg:gap-1">
      <h3 className="mb-2 px-2 text-xs font-extrabold uppercase tracking-wide text-muted">
        All Categories
      </h3>
      {CATEGORIES.map((c) => (
        <Link
          key={c.id}
          href={`/category/${c.id}`}
          className="flex items-center gap-2.5 rounded-xl px-2 py-2 text-[13px] font-bold hover:bg-accent-tint"
        >
          <span className="relative h-7 w-7 shrink-0 overflow-hidden rounded-full">
            <Image src={c.photo} alt="" fill sizes="28px" className="object-cover" />
          </span>
          {c.name}
        </Link>
      ))}
    </aside>
  );
}
