import { Type } from "typescript";

/**
 * Extracts all type arguments from a generics type reference
 * (e.g. Array<s3.Bucket> -> [s3.Bucket], Record<string, s3.Bucket> -> [string, s3.Bucket]),
 * or the wrapped type of a mapped type.
 * Mirrors the oxlint plugin's checker.getTypeArguments walk so both linters detect
 * Construct types in any position (fixes #537).
 */
export const findGenericsTypeArgument = (type: Type): readonly Type[] => {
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

  // Mapped types like Readonly<T> / Partial<T> lose typeArguments after
  // resolution; modifiersType exposes the wrapped type.
  if ("modifiersType" in type && type.modifiersType) {
    return [type.modifiersType as Type];
  }

  return findMappedTemplateTypes(type);
};

/**
 * Finds the types a mapped type's template holds, reading `T` from `T[K]`
 * (e.g. `{ [K in keyof T]: T[K] }` -> [T], `{ [K in keyof T]: U }` -> [U]).
 *
 * NOTE: the native (tsgo) backend of typescript-eslint has no modifiersType but exposes templateType (#650).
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
