import { Copy, Dices, Eye, EyeOff } from 'lucide-react'
import { ChangeEvent, FC, useEffect, useRef, useState } from 'react'
import type { GridColSpan } from '../../functions'
import { FieldContainer } from './FieldContainer'
import { getInputClasses } from './editorStyles'

export type SecretDataSource = () => Promise<string | undefined>

export interface SecretComponentProps {
  label: string
  colspan?: GridColSpan
  errorText?: string
  value?: string
  onChange?: (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => void
  placeholder?: string
  readOnly?: boolean
  enableCopy?: boolean
  enableGenerate?: boolean
  /** Fetches a new secret value when the generate button is used. */
  dataSource?: SecretDataSource
  /** Use a reveal-to-edit textarea for multiline values (e.g. JSON). */
  multiline?: boolean
  /** Textarea rows when multiline and revealed/empty. Default 8. */
  rows?: number
  /**
   * When true, empty `value` means a stored secret is not loaded yet (pending remote reveal).
   * Default false keeps legacy create/edit-local behavior. Pair with `revealDataSource`.
   */
  remoteReveal?: boolean
  /** Loads plaintext when `remoteReveal` and `value` is empty (Eye). Ignored when `remoteReveal` is false. */
  revealDataSource?: SecretDataSource
}

const countLines = (text: string): number => {
  if (!text)
    return 0

  return text.split(/\r\n|\r|\n/).length
}

const actionButtonClass = 'p-1 text-gray-600 hover:text-gray-800 bg-white'

/** Vertically center in the control - same slot as the single-line password field. */
const singleLineActionsClass =
  'absolute top-0 bottom-0 right-2 flex items-center gap-1 pointer-events-auto'

/**
 * Expanded textarea: first-line band inset below the top border (`top-1.5`).
 * Use `right-6` / extra text padding only when a vertical scrollbar is present.
 */
const multilineExpandedActionsClass = (hasVerticalScrollbar: boolean): string =>
  `absolute top-1.5 ${hasVerticalScrollbar ? 'right-6' : 'right-2'} flex h-8 items-center gap-1 pointer-events-auto`

const multilineTextareaExtra = (hasVerticalScrollbar: boolean): string =>
  `${hasVerticalScrollbar ? 'pr-24' : 'pr-20'} font-mono text-sm resize-y min-h-[6rem] whitespace-pre-wrap`

const SecretComponent: FC<SecretComponentProps> = ({
  label,
  colspan = 12,
  errorText,
  value = '',
  onChange,
  placeholder,
  readOnly = false,
  enableCopy = false,
  enableGenerate = false,
  dataSource,
  multiline = false,
  rows = 8,
  remoteReveal = false,
  revealDataSource,
}) => {
  const prevValue = useRef<string>(value)
  const [showPassword, setShowPassword] = useState(false)
  const [revealLoading, setRevealLoading] = useState(false)
  const [textareaEl, setTextareaEl] = useState<HTMLTextAreaElement | null>(null)
  const [hasVerticalScrollbar, setHasVerticalScrollbar] = useState(false)

  useEffect(() => {
    if (!textareaEl) {
      setHasVerticalScrollbar(false)
      return
    }

    const sync = () => {
      setHasVerticalScrollbar(textareaEl.scrollHeight > textareaEl.clientHeight)
    }

    sync()
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(sync) : null
    ro?.observe(textareaEl)
    return () => ro?.disconnect()
  }, [textareaEl, value, rows, showPassword])

  const handleOnChange = (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    if (prevValue.current === e.target.value)
      return

    prevValue.current = e.target.value
    onChange?.(e)
  }

  const emitValue = (next: string) => {
    handleOnChange({
      target: { value: next },
    } as ChangeEvent<HTMLInputElement | HTMLTextAreaElement>)
  }

  const handleGenerateSecret = () => {
    if (!dataSource)
      return

    void dataSource().then((secret) => {
      if (!secret)
        return

      emitValue(secret)

      if (multiline)
        setShowPassword(true)
    })
  }

  const handleCopy = async () => {
    if (value)
      await navigator.clipboard.writeText(value)
  }

  const hasContent = String(value).length > 0

  // --- Legacy tree (default): unchanged semantics ---
  if (!remoteReveal) {
    const showLockedSummary = multiline && hasContent && !showPassword
    const charCount = String(value).length
    const lineCount = countLines(String(value))
    const legacyActionsClass =
      multiline && !showLockedSummary
        ? multilineExpandedActionsClass(hasVerticalScrollbar)
        : singleLineActionsClass

    const legacyActions = (
      <div className={legacyActionsClass}>
        {hasContent && (
          <button
            type={'button'}
            onClick={() => setShowPassword((prev) => !prev)}
            className={actionButtonClass}
            tabIndex={-1}
            aria-label={showPassword ? 'Hide secret' : 'Show secret'}
          >
            {showPassword ? <EyeOff /> : <Eye />}
          </button>
        )}
        {enableGenerate && !readOnly && dataSource && (
          <button type={'button'} onClick={handleGenerateSecret} className={actionButtonClass} tabIndex={-1} aria-label={'Generate secret'}>
            <Dices />
          </button>
        )}
        {enableCopy && hasContent && (
          <button type={'button'} onClick={handleCopy} className={actionButtonClass} tabIndex={-1} aria-label={'Copy secret'}>
            <Copy />
          </button>
        )}
      </div>
    )

    if (multiline) {
      return (
        <FieldContainer colspan={colspan} label={label} errorText={errorText} readOnly={readOnly}>
          <div className={'relative'}>
            {showLockedSummary ? (
              <div
                className={getInputClasses({
                  errorText,
                  readOnly,
                  extra: 'pr-20 flex items-center text-gray-600 select-none',
                })}
                aria-live={'polite'}
              >
                Hidden - {charCount} chars - {lineCount} lines
              </div>
            ) : (
              <textarea
                ref={setTextareaEl}
                value={value}
                onChange={handleOnChange}
                placeholder={placeholder}
                rows={rows}
                className={getInputClasses({
                  errorText,
                  readOnly,
                  extra: multilineTextareaExtra(hasVerticalScrollbar),
                })}
                readOnly={readOnly}
              />
            )}
            {legacyActions}
          </div>
        </FieldContainer>
      )
    }

    return (
      <FieldContainer colspan={colspan} label={label} errorText={errorText} readOnly={readOnly}>
        <div className={'relative'}>
          <input
            type={showPassword ? 'text' : 'password'}
            value={value}
            onChange={handleOnChange}
            placeholder={placeholder}
            className={getInputClasses({ errorText, readOnly, extra: 'pr-20' })}
            readOnly={readOnly}
          />
          {legacyActions}
        </div>
      </FieldContainer>
    )
  }

  // --- Remote tree: pending (empty) vs loaded (non-empty) ---
  const pendingReveal = !hasContent

  const handleRemoteEyeClick = () => {
    if (pendingReveal) {
      if (!revealDataSource || revealLoading)
        return

      setRevealLoading(true)
      void revealDataSource()
        .then((secret) => {
          if (!secret)
            return

          emitValue(secret)
          setShowPassword(true)
        })
        .finally(() => setRevealLoading(false))

      return
    }

    setShowPassword((prev) => !prev)
  }

  const charCount = String(value).length
  const lineCount = countLines(String(value))
  const showLockedSummary = multiline && hasContent && !showPassword
  const showPendingPlaceholder = pendingReveal
  const showCollapsedShell = showPendingPlaceholder || showLockedSummary
  const remoteActionsClass =
    multiline && !showCollapsedShell
      ? multilineExpandedActionsClass(hasVerticalScrollbar)
      : singleLineActionsClass

  const remoteActions = (
    <div className={remoteActionsClass}>
      <button
        type={'button'}
        onClick={handleRemoteEyeClick}
        className={actionButtonClass}
        tabIndex={-1}
        disabled={revealLoading || (pendingReveal && !revealDataSource)}
        aria-label={showPassword && !pendingReveal ? 'Hide secret' : 'Show secret'}
      >
        {showPassword && !pendingReveal ? <EyeOff /> : <Eye />}
      </button>
      {enableCopy && hasContent && (
        <button type={'button'} onClick={handleCopy} className={actionButtonClass} tabIndex={-1} aria-label={'Copy secret'}>
          <Copy />
        </button>
      )}
    </div>
  )

  if (multiline) {
    return (
      <FieldContainer colspan={colspan} label={label} errorText={errorText} readOnly={readOnly}>
        <div className={'relative'}>
          {showCollapsedShell ? (
            <div
              className={getInputClasses({
                errorText,
                readOnly,
                extra: 'pr-20 flex items-center text-gray-600 select-none',
              })}
              aria-live={'polite'}
            >
              {showPendingPlaceholder
                ? (revealLoading ? 'Loading...' : 'Hidden - reveal to view')
                : `Hidden - ${charCount} chars - ${lineCount} lines`}
            </div>
          ) : (
            <textarea
              ref={setTextareaEl}
              value={value}
              onChange={handleOnChange}
              placeholder={placeholder}
              rows={rows}
              className={getInputClasses({
                errorText,
                readOnly,
                extra: multilineTextareaExtra(hasVerticalScrollbar),
              })}
              readOnly={readOnly}
            />
          )}
          {remoteActions}
        </div>
      </FieldContainer>
    )
  }

  return (
    <FieldContainer colspan={colspan} label={label} errorText={errorText} readOnly={readOnly}>
      <div className={'relative'}>
        {showPendingPlaceholder ? (
          <div
            className={getInputClasses({
              errorText,
              readOnly,
              extra: 'pr-20 flex items-center text-gray-600 select-none',
            })}
            aria-live={'polite'}
          >
            {revealLoading ? 'Loading...' : 'Hidden - reveal to view'}
          </div>
        ) : (
          <input
            type={showPassword ? 'text' : 'password'}
            value={value}
            onChange={handleOnChange}
            placeholder={placeholder}
            className={getInputClasses({ errorText, readOnly, extra: 'pr-20' })}
            readOnly={readOnly}
          />
        )}
        {remoteActions}
      </div>
    </FieldContainer>
  )
}

export { SecretComponent }
