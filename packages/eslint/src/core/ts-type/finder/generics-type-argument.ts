import { isMappedTypeNode, isTypeOperatorNode, SyntaxKind, Type, TypeChecker } from "typescript";

/**
 * Extracts all type arguments from a generics type reference
 * (e.g. Array<s3.Bucket> -> [s3.Bucket], Record<string, s3.Bucket> -> [string, s3.Bucket]).
 * Mirrors the oxlint plugin's checker.getTypeArguments walk so both linters detect
 * Construct types in any position (fixes #537).
 * For a mapped type, returns the types it is built from, which the oxlint plugin cannot read.
 */
export const findGenericsTypeArgument = (type: Type, checker: TypeChecker): readonly Type[] => {
  // Check for type alias (e.g. Readonly<T>, Partial<T>)
  if (
    "aliasSymbol" in type &&
    type.aliasSymbol &&
    "aliasTypeArguments" in type &&
    type.aliasTypeArguments?.length
  ) {
    return [...type.aliasTypeArguments];
  }

  // Check for typeArguments (generics/TypeReference like Array<T>, Record<K, V>, tuples)
  if ("typeArguments" in type && Array.isArray(type.typeArguments) && type.typeArguments.length) {
    return [...(type.typeArguments as readonly Type[])];
  }

  if (
    "target" in type &&
    type.target &&
    "typeArguments" in type &&
    Array.isArray(type.typeArguments) &&
    type.typeArguments.length
  ) {
    return [...(type.typeArguments as readonly Type[])];
  }

  return [...findMappedKeyofSourceTypes(type, checker), ...findMappedTemplateTypes(type)];
};

/**
 * Finds `T` of a mapped type over `keyof T` (e.g. `{ [K in keyof T]: string }` -> [T]).
 *
 * NOTE: classic TypeScript exposes `T` as modifiersType, also for a mapped type instantiated from a
 * generic declaration. The native (tsgo) backend of typescript-eslint lacks it, so `T` is read from
 * the declaration there, which misses such instantiations (#650).
 */
const findMappedKeyofSourceTypes = (type: Type, checker: TypeChecker): readonly Type[] => {
  if ("modifiersType" in type && type.modifiersType) return [type.modifiersType as Type];
  const declaration = type.getSymbol()?.declarations?.[0];
  if (!declaration || !isMappedTypeNode(declaration)) return [];
  const constraint = declaration.typeParameter.constraint;
  if (
    !constraint ||
    !isTypeOperatorNode(constraint) ||
    constraint.operator !== SyntaxKind.KeyOfKeyword
  ) {
    return [];
  }
  return [checker.getTypeFromTypeNode(constraint.type)];
};

/**
 * Finds the types a mapped type's template holds, reading `T` from `T[K]`
 * (e.g. `{ [K in keyof T]: T[K] }` -> [T], `{ [K in "a"]: U }` -> [U]).
 */
const findMappedTemplateTypes = (type: Type): readonly Type[] => {
  if (!("templateType" in type) || !type.templateType) return [];
  const templateType = type.templateType as Type;
  // NOTE: an optional modifier turns the template into `T[K] | undefined`
  const members = templateType.isUnion() ? templateType.types : [templateType];
  return members.map((member) =>
    "objectType" in member && member.objectType ? (member.objectType as Type) : member,
  );
};
