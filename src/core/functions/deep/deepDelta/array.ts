import { COLLECTION_ITEM_OPERATION, PatchOperation } from '@webui/contracts'
import type {
  ArrayPolicy,
  DeltaArrayItem,
  IdLike,
  Identifiable,
  OperationBag,
  PlainObject,
} from './types'

export type WalkObject = (
  form: PlainObject,
  backup: PlainObject,
  parentDelta: PlainObject & OperationBag,
) => void

/**
 * Stamps nested child array items as AddToCollection on a new parent payload.
 */
export const stampChildrenAsAdd = (
  item: PlainObject,
  childArrayKeys: readonly string[],
): void => {
  for (const ck of childArrayKeys) {
    const v = item[ck]
    if (!Array.isArray(v))
      continue

    item[ck] = (v as Identifiable[]).map(child => {
      const c = {} as DeltaArrayItem<Identifiable>
      Object.assign(c, child as Partial<Identifiable>)
      c.operations = { [COLLECTION_ITEM_OPERATION]: PatchOperation.AddToCollection }
      return c
    })
  }
}

const resolveId = <U extends Identifiable>(item: U | undefined, policy?: ArrayPolicy): IdLike => {
  if (!item)
    return null

  const directId = (item as Identifiable).id
  if (directId !== null && directId !== undefined)
    return directId

  if (!policy?.identityKey)
    return null

  if (typeof policy.identityKey === 'function') {
    try {
      return policy.identityKey(item as unknown as Record<string, unknown>)
    }
    catch {
      return null
    }
  }

  const k = policy.identityKey
  const v = (item as unknown as Record<string, unknown>)[k]
  return (typeof v === 'string' || typeof v === 'number') ? v : null
}

const getIdFieldForItem = <U extends Identifiable>(
  item: U,
  idFieldKey: keyof U & string,
): keyof U & string => {
  const directId = (item as Identifiable).id
  if (directId !== null && directId !== undefined && String(directId).length > 0)
    return 'id' as keyof U & string

  return idFieldKey
}

const sameRoot = <U extends Identifiable>(
  formItem: U,
  backupItem: U,
  rootKey: string | undefined,
): boolean => {
  if (!rootKey)
    return true

  return (formItem as PlainObject)[rootKey] === (backupItem as PlainObject)[rootKey]
}

/**
 * Computes itemized add/remove/update deltas for an identifiable object array.
 *
 * `walkObject` is the shared object walker (field-level diff on matched items).
 */
