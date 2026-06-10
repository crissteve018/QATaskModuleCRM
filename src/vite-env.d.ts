/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_SHOW_ISSUE_FIELDS?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

declare module '*.css' {
  const content: string;
  export default content;
}
