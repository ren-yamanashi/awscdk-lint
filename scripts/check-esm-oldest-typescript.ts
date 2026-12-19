import { registerHooks } from "node:module";

// NOTE: Node's ESM loader exposes typescript's named exports only from 5.5, so load the ESM entry
// with the lowest typescript in peerDependencies (an npm alias in packages/eslint devDependencies)
const OLDEST_TYPESCRIPT = "typescript-oldest-supported";

const redirectedFrom = new Set<string>();

// NOTE: sync hooks also apply to require(), so typescript-eslint bundled into dist gets it too
registerHooks({
  resolve: (specifier, context, nextResolve) => {
    if (specifier !== "typescript") return nextResolve(specifier, context);
    redirectedFrom.add(context.parentURL ?? "");
    return nextResolve(OLDEST_TYPESCRIPT, context);
  },
});

const entry = new URL("../packages/eslint/dist/index.mjs", import.meta.url);
const plugin = await import(entry.href);

if (!Object.keys(plugin.default?.rules ?? {}).length) {
  throw new Error(`${entry.href} exposes no rules`);
}
if (!redirectedFrom.size) {
  throw new Error(`"typescript" was never redirected to ${OLDEST_TYPESCRIPT}`);
}
