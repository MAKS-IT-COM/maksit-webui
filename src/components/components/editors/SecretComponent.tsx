import { Copy, Dices, Eye, EyeOff } from 'lucide-react'
import { ChangeEvent, CSSProperties, FC, useEffect, useRef, useState } from 'react'
import type { GridColSpan } from '../../functions'
import { editorTrailingActionsStyle, relativeStyle } from '../layoutStyles'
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

const collapsedShellPadStyle: CSSProperties = {
  paddingRight: '5rem',
}

/**
 * Expanded textarea: first-line band inset below the top border.
 * Nudge right only when a vertical scrollbar is present.
 */
const multilineExpandedActionsStyle = (hasVerticalScrollbar: boolean): CSSProperties => ({
  position: 'absolute',
  top: '0.375rem',
  right: hasVerticalScrollbar ? '1.5rem' : '0.5rem',
  height: '2rem',
  display: 'flex',
  alignItems: 'center',
  gap: '0.25rem',
  pointerEvents: 'auto',
})

/** Layout-critical textarea chrome owned by the component (not host Tailwind purge). */
const multilineTextareaStyle = (hasVerticalScrollbar: boolean): CSSProperties => ({
  paddingRight: hasVerticalScrollbar ? '6rem' : '5rem',
  fontFamily:
    'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace',
  fontSize: '0.875rem',
  resize: 'vertical',
  minHeight: '6rem',
  whiteSpace: 'pre-wrap',
})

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
    const legacyActionsStyle =
      multiline && !showLockedSummary
        ? multilineExpandedActionsStyle(hasVerticalScrollbar)
        : editorTrailingActionsStyle

    const legacyActions = (
      <div style={legacyActionsStyle}>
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
          <div style={relativeStyle}>
            {showLockedSummary ? (
              <div
                className={getInputClasses({
                  errorText,
                  readOnly,
                  extra: 'flex items-center text-gray-600 select-none',
                })}
                style={collapsedShellPadStyle}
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
                className={getInputClasses({ errorText, readOnly })}
                style={multilineTextareaStyle(hasVerticalScrollbar)}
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
        <div style={relativeStyle}>
          <input
            type={showPassword ? 'text' : 'password'}
            value={value}
            onChange={handleOnChange}
            placeholder={placeholder}
            className={getInputClasses({ errorText, readOnly })}
            style={collapsedShellPadStyle}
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
  const remoteActionsStyle =
    multiline && !showCollapsedShell
      ? multilineExpandedActionsStyle(hasVerticalScrollbar)
      : editorTrailingActionsStyle

  const remoteActions = (
    <div style={remoteActionsStyle}>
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
        <div style={relativeStyle}>
          {showCollapsedShell ? (
            <div
              className={getInputClasses({
                errorText,
                readOnly,
                extra: 'flex items-center text-gray-600 select-none',
              })}
              style={collapsedShellPadStyle}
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
              className={getInputClasses({ errorText, readOnly })}
              style={multilineTextareaStyle(hasVerticalScrollbar)}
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
      <div style={relativeStyle}>
        {showPendingPlaceholder ? (
          <div
            className={getInputClasses({
              errorText,
              readOnly,
              extra: 'flex items-center text-gray-600 select-none',
            })}
            style={collapsedShellPadStyle}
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
            className={getInputClasses({ errorText, readOnly })}
            style={collapsedShellPadStyle}
            readOnly={readOnly}
          />
        )}
        {remoteActions}
      </div>
    </FieldContainer>
  )
}

export { SecretComponent }
