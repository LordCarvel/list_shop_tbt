import { useState } from 'react'
import { findProfileByPin } from './profiles'

const PIN_LENGTH = 4

export default function PinPage({ onUnlock }) {
  const [pin, setPin] = useState('')
  const [error, setError] = useState('')

  function handleChange(event) {
    const nextPin = event.target.value.replace(/\D/g, '').slice(0, PIN_LENGTH)

    if (nextPin.length < PIN_LENGTH) {
      setPin(nextPin)
      setError('')
      return
    }

    const profile = findProfileByPin(nextPin)

    if (profile) {
      onUnlock(profile)
      return
    }

    setPin('')
    setError('PIN incorreto. Tente novamente.')
  }

  return (
    <main className="pin-shell">
      <section className="pin-card">
        <p className="eyebrow">Lista de compras</p>
        <h1>Digite o PIN</h1>
        <p className="topbar-note">Cada loja tem o seu PIN e a sua lista.</p>

        <input
          type="password"
          inputMode="numeric"
          autoComplete="one-time-code"
          aria-label="PIN de 4 numeros"
          aria-describedby="pin-error"
          aria-invalid={Boolean(error)}
          className="pin-input"
          placeholder="0000"
          value={pin}
          onChange={handleChange}
          autoFocus
        />

        <p id="pin-error" className="pin-error" role="alert">
          {error}
        </p>
      </section>
    </main>
  )
}
