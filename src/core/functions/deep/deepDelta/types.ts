import { COLLECTION_ITEM_OPERATION, PatchOperation } from '@webui/contracts'

export type IdLike = string | number | null | undefined

export type Identifiable<I extends string | number = string | number> = {
  id?: I | null
}

export type OperationBag<K extends string = string> = {
  operations?: Partial<Record<K | typeof COLLECTION_ITEM_OPERATION, PatchOperation>>
}

export type EnsureId<T extends Identifiable> = { id?: T['id'] }

export type PlainObject = Record<string, unknown>

export type DeltaArrayItem<T extends Identifiable> = Partial<T> & EnsureId<T> & OperationBag

/**
 * Policy that controls how object arrays behave.
 *
 * Arrays with identifiable items (`id` or `identityKey`) get per-item Add/Remove/Update logic.
 * Arrays without identity fall back to full-replace semantics.
 *
 * --- Identity ---
 * - `identityKey` / `idFieldKey`: how items are matched and which field carries identity in the delta
 *
 * --- Re-parent ---
 * - `rootKey` / `childArrayKeys` / `dropChildrenOnRootChange` (default true)
 *
 * --- Role ---
 * - `roleFieldKey` (default `role`) / `deleteItemWhenRoleRemoved` (default true)
 */
export type ArrayPolicy = {
  /** Name of the root field that implies re-parenting (e.g. `organizationId`). */
  rootKey?: string

  /** Child array field names to process on re-parenting (e.g. `['applicationRoles']`). */
  childArrayKeys?: readonly string[]

  /** If true, children are cleared on root change (default true). */
  dropChildrenOnRootChange?: boolean

  /** Name of the role field (default `role`). */
  roleFieldKey?: string

  /** If true, when role becomes null the entire item is removed (default true). */
  deleteItemWhenRoleRemoved?: boolean

  /**
   * Stable identity for items that do not have an `id`.
   * Property name (e.g. `hostname`) or a function that extracts a unique value.
   *
   * Without `identityKey` AND without `item.id`, the array falls back to full replace.
   */
  identityKey?: string | ((item: Record<string, unknown>) => string | number)

  /**
   * Field used in the delta payload to carry the identity.
   * Defaults to `identityKey` when it is a string, otherwise `id`.
   *
   * Example: `{ identityKey: "hostname", idFieldKey: "hostname" }`
   * emits `{ hostname: "...", operations: {...} }` instead of `{ id: "..." }`.
   */
  idFieldKey?: string
}

export type DeepDeltaOptions<T> = {
  /**
   * Optional per-array rules.
   * Example: `{ hostnames: { identityKey: "hostname" } }`
   */
  arrays?: Partial<Record<Extract<keyof T, string>, ArrayPolicy>>
}

/**
 * Delta of T represents:
 * - T fields that changed (primitives, objects, arrays)
 * - `operations` describing SetField / RemoveField / collection ops
 * - Primitive arrays: full new array + SetField
 * - Identifiable object arrays: per-item changes
 */
export type Delta<T> =
  Partial<{
    [K in keyof T]:
      T[K] extends (infer U)[]
        ? (U extends object
            ? DeltaArrayItem<(U & Identifiable)>[]
            : U[])
        : T[K] extends object
          ? Delta<T[K] & OperationBag<Extract<keyof T, string>>>
          : T[K]
  }> & OperationBag<Extract<keyof T, string>>

/**
 * Looks up the {@link ArrayPolicy} for a given array field on the delta options.
 */
export const getArrayPolicy = <T>(
  options: DeepDeltaOptions<T> | undefined,
  key: string,
): ArrayPolicy | undefined => {
  const arrays = options?.arrays as Partial<Record<string, ArrayPolicy>> | undefined
  return arrays?.[key]
}