export const calculateArrayDelta = <U extends Identifiable>(
  formArray: U[],
  backupArray: U[],
  walkObject: WalkObject,
  policy?: ArrayPolicy,
): DeltaArrayItem<U>[] => {
  const arrayDelta: DeltaArrayItem<U>[] = []

  const childrenKeys = policy?.childArrayKeys ?? []
  const dropChildren = policy?.dropChildrenOnRootChange ?? true
  const roleKey = (policy?.roleFieldKey ?? 'role') as keyof U & string
  const rootKey = policy?.rootKey
  const identityKey = policy?.identityKey
  const idFieldKey =
    (policy?.idFieldKey ??
      (typeof identityKey === 'string' ? identityKey : 'id')) as keyof U & string

  const formMap = new Map<string | number, U>()
  const backupMap = new Map<string | number, U>()

  for (const item of formArray) {
    const id = resolveId(item, policy)
    if (id !== null && id !== undefined)
      formMap.set(id as string | number, item)
  }

  for (const item of backupArray) {
    const id = resolveId(item, policy)
    if (id !== null && id !== undefined)
      backupMap.set(id as string | number, item)
  }

  for (const formItem of formArray) {
    const fid = resolveId(formItem, policy)

    // New item (no identity)
    if (fid === null || fid === undefined) {
      const addItem = {} as DeltaArrayItem<U>
      Object.assign(addItem, formItem as Partial<U>)
      addItem.operations = { [COLLECTION_ITEM_OPERATION]: PatchOperation.AddToCollection }
      stampChildrenAsAdd(addItem as PlainObject, childrenKeys)
      arrayDelta.push(addItem)
      continue
    }

    // Has identity but not in backup => AddToCollection
    const backupItem = backupMap.get(fid as string | number)
    if (!backupItem) {
      const addItem = {} as DeltaArrayItem<U>
      Object.assign(addItem, formItem as Partial<U>)
      ;(addItem as PlainObject)[getIdFieldForItem(formItem, idFieldKey)] = fid as IdLike
      addItem.operations = { [COLLECTION_ITEM_OPERATION]: PatchOperation.AddToCollection }
      stampChildrenAsAdd(addItem as PlainObject, childrenKeys)
      arrayDelta.push(addItem)
      continue
    }

    // Re-parenting: root changed
    if (!sameRoot(formItem, backupItem, rootKey)) {
      const removeItem = {} as DeltaArrayItem<U>
      ;(removeItem as PlainObject)[getIdFieldForItem(backupItem, idFieldKey)] = fid as IdLike
      removeItem.operations = { [COLLECTION_ITEM_OPERATION]: PatchOperation.RemoveFromCollection }
      arrayDelta.push(removeItem)

      const addItem = {} as DeltaArrayItem<U>
      Object.assign(addItem, formItem as Partial<U>)
      ;(addItem as PlainObject)[getIdFieldForItem(formItem, idFieldKey)] = fid as IdLike
      addItem.operations = { [COLLECTION_ITEM_OPERATION]: PatchOperation.AddToCollection }

      if (dropChildren) {
        for (const ck of childrenKeys) {
          if (ck in (addItem as PlainObject))
            (addItem as PlainObject)[ck] = []
        }
      }
      else {
        stampChildrenAsAdd(addItem as PlainObject, childrenKeys)
      }

      arrayDelta.push(addItem)
      continue
    }

    // Role -> null => remove item (if enabled)
    const deleteOnRoleNull = policy?.deleteItemWhenRoleRemoved ?? true
    if (deleteOnRoleNull) {
      const formRole = (formItem as PlainObject)[roleKey]
      const backupRole = (backupItem as PlainObject)[roleKey]
      const roleBecameNull = backupRole !== null && formRole === null
      if (roleBecameNull) {
        const removeItem = {} as DeltaArrayItem<U>
        ;(removeItem as PlainObject)[getIdFieldForItem(backupItem, idFieldKey)] = fid as IdLike
        removeItem.operations = { [COLLECTION_ITEM_OPERATION]: PatchOperation.RemoveFromCollection }
        arrayDelta.push(removeItem)
        continue
      }
    }

    // Field-level diff
    const itemDeltaBase = {} as (PlainObject & OperationBag & { id?: U['id'] })
    const identityField = getIdFieldForItem(formItem, idFieldKey)
    ;(itemDeltaBase as PlainObject)[identityField] = fid as IdLike

    walkObject(
      formItem as PlainObject,
      backupItem as PlainObject,
      itemDeltaBase,
    )

    const hasMeaningfulChanges = Object.keys(itemDeltaBase).some(
      k => k !== identityField && k !== 'operations',
    )
    if (hasMeaningfulChanges)
      arrayDelta.push(itemDeltaBase as DeltaArrayItem<U>)
  }

  // Items removed
  for (const backupItem of backupArray) {
    const bid = resolveId(backupItem, policy)
    if (bid === null || bid === undefined)
      continue

    if (!formMap.has(bid as string | number)) {
      const removeItem = {} as DeltaArrayItem<U>
      ;(removeItem as PlainObject)[getIdFieldForItem(backupItem, idFieldKey)] = bid as IdLike
      removeItem.operations = { [COLLECTION_ITEM_OPERATION]: PatchOperation.RemoveFromCollection }
      arrayDelta.push(removeItem)
    }
  }

  return arrayDelta
}
