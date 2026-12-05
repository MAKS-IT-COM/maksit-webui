import { PatchOperation } from '@webui/contracts'
import { deepCopy } from '../deepCopy'
import { calculateArrayDelta } from './array'
import { equalOwned } from './equal'
import { isPlainObject, setOp } from './ops'
import type {
  Delta,
  DeepDeltaOptions,
  Identifiable,
  OperationBag,
  PlainObject,
} from './types'
import { getArrayPolicy } from './types'

/**
 * Recursively diffs two plain objects into `parentDelta`.
 *
 * Dispatch order:
 * 1. Both arrays -> primitive/full-replace or identifiable itemized diff
 * 2. Both plain objects -> recurse
 * 3. Else scalar/type-change: nullish form -> RemoveField; otherwise SetField
 */
export const walkObject = <T extends Record<string, unknown>>(
  form: PlainObject,
  backup: PlainObject,
  parentDelta: PlainObject & OperationBag,
  options?: DeepDeltaOptions<T>,
): void => {
  const keys = Array.from(new Set([...Object.keys(form), ...Object.keys(backup)]))

  for (const rawKey of keys) {
    const key = rawKey as keyof T & string
    const formValue = form[key]
    const backupValue = backup[key]

    // --- ARRAY (both sides) ---
    if (Array.isArray(formValue) && Array.isArray(backupValue)) {
      const bothPrimitive =
        (formValue as unknown[]).every(v => typeof v !== 'object' || v === null) &&
        (backupValue as unknown[]).every(v => typeof v !== 'object' || v === null)

      if (bothPrimitive) {
        if (!equalOwned(formValue, backupValue)) {
          ;(parentDelta as Delta<T>)[key] = deepCopy(formValue) as unknown as Delta<T>[typeof key]
          setOp(parentDelta, key, PatchOperation.SetField)
        }
        continue
      }

      const policy = getArrayPolicy(options, key)

      const lacksIdentity =
        !(policy?.identityKey) &&
        (formValue as Identifiable[]).every(x => (x?.id ?? null) == null) &&
        (backupValue as Identifiable[]).every(x => (x?.id ?? null) == null)

      if (lacksIdentity) {
        if (!equalOwned(formValue, backupValue)) {
          ;(parentDelta as Delta<T>)[key] = deepCopy(formValue) as unknown as Delta<T>[typeof key]
          setOp(parentDelta, key, PatchOperation.SetField)
        }
        continue
      }

      const arrayDelta = calculateArrayDelta(
        formValue as Identifiable[],
        backupValue as Identifiable[],
        (nestedForm, nestedBackup, nestedDelta) => {
          walkObject(nestedForm, nestedBackup, nestedDelta, options)
        },
        policy,
      )

      if (arrayDelta.length > 0) {
        ;(parentDelta as Delta<T>)[key] = arrayDelta as unknown as Delta<T>[typeof key]
      }

      continue
    }

    // --- OBJECT ---
    if (isPlainObject(formValue) && isPlainObject(backupValue)) {
      if (!equalOwned(formValue, backupValue)) {
        const nestedDelta: PlainObject & OperationBag = {}
        walkObject(
          formValue as PlainObject,
          (backupValue as PlainObject) ?? {},
          nestedDelta,
          options,
        )
        if (Object.keys(nestedDelta).length > 0)
          (parentDelta as Delta<T>)[key] = nestedDelta as unknown as Delta<T>[typeof key]
      }
      continue
    }

    // --- PRIMITIVE / TYPE CHANGED (includes array <-> nullish) ---
    if (!equalOwned(formValue, backupValue)) {
      const isNullish = formValue === null || formValue === undefined
      if (isNullish) {
        setOp(parentDelta, key, PatchOperation.RemoveField)
      }
      else {
        ;(parentDelta as Delta<T>)[key] = formValue as Delta<T>[typeof key]
        setOp(parentDelta, key, PatchOperation.SetField)
      }
    }
  }
}
