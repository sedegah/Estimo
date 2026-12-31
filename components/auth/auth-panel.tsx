/** Navy brand panel used by the sign-in and create-account screens. */

export function AuthPanel({ tagline }: { tagline: string }) {
  return (
    <aside className="auth-aside">
      <a href="/" className="auth-brand" aria-label="ESTIMO home">
        <img src="/brand/estimo-logo-horizontal-dark.svg" alt="ESTIMO" height={32} />
      </a>

      <svg className="auth-art" viewBox="0 0 400 300" aria-hidden="true">
        <path d="M245 15 86 169h92l-58 116 191-168h-92z" fill="#FFC400" />
      </svg>

      <p className="auth-tagline">{tagline}</p>
    </aside>
  );
}
