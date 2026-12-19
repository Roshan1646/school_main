import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { App } from './App'

function open(path = '/') {
  render(<MemoryRouter initialEntries={[path]}><App /></MemoryRouter>)
  return userEvent.setup()
}

describe('School Connect demo', () => {
  it('opens the parent login and switches language', async () => {
    const user = open()
    expect(screen.getByRole('heading', { name: 'Parent sign in' })).toBeVisible()
    await user.click(screen.getByRole('button', { name: 'தமிழ்' }))
    expect(screen.getByRole('heading', { name: 'பெற்றோர் உள்நுழைவு' })).toBeVisible()
  })
  it('shows an error for invalid credentials without entering the portal', async () => {
    const user = open('/login/parent')
    await user.type(screen.getByLabelText('Login ID'), 'wrong')
    await user.type(screen.getByLabelText('Password'), 'wrong')
    await user.click(screen.getByRole('button', { name: 'Sign in' }))
    expect(screen.getByRole('alert')).toHaveTextContent('Incorrect demo credentials')
    expect(screen.queryByRole('heading', { name: 'Academic progress' })).not.toBeInTheDocument()
  })
  it('allows demo parent to view academic progress and sign out', async () => {
    const user = open()
    await user.click(screen.getByRole('button', { name: 'Fill demo credentials' }))
    await user.click(screen.getByRole('button', { name: 'Sign in' }))
    expect(screen.getByRole('heading', { name: 'Academic progress' })).toBeVisible()
    expect(screen.getByText('84%')).toBeVisible()
    await user.click(screen.getByRole('button', { name: 'Sign out' }))
    expect(screen.getByRole('heading', { name: 'Parent sign in' })).toBeVisible()
  })
  it('opens admin login and enters the admin demo workspace', async () => {
    const user = open()
    await user.click(screen.getByRole('link', { name: 'School admin' }))
    expect(screen.getByRole('heading', { name: 'Admin sign in' })).toBeVisible()
    await user.click(screen.getByRole('button', { name: 'Fill demo credentials' }))
    await user.click(screen.getByRole('button', { name: 'Sign in' }))
    expect(screen.getByRole('heading', { name: 'School overview' })).toBeVisible()
  })
  it('redirects an unauthenticated visitor away from an admin route', async () => {
    open('/admin')
    expect(await screen.findByRole('heading', { name: 'Admin sign in' })).toBeVisible()
  })
  it('prevents a parent demo account from signing into admin', async () => {
    const user = open('/login/admin')
    await user.type(screen.getByLabelText('Login ID'), 'parent-demo')
    await user.type(screen.getByLabelText('Password'), 'demo-only')
    await user.click(screen.getByRole('button', { name: 'Sign in' }))
    expect(screen.getByRole('alert')).toBeVisible()
  })
  it('retains the chosen language when changing roles', async () => {
    const user = open()
    await user.click(screen.getByRole('button', { name: 'தமிழ்' }))
    await user.click(screen.getByRole('link', { name: 'பள்ளி நிர்வாகி' }))
    expect(screen.getByRole('heading', { name: 'நிர்வாகி உள்நுழைவு' })).toBeVisible()
  })
})
