// Development-only doors stay closed in the Worker, including during local tests.
interface ImportMeta {
  readonly env?: { readonly DEV?: boolean }
}
