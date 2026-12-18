import Link from "next/link";
import { linkLegalText, type LegalBlock, type PublishedLegalDocument } from "@/lib/publishedLegal";

function LinkedText({ text }: { text: string }) {
  const parts = linkLegalText(text);
  return (
    <>
      {parts.map((part, index) =>
        part.href ? (
          <Link key={`${part.href}-${index}`} href={part.href} className="font-bold text-accent-dark">
            {part.text}
          </Link>
        ) : (
          <span key={index}>{part.text}</span>
        ),
      )}
    </>
  );
}

export function LegalBlocks({ blocks }: { blocks: LegalBlock[] }) {
  return (
    <div className="flex flex-col gap-3 text-[14px] leading-[1.7] text-ink">
      {blocks.map((block, index) => {
        if (block.kind === "h2") {
          return (
            <h2 key={index} className="mt-4 text-[18px] font-extrabold tracking-tight first:mt-0">
              {block.text}
            </h2>
          );
        }
        if (block.kind === "h3") {
          return (
            <h3 key={index} className="mt-2 text-[15px] font-extrabold">
              {block.text}
            </h3>
          );
        }
        if (block.kind === "ul") {
          return (
            <ul key={index} className="list-disc space-y-1.5 pl-5">
              {block.items.map((item) => (
                <li key={item}>
                  <LinkedText text={item} />
                </li>
              ))}
            </ul>
          );
        }
        if (block.kind === "table") {
          return (
            <div key={index} className="overflow-x-auto rounded-xl border border-line">
              <table className="w-full min-w-[520px] border-collapse text-left text-[13px]">
                <thead className="bg-[#f4f7ef] text-[12px] uppercase tracking-wide text-muted">
                  <tr>
                    {block.headers.map((header) => (
                      <th key={header} className="px-3 py-2 font-extrabold">
                        {header}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {block.rows.map((row) => (
                    <tr key={row[0]} className="border-t border-line align-top">
                      <td className="px-3 py-2 font-bold">{row[0]}</td>
                      <td className="px-3 py-2">
                        <LinkedText text={row[1]} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          );
        }
        return (
          <p key={index}>
            <LinkedText text={block.text} />
          </p>
        );
      })}
    </div>
  );
}

export function LegalArticle({ doc }: { doc: PublishedLegalDocument }) {
  const crumb = doc.id === "privacy" ? "Privacy" : doc.id === "terms" ? "Terms" : "Workforce";
  return (
    <div className="wrap max-w-[760px] py-8">
      <div className="mb-2 text-[12px] font-bold text-muted">
        <Link href="/policies" className="text-accent-dark">
          All policies
        </Link>
        <span className="mx-1.5 text-[#d5d6ce]">/</span>
        <span>{crumb}</span>
      </div>
      <h1 className="text-2xl font-extrabold tracking-tight">{doc.title}</h1>
      <p className="mb-6 mt-1 text-[13px] text-muted">{doc.updated}</p>
      <LegalBlocks blocks={doc.blocks} />
    </div>
  );
}
