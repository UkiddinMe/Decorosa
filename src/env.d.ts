/// <reference types="astro/client" />

interface ImportMetaEnv {
  /** Mail-relay URL the mail forms POST to. Unset → they fall back to `mailto:`. */
  readonly PUBLIC_CONTACT_ENDPOINT?: string;
}
