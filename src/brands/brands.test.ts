import { describe, expect, it } from "vitest";
import { readFileSync } from "fs";
import path from "path";
import { brand, brandCssVars } from "@/brands";
import selorg from "@/brands/selorg";
import sodakku from "@/brands/sodakku";
import { brandEnvProblems, resolveBrandKey } from "@/brands/select";

const css = readFileSync(path.resolve(__dirname, "../app/globals.css"), "utf8");

function cssVar(name: string): string | undefined {
  return css.match(new RegExp(`${name}:\\s*([^;]+);`))?.[1]?.trim().toLowerCase();
}

describe("selorg stays the default and matches globals.css", () => {
  it("is the active brand in tests", () => {
    expect(brand.key).toBe("selorg");
    expect(brandCssVars()).toBe("");
  });

  it("keeps every colour token equal to the stylesheet defaults", () => {
    const c = selorg.colors;
    expect(cssVar("--color-accent")).toBe(c.accent.toLowerCase());
    expect(cssVar("--color-accent-dark")).toBe(c.accentDark.toLowerCase());
    expect(cssVar("--color-accent-tint")).toBe(c.accentTint.toLowerCase());
    expect(cssVar("--color-accent-line")).toBe(c.accentLine.toLowerCase());
    expect(cssVar("--color-accent-ink")).toBe(c.accentInk.toLowerCase());
    expect(cssVar("--color-accent-hover")).toBe(c.accentHover.toLowerCase());
    expect(cssVar("--color-on-accent")).toBe(c.onAccent.toLowerCase());
    expect(cssVar("--brand-shadow-rgb")).toBe(c.shadowRgb);
    expect([cssVar("--brand-scrim-1"), cssVar("--brand-scrim-2"), cssVar("--brand-scrim-3")]).toEqual(c.scrimRgb);
  });

  it("keeps the original identity values", () => {
    expect(selorg.name).toBe("Selorg");
    expect(selorg.logo).toBe("/selorg-logo.png");
    expect(selorg.icons.manifest).toBe("/site.webmanifest");
    expect(selorg.colors.themeColor).toBe("#034703");
    expect(selorg.support.email).toBe("support@selorg.com");
    expect(selorg.policyFallbacks).not.toBeNull();
  });
});

describe("sodakku never inherits Selorg identity", () => {
  it("uses the supplied primary with readable pairings", () => {
    expect(sodakku.colors.accent).toBe("#F3E008");
    expect(sodakku.colors.onAccent).toBe("#1A1A1A");
    expect(sodakku.colors.accentDark).toBe("#0D4D96");
    expect(brandCssVars(sodakku)).toContain("--color-accent:#F3E008");
    expect(brandCssVars(sodakku)).toContain("--color-on-accent:#1A1A1A");
  });

  it("contains no Selorg text, hosts or colours", () => {
    expect(JSON.stringify(sodakku).toLowerCase()).not.toContain("selorg");
    const selorgColours = Object.values(selorg.colors)
      .flat()
      .map((v) => String(v).toLowerCase())
      .filter((v) => v !== "#ffffff");
    for (const value of Object.values(sodakku.colors).flat()) {
      expect(selorgColours).not.toContain(String(value).toLowerCase());
    }
  });

  it("serves its own icons and leaves unsupplied details empty", () => {
    for (const icon of Object.values(sodakku.icons)) expect(icon.startsWith("/brands/sodakku/")).toBe(true);
    expect(sodakku.logo).toBe("/brands/sodakku/logo.png");
    expect(sodakku.invoiceSeller).toBeNull();
    expect(sodakku.policyFallbacks).toBeNull();
    expect(sodakku.playStoreUrl).toBe("");
    expect(sodakku.support.whatsapp).toBe("");
  });

  it("has its own support contact", () => {
    expect(sodakku.support.phone).toBe("+919498050649");
    expect(sodakku.support.email).toBe("admin@sodakku.com");
  });
});

describe("build-time brand selection", () => {
  it("defaults to selorg and rejects unknown brands", () => {
    expect(resolveBrandKey(undefined)).toBe("selorg");
    expect(resolveBrandKey(" Sodakku ")).toBe("sodakku");
    expect(() => resolveBrandKey("acme")).toThrow(/Unknown BRAND/);
  });

  it("blocks a partner brand from any Selorg API host", () => {
    for (const host of ["https://api.selorg.com", "https://selorg.com/api", "https://dev.api.selorg.com"]) {
      expect(brandEnvProblems("sodakku", { NEXT_PUBLIC_API_BASE_URL: host })).toHaveLength(1);
    }
    expect(brandEnvProblems("sodakku", { NEXT_PUBLIC_API_BASE_URL: "https://notselorg.com.example.test" })).toEqual([]);
    expect(brandEnvProblems("sodakku", { NEXT_PUBLIC_API_BASE_URL: "https://api.example.test" })).toEqual([]);
  });

  it("leaves Selorg's rules unchanged", () => {
    expect(brandEnvProblems("selorg", { NEXT_PUBLIC_API_BASE_URL: "https://api.selorg.com" })).toEqual([]);
  });
});
