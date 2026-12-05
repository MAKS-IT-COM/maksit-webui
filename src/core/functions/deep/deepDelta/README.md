# deepDelta

Form/backup deep diff that builds a MaksIT.Core-style PATCH payload (`operations` +
field values). This is **not** RFC 6902 JSON Patch; it matches the platform
`PatchOperation` contract (`SetField`, `RemoveField`, `AddToCollection`,
`RemoveFromCollection`).

## File map

| File | Role |
|------|------|
| `index.ts` | Public `deepDelta` entry: deep-copy inputs, then walk |
| `walk.ts` | Object tree walk and array/object/scalar dispatch |
| `array.ts` | Identifiable collection add/remove/update/re-parent |
| `ops.ts` | `setOp`, `isPlainObject`, `deltaHasOperations` |
| `equal.ts` | Owned-tree equality (no nested `deepCopy`) |
| `types.ts` | `ArrayPolicy`, `Delta`, `DeepDeltaOptions`, helpers |
| `patchCollectionPolicies.ts` | Shipped Certs/Vault array policies |

Product array policies live in `patchCollectionPolicies.ts`
(`HOSTNAMES_ARRAY_POLICY`, `ENTITY_SCOPES_ARRAY_POLICY`, `VERSIONS_ARRAY_POLICY`).

## Entry flow

```mermaid
flowchart TD
  entry["index deepDelta"] --> copy[deepCopy form and backup]
  copy --> walk[walk]
  walk -->|both arrays| arr[array]
  walk -->|both plain objects| walk
  walk -->|nullish form| remove[RemoveField]
  walk -->|else changed| set[SetField]
  arr -->|new or missing backup| add[AddToCollection plus stampChildren]
  arr -->|root changed| reparent[Remove then Add]
  arr -->|role null policy| removeItem[RemoveFromCollection]
  arr -->|same identity| walk
```

## Walk dispatch

1. **Both arrays**
   - Primitive elements -> full replace (`SetField`) when unequal
   - No `id` and no `identityKey` -> full replace
   - Otherwise -> itemized collection diff (`array.ts`)
2. **Both plain objects** -> recurse
3. **Else** (scalars / type change, including array vs nullish)
   - Form `null` / `undefined` -> `RemoveField` (no body value)
   - Otherwise -> `SetField` with form value

Array replaced by null/undefined uses the same RemoveField path as normal properties.

## Identifiable array lifecycle

```mermaid
flowchart TD
  start[Form item] --> hasId{Has identity?}
  hasId -->|no| addNew[AddToCollection + stampChildren]
  hasId -->|yes| inBackup{In backup?}
  inBackup -->|no| addId[AddToCollection + stampChildren]
  inBackup -->|yes| rootOk{Same rootKey?}
  rootOk -->|no| reparent[RemoveFromCollection then Add]
  rootOk -->|yes| roleNull{Role became null and policy?}
  roleNull -->|yes| removeRole[RemoveFromCollection]
  roleNull -->|no| fieldDiff[walkObject field delta]
```

On **Add**, nested `childArrayKeys` rows are stamped `AddToCollection` with full
payloads. There is no field-level recursive diff for brand-new items (nothing to
diff against; backend needs the new rows).

## Wire-format contract

Do not change these without coordinating backends:

- `operations` keys and `PatchOperation` values
- Per-item `collectionItemOperation` for collection rows
- Identity emission (`id` vs `_deltaId` / `hostname` via `idFieldKey`)
- Full Add bodies including stamped children
- Array -> nullish as `RemoveField`

```mermaid
flowchart LR
  policies[patchCollectionPolicies] --> options["DeepDeltaOptions.arrays"]
  options --> deepDeltaFn[deepDelta]
  deepDeltaFn --> payload[PATCH JSON]
  payload --> backend[MaksIT.Core PatchOperation handlers]
```

## ArrayPolicy

### Identity

- `identityKey` - property name or function for stable keys when `id` is absent
- `idFieldKey` - field written into the delta for that identity (default: string
  `identityKey`, else `id`)

### Re-parent

- `rootKey` - parent field; change emits remove + add
- `childArrayKeys` - nested collections to stamp or clear on add/re-parent
- `dropChildrenOnRootChange` - default **true** (destructive): clear children on re-parent

### Role

- `roleFieldKey` - default `role`
- `deleteItemWhenRoleRemoved` - default **true** (destructive): role -> null removes the row

## Practices

- **Immutability:** entry `deepCopy` of form and backup; callers are never mutated
- **Equality:** walk uses `equalOwned` on those copies (no nested recloning)
- **Policies:** collection behavior is explicit via `options.arrays`, not magic keys
- **Order:** primitive array equality is order-independent (same as `deepEqual`)
