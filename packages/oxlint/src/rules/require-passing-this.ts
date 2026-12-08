import { AST_NODE_TYPES, ESLintUtils } from "corsa-oxlint";

import { findEnclosingClass } from "../core/ast-node/finder/enclosing-class";
import { isThisBoundToClassInstance } from "../core/ast-node/finder/enclosing-method";
import { isConstructTypeIgnoringSubclasses } from "../core/cdk-construct/type-checker/is-construct";
import { isConstructOrStackType } from "../core/cdk-construct/type-checker/is-construct-or-stack";
import { findConstructorPropertyNames } from "../core/ts-type/finder/constructor-property-name";
import { findTypeAtLocation } from "../core/ts-type/finder/type-at-location";
import { createRule } from "../shared/create-rule";

type Option = {
  allowNonThisAndDisallowScope?: boolean;
};

const defaultOption: Option = {
  allowNonThisAndDisallowScope: true,
};

/**
 * Enforces that `this` is passed to the constructor
 */
export const requirePassingThis = createRule({
  name: "require-passing-this",
  meta: {
    type: "problem",
    docs: {
      description: "Require passing `this` in a constructor.",
      requiresTypeChecking: true,
    },
    messages: {
      missingPassingThis: "Require passing `this` in a constructor.",
    },
    schema: [
      {
        type: "object",
        properties: {
          allowNonThisAndDisallowScope: {
            type: "boolean",
            default: true,
          },
        },
        additionalProperties: false,
      },
    ],
    fixable: "code",
  },
  defaultOptions: [defaultOption],
  create(context) {
    // Merge user-supplied options over defaults so `[{}]` behaves like `[]`.
    const options: Option = { ...defaultOption, ...context.options[0] };
    const parserServices = ESLintUtils.getParserServices(context);
    const checker = parserServices.program.getTypeChecker();
    return {
      NewExpression(node) {
        if (!node.arguments.length) return;

        const argument = node.arguments[0];

        // NOTE: If the first argument is already `this`, it's valid
        if (argument.type === AST_NODE_TYPES.ThisExpression) return;

        const type = findTypeAtLocation(node, parserServices);
        if (!isConstructTypeIgnoringSubclasses(type, checker)) return;

        // NOTE: Only flag when inside a Construct/Stack class where `this` is available
        const enclosingClass = findEnclosingClass(node);
        if (!enclosingClass || !isThisBoundToClassInstance(node)) return;
        const enclosingClassType = findTypeAtLocation(enclosingClass, parserServices);
        if (!isConstructOrStackType(enclosingClassType, checker)) return;

        // NOTE: If the first argument is not `scope`, it's valid
        const calleeType = findTypeAtLocation(node.callee, parserServices);
        const constructorPropertyNames = findConstructorPropertyNames(calleeType, checker);
        if (constructorPropertyNames[0] !== "scope") return;

        // NOTE: If `allowNonThisAndDisallowScope` is false, require `this` for all cases
        if (!options.allowNonThisAndDisallowScope) {
          context.report({
            node: argument,
            messageId: "missingPassingThis",
            fix: (fixer) => fixer.replaceText(argument, "this"),
          });
          return;
        }
        // NOTE: If `allowNonThisAndDisallowScope` is true, allow non-`this` values except `scope` variable
        if (argument.type === AST_NODE_TYPES.Identifier && argument.name === "scope") {
          context.report({
            node: argument,
            messageId: "missingPassingThis",
            fix: (fixer) => fixer.replaceText(argument, "this"),
          });
        }
      },
    };
  },
});
