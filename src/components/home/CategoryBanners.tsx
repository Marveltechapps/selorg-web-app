import Image from "next/image";
import Link from "next/link";
import { CATEGORIES } from "@/lib/data/catalog";

export function CategoryBanners() {
  return (
    <div className="grid grid-cols-3 gap-3 sm:grid-cols-[repeat(auto-fill,minmax(148px,1fr))] sm:gap-3.5">
      {CATEGORIES.map((c) => (
        <Link
          key={c.id}
          href={`/category/${c.id}`}
          className="flex flex-col items-center gap-2 rounded-2xl p-3 text-center transition-transform hover:-translate-y-0.5"
          style={{ background: c.bg }}
        >
          <div className="relative h-14 w-14 overflow-hidden rounded-full border-2 border-white shadow">
            <Image src={c.photo} alt={c.name} fill sizes="56px" className="object-cover" />
          </div>
          <span className="text-xs font-bold leading-tight">{c.name}</span>
        </Link>
      ))}
    </div>
  );
}
