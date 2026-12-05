import { deepCopy } from '../deepCopy'
import { walkObject } from './walk'
import type { Delta, DeepDeltaOptions, OperationBag, PlainObject } from './types'

export type {
  ArrayPolicy,
  DeepDeltaOptions,
  Delta,
  DeltaArrayItem,
  Identifiable,
  IdLike,
  OperationBag,
  PlainObject,
} from './types'

export { deltaHasOperations } from './ops'

export {
  ENTITY_SCOPES_ARRAY_POLICY,
  HOSTNAMES_ARRAY_POLICY,
  VERSIONS_ARRAY_POLICY,
} from './patchCollectionPolicies'

/**
 * Computes a deep delta between formState and backupState for MaksIT.Core-style PATCH.
 *
 * Inputs are deep-copied so callers' objects are never mutated. Equality during the walk
 * uses owned copies only (no nested recloning).
 *
 * Rules:
 * - Primitive fields -> SetField / RemoveField
 * - Primitive arrays -> full replace (SetField)
 * - Object arrays with id / identityKey -> itemized collection diff
 * - Object arrays without identity -> full replace (SetField)
 * - Array replaced by null/undefined -> RemoveField (same as scalars)
 *
 * @see ./README.md
 */
export const deepDelta = <T extends Record<string, unknown>>(
  formState: T,
  backupState: T,
  options?: DeepDeltaOptions<T>,
): Delta<T> => {
  const delta = {} as Delta<T>

  walkObject(
    deepCopy(formState) as PlainObject,
    deepCopy(backupState) as PlainObject,
    delta as PlainObject & OperationBag,
    options,
  )

  return delta
}
