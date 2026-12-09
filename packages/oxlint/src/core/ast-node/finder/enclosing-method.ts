import type { ESTree } from "corsa-oxlint";

import { AST_NODE_TYPES } from "corsa-oxlint";

type EnclosingFunction =
  | ESTree.FunctionExpression
  | ESTree.FunctionDeclaration
  | ESTree.ArrowFunctionExpression;

const FUNCTION_TYPES = [
  AST_NODE_TYPES.FunctionExpression,
  AST_NODE_TYPES.FunctionDeclaration,
  AST_NODE_TYPES.ArrowFunctionExpression,
] as const;

/**
 * Find the nearest enclosing function/method for a node.
 * Returns the first ancestor that introduces a new function scope.
 */
const findEnclosingFunction = (node: ESTree.Node): EnclosingFunction | undefined => {
  const parent = node.parent;
  if (!parent) return undefined;
  // NOTE: Corsa's wide node union does not narrow via Array.includes,
  // so use .some with equality to keep type inference happy.
  if (FUNCTION_TYPES.some((t) => t === parent.type)) {
    return parent as EnclosingFunction;
  }
  return findEnclosingFunction(parent);
};

/**
 * Return true when the node is inside a class constructor or regular method body,
 * without crossing any other function boundary first.
 */
export const isInsideConstructorOrMethod = (node: ESTree.Node): boolean => {
  const fn = findEnclosingFunction(node);
  if (!fn) return false;
  const owner = fn.parent;
  return (
    fn.type === AST_NODE_TYPES.FunctionExpression &&
    owner?.type === AST_NODE_TYPES.MethodDefinition &&
    !owner.static &&
    (owner.kind === "constructor" || owner.kind === "method")
  );
};

/**
 * Return true when `this` at the node refers to an instance of the enclosing class,
 * i.e. the node is not inside a static member or a non-arrow function.
 */
export const isThisBoundToClassInstance = (node: ESTree.Node): boolean => {
  const parent = node.parent;
  if (!parent) return false;
  switch (parent.type) {
    case AST_NODE_TYPES.ClassDeclaration:
      return true;
    case AST_NODE_TYPES.StaticBlock:
      return false;
    case AST_NODE_TYPES.PropertyDefinition:
    case AST_NODE_TYPES.AccessorProperty:
      return !parent.static && isThisBoundToClassInstance(parent);
    case AST_NODE_TYPES.FunctionExpression:
    case AST_NODE_TYPES.FunctionDeclaration:
      return (
        parent.parent?.type === AST_NODE_TYPES.MethodDefinition &&
        !parent.parent.static &&
        isThisBoundToClassInstance(parent.parent)
      );
    default:
      return isThisBoundToClassInstance(parent);
  }
};
