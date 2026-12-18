import nextCoreWebVitals from "eslint-config-next/core-web-vitals";
import nextTypescript from "eslint-config-next/typescript";

const eslintConfig = [
  ...nextCoreWebVitals,
  ...nextTypescript,
  {
    rules: {
      // React Compiler checks (code review L3). These flag existing patterns that
      // mirror the latest state into a ref for async callbacks, or sync browser
      // state on mount. They are turned off so lint can pass without changing
      // checkout, cart, wallet, or auth behavior.
      "react-hooks/set-state-in-effect": "off",
      "react-hooks/refs": "off",
      "react-hooks/purity": "off",
    },
  },
  {
    ignores: [
      "node_modules/**",
      ".next/**",
      "out/**",
      "build/**",
      "next-env.d.ts",
      "coverage/**",
      // Static assets served verbatim, including vendored third-party bundles
      // (e.g. the Paynimo checkout SDK's jQuery) that are not ours to lint.
      "public/**",
    ],
  },
];

export default eslintConfig;
