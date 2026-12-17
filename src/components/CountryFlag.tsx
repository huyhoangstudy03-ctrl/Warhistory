import * as Flags3x2 from 'country-flag-icons/react/3x2';
import React from 'react';

interface CountryFlagProps {
  iso2: string;
  className?: string;
  title?: string;
}

const FLAG_MAP = Flags3x2 as unknown as Record<
  string,
  React.ComponentType<React.SVGProps<SVGSVGElement>>
>;

export const CountryFlag: React.FC<CountryFlagProps> = ({
  iso2,
  className = 'w-6 h-4 rounded-[2px] shadow-xs shrink-0',
  title,
}) => {
  const code = iso2?.toUpperCase();
  const FlagComp = FLAG_MAP[code] || FLAG_MAP['UN'];

  if (FlagComp) {
    return (
      <FlagComp
        className={className}
        aria-label={title || code}
        role="img"
      />
    );
  }

  return (
    <svg
      viewBox="0 0 24 16"
      className={className}
      aria-label={title || code}
      role="img"
    >
      <rect width="24" height="16" rx="1.5" fill="#1E3A5F" />
      <circle cx="12" cy="8" r="4.5" fill="none" stroke="#D4AF37" strokeWidth="1.2" />
      <line x1="7.5" y1="8" x2="16.5" y2="8" stroke="#D4AF37" strokeWidth="0.9" />
      <ellipse cx="12" cy="8" rx="2.2" ry="4.5" fill="none" stroke="#D4AF37" strokeWidth="0.9" />
    </svg>
  );
};
