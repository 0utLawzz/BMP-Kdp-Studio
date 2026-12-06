import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import App from './App'

describe('studio foundation shell', () => {
  it('shows the pending setup state without exposing prior book data', () => {
    render(<App />)

    expect(screen.getByRole('heading', { name: 'Your studio starts here.' })).toBeTruthy()
    expect(screen.getByText('Authentication setup pending')).toBeTruthy()
    expect(screen.getByText('No previous book records have been imported.')).toBeTruthy()
  })
})
