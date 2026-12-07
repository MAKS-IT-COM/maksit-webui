import type { CSSProperties } from 'react'

/**
 * Layout-critical positioning owned by the library (inline), so host apps do not
 * need to scan package Tailwind for overlay / absolute slot utilities.
 */

export const relativeStyle: CSSProperties = {
  position: 'relative',
}

export const fixedFillStyle: CSSProperties = {
  position: 'fixed',
  inset: 0,
}

export const absoluteFillStyle: CSSProperties = {
  position: 'absolute',
  inset: 0,
}

/** Trailing icon slot inside single-line editor controls. */
export const editorTrailingActionsStyle: CSSProperties = {
  position: 'absolute',
  top: 0,
  bottom: 0,
  right: '0.5rem',
  display: 'flex',
  alignItems: 'center',
  gap: '0.25rem',
  pointerEvents: 'auto',
}

/** Password reveal button: full-height right edge. */
export const editorPasswordToggleStyle: CSSProperties = {
  position: 'absolute',
  top: 0,
  bottom: 0,
  right: 0,
  paddingRight: '0.75rem',
  display: 'flex',
  alignItems: 'center',
}

export const editorPasswordInputPadStyle: CSSProperties = {
  paddingRight: '2.5rem',
}

export const selectDropdownStyle: CSSProperties = {
  position: 'absolute',
  left: 0,
  right: 0,
  marginTop: '0.25rem',
  width: '100%',
  zIndex: 10,
}

export const datePickerDropdownStyle: CSSProperties = {
  position: 'absolute',
  left: 0,
  top: '100%',
  marginTop: '0.25rem',
  width: '18rem',
  minWidth: 0,
  zIndex: 10,
}

export const modalRootStyle: CSSProperties = {
  position: 'fixed',
  inset: 0,
  zIndex: 50,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  padding: '1rem',
}

export const modalPanelStyle: CSSProperties = {
  position: 'relative',
  zIndex: 10,
  width: '100%',
}

export const modalSizeMaxWidth: Record<'sm' | 'md' | 'lg', string> = {
  sm: '24rem',
  md: '32rem',
  lg: '42rem',
}

export const offcanvasRootStyle = (open: boolean): CSSProperties => ({
  position: 'fixed',
  inset: 0,
  height: '100vh',
  width: '100vw',
  zIndex: 40,
  opacity: open ? 1 : 0,
  pointerEvents: open ? 'auto' : 'none',
  transition: 'opacity 300ms ease-in-out',
})

export const loaderOverlayStyle: CSSProperties = {
  position: 'fixed',
  inset: 0,
  zIndex: 50,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
}

export const toastStackStyle: CSSProperties = {
  position: 'fixed',
  bottom: '4rem',
  right: '1rem',
  zIndex: 50,
  display: 'flex',
  flexDirection: 'column',
  gap: '0.5rem',
}

export const toastCloseStyle: CSSProperties = {
  position: 'absolute',
  top: '0.5rem',
  right: '0.5rem',
}

export const toastItemStyle: CSSProperties = {
  position: 'relative',
  paddingRight: '2.5rem',
}

export const lightBoxRootStyle: CSSProperties = {
  position: 'fixed',
  inset: 0,
  zIndex: 50,
  display: 'flex',
  flexDirection: 'column',
}

export const lightBoxNavButtonStyle = (side: 'left' | 'right'): CSSProperties => ({
  position: 'absolute',
  [side]: '0.5rem',
  zIndex: 10,
})

export const cookieBannerStyle: CSSProperties = {
  position: 'fixed',
  bottom: '1rem',
  left: '1rem',
  right: '1rem',
  zIndex: 50,
  marginLeft: 'auto',
  marginRight: 'auto',
  maxWidth: '48rem',
}

export const cookieDismissStyle: CSSProperties = {
  position: 'absolute',
  top: '0.5rem',
  right: '0.5rem',
}

export const floatingCornerStyle: CSSProperties = {
  position: 'fixed',
  bottom: '1.5rem',
  right: '1.5rem',
  zIndex: 40,
}

export const fileUploadPopupLayerStyle: CSSProperties = {
  position: 'fixed',
  zIndex: 50,
}

export const ratingsFillClipStyle: CSSProperties = {
  position: 'absolute',
  left: '0.125rem',
  top: '0.125rem',
  overflow: 'hidden',
  pointerEvents: 'none',
}

export const stickyTableHeadStyle: CSSProperties = {
  position: 'sticky',
  top: 0,
  zIndex: 10,
}
