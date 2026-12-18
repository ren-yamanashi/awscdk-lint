import { RuleTester } from "@typescript-eslint/rule-tester";
import path from "node:path";

/** Whether the tests run on the native (tsgo) backend of typescript-eslint rather than classic TypeScript */
export const isTsgoBackend = process.env.TYPESCRIPT_ESLINT_EXPERIMENTAL_BACKEND === "tsgo";

/**
 * Creates a RuleTester with type information from the backend that
 * `TYPESCRIPT_ESLINT_EXPERIMENTAL_BACKEND` selects (classic TypeScript unless it is `tsgo`).
 */
export const createTypeAwareRuleTester = (): RuleTester => {
  if (!isTsgoBackend) {
    return new RuleTester({
      languageOptions: {
        parserOptions: {
          projectService: {
            allowDefaultProject: ["*.ts*"],
          },
        },
      },
    });
  }
  // NOTE: the tsgo backend rejects allowDefaultProject, so the test file resolves through
  // tsgo-project/tsconfig.json, which extends the package tsconfig that classic's default project uses.
  // The backend is set explicitly because the environment variable alone falls back to classic
  // TypeScript silently.
  return new RuleTester({
    languageOptions: {
      parserOptions: {
        projectService: {
          EXPERIMENTAL_backend: "tsgo",
        },
        tsconfigRootDir: path.join(import.meta.dirname, "tsgo-project"),
      },
    },
  });
};
