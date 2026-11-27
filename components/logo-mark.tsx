/** 형광펜이 그어진 종이 한 장. app/icon.svg와 같은 그림이다. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" className={className}>
      <rect x="5" y="3" width="22" height="26" rx="3" fill="var(--panel)" stroke="currentColor" strokeWidth="2" />
      <rect x="9" y="9" width="14" height="5" rx="1" fill="var(--hl)" />
      <path d="M10 11.5h12M10 18.5h12M10 23.5h8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}
