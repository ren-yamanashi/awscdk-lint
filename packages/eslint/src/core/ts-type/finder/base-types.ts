import { ObjectFlags, Type, TypeFlags, TypeReference } from "typescript";

/**
 * Finds the base types of a class or interface type
 *
 * NOTE: A generic instantiation (`Base<P>`) carries no base types itself, they live on its target
 * @param type - The type to find the base types of
 * @returns The base types, or an empty array when the type has none
 */
export const findBaseTypes = (type: Type): readonly Type[] => {
  const declaredType = isTypeReference(type) ? type.target : type;
  return declaredType.getBaseTypes() ?? [];
};

const isTypeReference = (type: Type): type is TypeReference => {
  return (
    (type.flags & TypeFlags.Object) !== 0 &&
    "objectFlags" in type &&
    typeof type.objectFlags === "number" &&
    (type.objectFlags & ObjectFlags.Reference) !== 0
  );
};
