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

describe('interactive academic dashboard', () => {
  async function signInDemo(path = '/') {
    const user = open(path)
    await user.click(screen.getByRole('button', { name: 'Fill demo credentials' }))
    await user.click(screen.getByRole('button', { name: 'Sign in' }))
    return user
  }
  it('updates scores when a parent switches assessment', async () => {
    const user = await signInDemo()
    await user.selectOptions(screen.getByLabelText('Assessment'), 'quarterly')
    expect(screen.getByText('76%', { selector: '[data-testid="overall-score"]' })).toBeVisible()
    expect(screen.getByText('55/100')).toBeVisible()
  })
  it('opens a subject breakdown and compares previous marks', async () => {
    const user = await signInDemo()
    await user.click(screen.getByRole('button', { name: /Mathematics/ }))
    expect(screen.getByRole('heading', { name: 'Mathematics details' })).toBeVisible()
    expect(screen.getByText('55/100', { selector: '[data-testid="previous-score"]' })).toBeVisible()
    expect(screen.getByText('+10 pp')).toBeVisible()
  })
  it('filters the admin assessment list by class', async () => {
    const user = await signInDemo('/login/admin')
    await user.selectOptions(screen.getByLabelText('Class filter'), '7')
    expect(screen.getByText('Class 7', { selector: 'td' })).toBeVisible()
    expect(screen.queryByText('Class 6', { selector: 'td' })).not.toBeInTheDocument()
  })
})

it('selects an assessment directly from the chart and updates the dropdown', async () => {
  const user = open()
  await user.click(screen.getByRole('button', { name: 'Fill demo credentials' }))
  await user.click(screen.getByRole('button', { name: 'Sign in' }))
  await user.click(screen.getByRole('button', { name: 'Unit test: 70%' }))
  expect(screen.getByLabelText('Assessment')).toHaveValue('unit')
  expect(screen.getByTestId('overall-score')).toHaveTextContent('70%')
})

it('allows a user to toggle password visibility without losing the typed value', async () => {
  const user = open()
  await user.click(screen.getByRole('button', { name: 'Fill demo credentials' }))
  const password = screen.getByLabelText('Password')
  await user.click(screen.getByRole('button', { name: 'Show password' }))
  expect(password).toHaveAttribute('type', 'text')
  expect(password).toHaveValue('demo-only')
  await user.click(screen.getByRole('button', { name: 'Hide password' }))
  expect(password).toHaveAttribute('type', 'password')
})

describe('end-to-end demo portal flow',()=>{
  it('saves a draft and publishes it to linked parent results',async()=>{
    const user=open('/login/admin')
    await user.click(screen.getByRole('button',{name:'Fill demo credentials'}))
    await user.click(screen.getByRole('button',{name:'Sign in'}))
    await user.click(screen.getByRole('link',{name:'Import & publish'}))
    await user.click(screen.getByRole('button',{name:'Try error sample'}))
    expect(screen.getByRole('button',{name:'Save draft'})).toBeDisabled()
    await user.click(screen.getByRole('button',{name:'Load valid sample'}))
    await user.click(screen.getByRole('button',{name:'Save draft'}))
    expect(screen.getByText('Draft',{selector:'span'})).toBeVisible()
    await user.click(screen.getByRole('button',{name:'Publish'}))
    await user.click(screen.getByRole('button',{name:'Confirm publish'}))
    expect(screen.getByText('Published',{selector:'span'})).toBeVisible()
    await user.click(screen.getByRole('button',{name:'Sign out'}))
    await user.click(screen.getByRole('link',{name:'Parent'}))
    await user.click(screen.getByRole('button',{name:'Fill demo credentials'}))
    await user.click(screen.getByRole('button',{name:'Sign in'}))
    expect(screen.getByTestId('overall-score')).toHaveTextContent('84%')
    expect(screen.getByText('80/100')).toBeVisible()
    await user.selectOptions(screen.getByLabelText('Select child'),'A002')
    expect(screen.getByTestId('overall-score')).toHaveTextContent('89%')
    expect(screen.queryByRole('option',{name:'Demo student C'})).not.toBeInTheDocument()
  })
  it('creates and searches a synthetic student',async()=>{
    const user=open('/login/admin')
    await user.click(screen.getByRole('button',{name:'Fill demo credentials'}))
    await user.click(screen.getByRole('button',{name:'Sign in'}))
    await user.click(screen.getByRole('link',{name:'Students'}))
    await user.click(screen.getByRole('button',{name:'Add student'}))
    await user.type(screen.getByLabelText('Student ID'),'TEST01')
    await user.type(screen.getByLabelText('Student name'),'Demo New')
    await user.click(screen.getByRole('button',{name:'Save student'}))
    await user.type(screen.getByLabelText('Search students'),'TEST01')
    expect(screen.getByText('Demo New')).toBeVisible()
    expect(screen.queryByText('Demo student A')).not.toBeInTheDocument()
  })
})

it('creates an EMIS-only LKG record and finds it by EMIS',async()=>{
 const user=open('/login/admin')
 await user.click(screen.getByRole('button',{name:'Fill demo credentials'}))
 await user.click(screen.getByRole('button',{name:'Sign in'}))
 await user.click(screen.getByRole('link',{name:'Students'}))
 await user.click(screen.getByRole('button',{name:'Add student'}))
 await user.type(screen.getByLabelText('EMIS'),'001789')
 await user.type(screen.getByLabelText('Student name'),'Anu')
 await user.click(screen.getByRole('button',{name:'Save student'}))
 await user.type(screen.getByLabelText('Search students'),'001789')
 expect(screen.getByText('Anu')).toBeVisible()
 expect(screen.getByRole('cell',{name:'LKG'})).toBeVisible()
})
