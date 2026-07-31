import { render } from '@testing-library/react'
import { Provider } from 'react-redux'
import { MemoryRouter } from 'react-router-dom'
import { describe, it, expect } from 'vitest'

import App from './App'
import { Store} from './states/store'  // ← adjust to your actual store path

describe('App', () => {
  it('renders without crashing', () => {
    render(
      <Provider store={Store}>
        <MemoryRouter>
          <App />
        </MemoryRouter>
      </Provider>
    )
    expect(document.body).toBeTruthy()
  })
})