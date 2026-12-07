import { Eye, EyeOff } from 'lucide-react'
import { ChangeEvent, FC, useEffect, useRef, useState } from 'react'
import type { GridColSpan } from '../../functions'
import {
  editorPasswordInputPadStyle,
  editorPasswordToggleStyle,
  relativeStyle,
} from '../layoutStyles'
import { FieldContainer } from './FieldContainer'
import { getInputClasses } from './editorStyles'

interface TextBoxComponentProps {
  label: string
  colspan?: GridColSpan
  errorText?: string
  value?: string | number
  onChange?: (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => void
  type?: 'text' | 'password' | 'textarea' | 'number' | 'email' | 'time'
  placeholder?: string
  readOnly?: boolean
  disabled?: boolean
}

const TextBoxComponent: FC<TextBoxComponentProps> = (props) => {

  const {
    label,
    colspan = 12,
    errorText,
    value = '',
    onChange,
    type = 'text',
    placeholder,
    readOnly = false,
    disabled = false,
  } = props

  const prevValue = useRef<string | number>(value)

  useEffect(() => {
    prevValue.current = value
  }, [value])

  // Stato locale per gestire la visibilità della password
  const [showPassword, setShowPassword] = useState(false)

  const handleOnChange = (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    if (prevValue.current === e.target.value)
      return

    prevValue.current = e.target.value

    onChange?.(e)
  }

  // Se il type è "textarea", comportamento invariato
  if (type === 'textarea') {
    return (
      <FieldContainer colspan={colspan} label={label} errorText={errorText} disabled={disabled} readOnly={readOnly}>
        <textarea
          value={value}
          onChange={handleOnChange}
          placeholder={placeholder}
          className={getInputClasses({ errorText, disabled, readOnly })}
          readOnly={readOnly}
          disabled={disabled}
        />
      </FieldContainer>
    )
  }

  // Verifica se il valore non è vuoto (per tipo "password" useremo questa condizione)
  const hasContent = String(value).length > 0

  return (
    <FieldContainer colspan={colspan} label={label} errorText={errorText} disabled={disabled} readOnly={readOnly}>
      {type === 'password' ? (
        // Wrapper che contiene input e bottone show/hide, ma bottone solo se c'è contenuto
        <div style={relativeStyle}>
          <input
            type={showPassword ? 'text' : 'password'}
            value={value}
            onChange={handleOnChange}
            placeholder={placeholder}
            className={getInputClasses({ errorText, disabled, readOnly })}
            style={editorPasswordInputPadStyle}
            readOnly={readOnly}
            disabled={disabled}
          />
          {hasContent && (
            <button
              type={'button'}
              onClick={() => setShowPassword(prev => !prev)}
              className={'text-gray-600'}
              style={editorPasswordToggleStyle}
              tabIndex={-1}
            >
              {showPassword ? <Eye /> : <EyeOff />}
            </button>
          )}
        </div>
      ) : (
        // Input normale per tutti gli altri tipi (text, number, email, time)
        <input
          type={type}
          value={value}
          onChange={handleOnChange}
          placeholder={placeholder}
          className={getInputClasses({ errorText, disabled, readOnly })}
          readOnly={readOnly}
          disabled={disabled}
        />
      )}
    </FieldContainer>
  )
}

export { TextBoxComponent }
