/**
 * Structural equality for values already owned by the delta walk (no deepCopy).
 * Matches public {@link deepEqual} / {@link deepEqualArrays} semantics, including
 * order-independent array comparison.
 */

const equalOwnedArrays = (arrA: unknown[], arrB: unknown[]): boolean => {
  if (arrA.length !== arrB.length)
    return false

  if (arrA.length === 0)
    return true

  // Shallow shell only so we can splice match slots without mutating the owned tree.
  const remaining = arrB.slice()

  for (const itemA of arrA) {
    const matchIndex = remaining.findIndex(itemB => equalOwned(itemA, itemB))
    if (matchIndex === -1)
      return false
    remaining.splice(matchIndex, 1)
  }

  return true
}

/**
 * Deep structural equality without cloning. Safe when both sides are walk-owned copies.
 */
export const equalOwned = (objA: unknown, objB: unknown): boolean => {
  if (objA === objB)
    return true

  if (Array.isArray(objA) && Array.isArray(objB))
    return equalOwnedArrays(objA, objB)

  if (
    typeof objA !== 'object' ||
    typeof objB !== 'object' ||
    objA === null ||
    objB === null
  ) {
    return false
  }

  const keysA = Object.keys(objA)
  const keysB = Object.keys(objB)

  if (keysA.length !== keysB.length)
    return false

  const recordA = objA as Record<string, unknown>
  const recordB = objB as Record<string, unknown>

  for (const key of keysA) {
    if (!keysB.includes(key))
      return false

    if (!equalOwned(recordA[key], recordB[key]))
      return false
  }

  return true
}
