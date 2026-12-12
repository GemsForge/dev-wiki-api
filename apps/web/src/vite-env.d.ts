/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Overrides where the Dev Wiki reads the GemsForge Studio theme (#99); defaults to the live portfolio. */
  readonly VITE_SITE_THEME_URL?: string;
}
