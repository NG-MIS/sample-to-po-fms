import { useRef } from 'react'
import { isTouchDevice } from '../lib/screen.js'

// "Take photo": opens the camera of a phone or tablet straight away, beside the button that
// chooses a picture from the files. It hands the photo to the same `onChange` as the file
// box, so the photo goes through the picture editor and compression like any other picture.
// It is shown only on a touch device; a computer has no camera worth opening this way.
export default function CameraButton({ onChange, disabled = false, className = 'btn', children = 'Take photo' }) {
  const inputRef = useRef(null)
  if (!isTouchDevice) return null
  return (
    <>
      <input ref={inputRef} type="file" accept="image/*" capture="environment" hidden onChange={onChange} data-camera-input />
      <button type="button" className={className} disabled={disabled} onClick={() => inputRef.current?.click()} data-camera-button>
        {children}
      </button>
    </>
  )
}
