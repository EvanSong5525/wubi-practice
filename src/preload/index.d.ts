import type { Api, Wubi } from './index'

declare global {
  interface Window {
    api: Api
    wubi: Wubi
  }
}
