import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, MemoryRouter } from 'react-router-dom'
import { App } from './App'
import './styles.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {import.meta.env.MODE==='demo'
      ? <MemoryRouter initialEntries={['/login/parent']}><App parentTrial/></MemoryRouter>
      : <BrowserRouter><App /></BrowserRouter>}
  </StrictMode>,
)
