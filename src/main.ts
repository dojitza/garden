import './style.css'

import { startBrowserApp } from './browser/app.ts'

const root = document.querySelector<HTMLElement>('#app')

if (!root) {
  throw new Error('Missing #app root element.')
}

startBrowserApp(root)
