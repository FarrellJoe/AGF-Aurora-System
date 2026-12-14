import js from "@eslint/js";
import tseslint from "typescript-eslint";

const MODULES = [
  "auth-access",
  "sku-mapping",
  "channel-ingest",
  "order-management",
  "shipping-fulfillment",
  "channel-simulator",
  "inventory",
  "production",
  "finance",
  "storefront",
];

function crossModuleRepoRestrictions(currentModule) {
  const otherModules = MODULES.filter((m) => m !== currentModule);
  const patterns = otherModules.flatMap((m) => [
    `@/modules/${m}/repositories`,
    `@/modules/${m}/repositories/*`,
    `@/modules/${m}/repositories/**`,
    `**/${m}/repositories`,
    `**/${m}/repositories/*`,
    `**/${m}/repositories/**`,
  ]);

  return {
    files: [`src/modules/${currentModule}/**/*.{ts,tsx}`],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: patterns,
              message: `Pelanggaran batas modul: modul '${currentModule}' tidak boleh mengimpor repositories/ milik modul lain. Gunakan service atau port.`,
            },
          ],
        },
      ],
    },
  };
}

export default tseslint.config(
  {
    ignores: [
      ".next/**",
      "node_modules/**",
      "drizzle/**",
      "playwright-report/**",
      "test-results/**",
      "next-env.d.ts",
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    rules: {
      "@typescript-eslint/no-unused-vars": [
        "error",
        { argsIgnorePattern: "^_", varsIgnorePattern: "^_" },
      ],
      "@typescript-eslint/no-explicit-any": "error",
    },
  },
  // Aturan 3: Modul tidak boleh mengimpor repositories/ milik modul lain
  ...MODULES.map(crossModuleRepoRestrictions),
  // Aturan 1 & 4: Folder domain/ harus murni (superset lebih ketat: tanpa ORM, Next.js, React, adapter, atau repository mana pun)
  {
    files: ["src/modules/*/domain/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          paths: [
            {
              name: "drizzle-orm",
              message:
                "Pelanggaran arsitektur hexagonal: domain/ tidak boleh mengimpor drizzle-orm.",
            },
            {
              name: "pg",
              message:
                "Pelanggaran arsitektur hexagonal: domain/ tidak boleh mengimpor pg.",
            },
            {
              name: "next",
              message:
                "Pelanggaran arsitektur hexagonal: domain/ tidak boleh mengimpor Next.js.",
            },
            {
              name: "react",
              message:
                "Pelanggaran arsitektur hexagonal: domain/ tidak boleh mengimpor React.",
            },
            {
              name: "react-dom",
              message:
                "Pelanggaran arsitektur hexagonal: domain/ tidak boleh mengimpor React DOM.",
            },
          ],
          patterns: [
            {
              group: [
                "drizzle-orm/*",
                "next/*",
                "react/*",
                "**/repositories/**",
                "**/repositories",
                "@/modules/*/repositories",
                "@/modules/*/repositories/**",
                "**/adapters/**",
                "**/adapters",
                "@/modules/*/adapters",
                "@/modules/*/adapters/**",
                "@/shared/db/**",
                "@/shared/db",
              ],
              message:
                "Pelanggaran arsitektur hexagonal: domain/ tidak boleh mengimpor ORM, Next.js, React, adapters/, repositories/, atau shared/db.",
            },
          ],
        },
      ],
    },
  },
  // Aturan 2: Route handler & halaman (app/) hanya boleh memanggil services/, bukan repositories/ atau DB langsung
  {
    files: ["src/app/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          paths: [
            {
              name: "drizzle-orm",
              message:
                "Pelanggaran batas modul: src/app/ tidak boleh mengimpor drizzle-orm langsung. Panggil services/.",
            },
            {
              name: "pg",
              message:
                "Pelanggaran batas modul: src/app/ tidak boleh mengimpor pg langsung. Panggil services/.",
            },
          ],
          patterns: [
            {
              group: [
                "drizzle-orm/*",
                "@/modules/*/repositories",
                "@/modules/*/repositories/*",
                "@/modules/*/repositories/**",
                "**/repositories/**",
                "@/shared/db",
                "@/shared/db/*",
              ],
              message:
                "Pelanggaran batas modul: route handler dan halaman hanya boleh memanggil services/, bukan repositories/ atau db langsung.",
            },
          ],
        },
      ],
    },
  },
);
