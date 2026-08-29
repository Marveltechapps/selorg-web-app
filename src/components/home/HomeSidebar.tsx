import Image from "next/image";
import Link from "next/link";
import { LayoutGrid } from "lucide-react";
import { CATEGORIES } from "@/lib/data/catalog";

export function HomeSidebar() {
  return (
    <aside className="hidden overflow-hidden rounded-2xl border border-line bg-white lg:sticky lg:top-[135px] lg:flex lg:flex-col">
      <div className="flex items-center gap-2 bg-accent px-4 py-[13px] text-sm font-extrabold text-white">
        <LayoutGrid size={16} />
        All Categories
      </div>
      <div className="flex flex-col gap-0.5 p-1.5">
        {CATEGORIES.map((c) => (
          <Link
            key={c.id}
            href={`/category/${c.id}`}
            prefetch={false}
            className="flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-[13px] font-semibold text-ink hover:bg-accent-tint"
          >
            <span className="relative h-[30px] w-[30px] shrink-0 overflow-hidden rounded-full" style={{ background: c.bg }}>
              <Image src={c.photo} alt="" fill sizes="30px" className="object-cover" />
            </span>
            {c.name}
          </Link>
        ))}
      </div>
    </aside>
  );
}
