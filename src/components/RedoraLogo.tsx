interface RedoraLogoProps {
  size?: number;
  className?: string;
}

export function RedoraLogo({ size = 28, className = '' }: RedoraLogoProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="REDORA logo"
    >
      <rect x="2" y="2" width="36" height="36" rx="10" fill="var(--bg-elevated)" stroke="var(--border-strong)" strokeWidth="1.5" />
      <rect x="7.5" y="13.5" width="25" height="13" rx="6.5" fill="var(--bg-island)" stroke="var(--accent)" strokeWidth="2" />
      <circle cx="15" cy="20" r="3" fill="var(--accent)" />
      <rect x="21" y="18.25" width="7" height="3.5" rx="1.75" fill="var(--text-primary)" fillOpacity="0.88" />
    </svg>
  );
}

