import { PatchOperation } from '@webui/contracts'
import type { Delta, OperationBag, PlainObject } from './types'

/**
 * Type guard for non-null plain objects (excludes arrays).
 */
export const isPlainObject = (value: unknown): value is PlainObject =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

/**
 * Records a {@link PatchOperation} on the operations bag for a given field key.
 */
export const setOp = (bag: OperationBag, key: string, op: PatchOperation): void => {
  const ops = (bag.operations ??= {} as Record<string, PatchOperation>)
  ops[key] = op
}

/**
 * Checks whether any operations exist inside the delta.
 *
 * True when parent-level operations exist, nested object deltas contain operations,
 * or any array item contains operations.
 */
export const deltaHasOperations = <T extends Record<string, unknown>>(delta: Delta<T>): boolean => {
  if (!isPlainObject(delta))
    return false

  if ('operations' in delta && isPlainObject(delta.operations))
    return true

  for (const key in delta) {
    const v = (delta as PlainObject)[key]

    if (isPlainObject(v) && deltaHasOperations(v as Delta<Record<string, unknown>>))
      return true

    if (Array.isArray(v)) {
      for (const item of v) {
        if (isPlainObject(item) && deltaHasOperations(item as Delta<Record<string, unknown>>))
          return true
      }
    }
  }

  return false
}
