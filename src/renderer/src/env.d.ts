/// <reference types="vite/client" />

//it tells the type of my env varibales
interface ImportMetaEnv {
  readonly RENDERER_VITE_SUPABASE_URL?: string
  readonly RENDERER_VITE_SUPABASE_ANON_KEY?: string
}

// it tells the type of import.meta
interface ImportMeta {
  readonly env: ImportMetaEnv
}
