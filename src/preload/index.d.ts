import type { PickResult } from '../shared/types'

export interface PhotoVaultApi {
  pickImages: () => Promise<PickResult>
}

declare global {
  interface Window {
    api: PhotoVaultApi
  }
}

/* 
First-principles TS note:- Adding an import at the top turns a .d.ts file into a module, so declare global { ... } tells TypeScript: "merge this api property into the global Window interface everywhere in the renderer."
*/
