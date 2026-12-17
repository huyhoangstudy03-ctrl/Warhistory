import React from 'react';

export const ResearchIcon: React.FC<{ className?: string }> = ({ className = 'w-7 h-7' }) => (
  <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
    <rect x="6" y="4" width="16" height="22" rx="2" fill="#173154" stroke="#E7C66D" strokeWidth="1.5" />
    <path d="M10 10H15M10 14H14M10 18H13" stroke="#93C5FD" strokeWidth="1.5" strokeLinecap="round" />
    <path d="M11 8L13 13H9L11 8Z" fill="#60A5FA" stroke="#E7C66D" strokeWidth="1.1" />
    <circle cx="20.5" cy="19.5" r="5" fill="#0F213B" stroke="#E7C66D" strokeWidth="1.6" />
    <path d="M24 23L27.5 26.5" stroke="#E7C66D" strokeWidth="2.2" strokeLinecap="round" />
    <path d="M18.5 20.5L19.8 18.8L21 19.8L22.5 17.8" stroke="#6EE7B7" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const CooperationIcon: React.FC<{ className?: string }> = ({ className = 'w-7 h-7' }) => (
  <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
    <path d="M4 13L9 9L14 13L10 18L4 13Z" fill="#E8C28B" stroke="#E7C66D" strokeWidth="1.3" strokeLinejoin="round" />
    <path d="M28 13L23 9L18 13L22 18L28 13Z" fill="#D4A373" stroke="#E7C66D" strokeWidth="1.3" strokeLinejoin="round" />
    <path
      d="M10 17L14.5 21.5C15.3 22.3 16.7 22.3 17.5 21.5L22 17L17.5 12.5C16.7 11.8 15.3 11.8 14.5 12.5L10 17Z"
      fill="#F3D19C"
      stroke="#E7C66D"
      strokeWidth="1.4"
    />
    <path d="M13 19.5L15 21.5M15.5 18L17.5 20M18 16.5L19.8 18.3" stroke="#8C5A2B" strokeWidth="1.2" strokeLinecap="round" />
  </svg>
);

export const TaxIcon: React.FC<{ className?: string }> = ({ className = 'w-7 h-7' }) => (
  <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
    <path d="M7 5H21V25H7V5Z" fill="#173154" stroke="#E7C66D" strokeWidth="1.5" strokeLinejoin="round" />
    <text x="14" y="12.5" textAnchor="middle" fill="#FDE68A" fontSize="5.8" fontWeight="bold" fontFamily="sans-serif">
      TAX
    </text>
    <path d="M10 16H17M10 19.5H15" stroke="#93C5FD" strokeWidth="1.4" strokeLinecap="round" />
    <circle cx="22" cy="21" r="5.5" fill="#0F213B" stroke="#E7C66D" strokeWidth="1.5" />
    <path d="M19.8 23.2L24.2 18.8" stroke="#FDE68A" strokeWidth="1.4" strokeLinecap="round" />
    <circle cx="20.1" cy="19.1" r="0.9" fill="#FDE68A" />
    <circle cx="23.9" cy="22.9" r="0.9" fill="#FDE68A" />
  </svg>
);

export const GdpIcon: React.FC<{ className?: string }> = ({ className = 'w-7 h-7' }) => (
  <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
    <rect x="5" y="18" width="3.8" height="8" rx="0.8" fill="#60A5FA" />
    <rect x="10.5" y="14" width="3.8" height="12" rx="0.8" fill="#34D399" />
    <rect x="16" y="10" width="3.8" height="16" rx="0.8" fill="#FBBF24" />
    <path d="M5.5 14L12 9L16 11.5L24.5 5.5" stroke="#FDE68A" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M21 5.5H25V9.5" stroke="#FDE68A" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    <circle cx="23" cy="21.5" r="5" fill="#173154" stroke="#E7C66D" strokeWidth="1.3" />
    <ellipse cx="23" cy="21.5" rx="2.3" ry="5" stroke="#93C5FD" strokeWidth="1" />
    <line x1="18" y1="21.5" x2="28" y2="21.5" stroke="#93C5FD" strokeWidth="1" />
  </svg>
);

export const NewsIcon: React.FC<{ className?: string }> = ({ className = 'w-7 h-7' }) => (
  <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
    <rect x="5" y="6" width="19" height="20" rx="2" fill="#F8FAFC" stroke="#E7C66D" strokeWidth="1.5" />
    <path d="M24 10H27V23.5C27 24.9 25.9 26 24.5 26H22" stroke="#E7C66D" strokeWidth="1.5" strokeLinecap="round" />
    <rect x="7.5" y="8.5" width="14" height="4.5" rx="0.8" fill="#0D1D34" />
    <text x="14.5" y="12" textAnchor="middle" fill="#FDE68A" fontSize="4.5" fontWeight="bold" fontFamily="sans-serif">
      NEWS
    </text>
    <rect x="7.5" y="15" width="6" height="5" rx="0.6" fill="#3B82F6" />
    <path d="M15.5 15.8H21.5M15.5 18.8H21.5M7.5 22.5H21.5" stroke="#334155" strokeWidth="1.4" strokeLinecap="round" />
  </svg>
);

export const IntlOrgIcon: React.FC<{ className?: string }> = ({ className = 'w-7 h-7' }) => (
  <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
    <path d="M9.5 24C6.5 21 5.5 16.5 6.8 11.8C7.4 9.6 8.8 8 10.5 7" stroke="#E7C66D" strokeWidth="1.7" strokeLinecap="round" />
    <path d="M22.5 24C25.5 21 26.5 16.5 25.2 11.8C24.6 9.6 23.2 8 21.5 7" stroke="#E7C66D" strokeWidth="1.7" strokeLinecap="round" />
    <circle cx="16" cy="14.5" r="6.2" fill="#173154" stroke="#60A5FA" strokeWidth="1.3" />
    <path d="M11.5 13H20.5M12.5 10.8L16 8.5L19.5 10.8" stroke="#FDE68A" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M13 13V18.5M16 13V18.5M19 13V18.5M11.5 18.8H20.5" stroke="#FDE68A" strokeWidth="1.4" strokeLinecap="round" />
    <path d="M12.5 25.5C14.5 26.5 17.5 26.5 19.5 25.5" stroke="#E7C66D" strokeWidth="1.6" strokeLinecap="round" />
  </svg>
);

export const NegotiationIcon: React.FC<{ className?: string }> = ({ className = 'w-7 h-7' }) => (
  <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
    <rect x="11" y="5" width="10" height="6.5" rx="2.5" fill="#FDE68A" />
    <path d="M14 11.5L16 14L17.5 11.5" fill="#FDE68A" />
    <circle cx="8.5" cy="14" r="2.6" fill="#E7C66D" />
    <path d="M5 24V19.5C5 18.1 6.1 17 7.5 17H9.8L12.2 21V24" stroke="#E7C66D" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    <circle cx="23.5" cy="14" r="2.6" fill="#E7C66D" />
    <path d="M27 24V19.5C27 18.1 25.9 17 24.5 17H22.2L19.8 21V24" stroke="#E7C66D" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M11 21H21M16 21V26" stroke="#93C5FD" strokeWidth="1.8" strokeLinecap="round" />
  </svg>
);

export const SettingsGearIcon: React.FC<{ className?: string }> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M12 15.2A3.2 3.2 0 1 0 12 8.8A3.2 3.2 0 1 0 12 15.2Z"
      stroke="currentColor"
      strokeWidth="1.8"
    />
    <path
      d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.85 1 1.51 1H21a2 2 0 0 1 0 4h-.09c-.66 0-1.25.4-1.51 1Z"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const MoneyIcon: React.FC<{ className?: string }> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 28 28" fill="none" className={className} aria-hidden="true">
    <circle cx="14" cy="14" r="11" fill="#F5B942" stroke="#FDE68A" strokeWidth="1.6" />
    <circle cx="14" cy="14" r="8.2" fill="#D99B26" />
    <text
      x="14"
      y="18.2"
      textAnchor="middle"
      fill="#FFFBEB"
      fontSize="12.5"
      fontWeight="900"
      fontFamily="system-ui, sans-serif"
    >
      $
    </text>
  </svg>
);

export const DailyIncomeIcon: React.FC<{ className?: string }> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 28 28" fill="none" className={className} aria-hidden="true">
    <rect x="4" y="6" width="16" height="16" rx="2.5" fill="#173154" stroke="#E7C66D" strokeWidth="1.5" />
    <path d="M4 11H20M8.5 4V7.5M15.5 4V7.5" stroke="#E7C66D" strokeWidth="1.6" strokeLinecap="round" />
    <rect x="7.5" y="13.5" width="3" height="2.5" rx="0.5" fill="#6EE7B7" />
    <rect x="12" y="13.5" width="3" height="2.5" rx="0.5" fill="#6EE7B7" />
    <rect x="7.5" y="17.5" width="3" height="2.5" rx="0.5" fill="#93C5FD" />
    <circle cx="20.5" cy="19.5" r="5.2" fill="#0F213B" stroke="#F5B942" strokeWidth="1.5" />
    <path d="M20.5 17V19.7L22.3 20.8" stroke="#FDE68A" strokeWidth="1.5" strokeLinecap="round" />
  </svg>
);

export const ResourcesIcon: React.FC<{ className?: string }> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 28 28" fill="none" className={className} aria-hidden="true">
    <path d="M4 22V12L10 15V12L16 15V10H23V22H4Z" fill="#CBD5E1" stroke="#E7C66D" strokeWidth="1.4" strokeLinejoin="round" />
    <path d="M18.5 10V5.5H21.5V10" fill="#94A3B8" stroke="#E7C66D" strokeWidth="1.3" />
    <path d="M18.5 4C19.5 2.5 22 2.5 23 4" stroke="#FDE68A" strokeWidth="1.2" strokeLinecap="round" />
    <rect x="6" y="17" width="4.5" height="4.5" rx="0.6" fill="#F5B942" stroke="#0D1D34" strokeWidth="0.9" />
    <rect x="11.5" y="17" width="4.5" height="4.5" rx="0.6" fill="#60A5FA" stroke="#0D1D34" strokeWidth="0.9" />
  </svg>
);

export const PopulationIcon: React.FC<{ className?: string }> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 28 28" fill="none" className={className} aria-hidden="true">
    <circle cx="14" cy="9.2" r="3.4" fill="#F5C96B" stroke="#FFFBEB" strokeWidth="0.9" />
    <path d="M8.4 22.5V19C8.4 16.5 10.9 14.8 14 14.8C17.1 14.8 19.6 16.5 19.6 19V22.5H8.4Z" fill="#E7B34C" stroke="#FFFBEB" strokeWidth="0.9" strokeLinejoin="round" />
    <circle cx="7.4" cy="11.8" r="2.3" fill="#D4A353" />
    <path d="M3.5 21.8V19.4C3.5 17.6 5.1 16.3 7.2 16.3H8.5" stroke="#D4A353" strokeWidth="2.2" strokeLinecap="round" />
    <circle cx="20.6" cy="11.8" r="2.3" fill="#D4A353" />
    <path d="M24.5 21.8V19.4C24.5 17.6 22.9 16.3 20.8 16.3H19.5" stroke="#D4A353" strokeWidth="2.2" strokeLinecap="round" />
  </svg>
);

export const SecurityCouncilIcon: React.FC<{ className?: string }> = ({ className = 'w-7 h-7' }) => (
  <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
    <path d="M8.5 24.5C5.2 21.3 4.3 16.3 5.8 11.4C6.6 8.9 8.2 7.2 10.1 6.1" stroke="#E7C66D" strokeWidth="1.7" strokeLinecap="round" />
    <path d="M23.5 24.5C26.8 21.3 27.7 16.3 26.2 11.4C25.4 8.9 23.8 7.2 21.9 6.1" stroke="#E7C66D" strokeWidth="1.7" strokeLinecap="round" />
    <circle cx="16" cy="14.5" r="7" fill="#17355E" stroke="#60A5FA" strokeWidth="1.4" />
    <ellipse cx="16" cy="14.5" rx="3.4" ry="7" stroke="#93C5FD" strokeWidth="1.1" />
    <path d="M9.3 14.5H22.7M10.5 10.7H21.5M10.5 18.3H21.5" stroke="#93C5FD" strokeWidth="1.1" />
    <circle cx="16" cy="14.5" r="2.2" fill="#FDE68A" />
    <path d="M12.2 26C14.5 27.1 17.5 27.1 19.8 26" stroke="#E7C66D" strokeWidth="1.7" strokeLinecap="round" />
  </svg>
);

export const MapPinHomeIcon: React.FC<{ className?: string }> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 28 28" fill="none" className={className} aria-hidden="true">
    <ellipse cx="14" cy="22.8" rx="7.2" ry="2.2" stroke="#E7C66D" strokeWidth="1.5" fill="#173154" />
    <path
      d="M14 4.2C9.8 4.2 6.6 7.4 6.6 11.5C6.6 16.4 14 22.2 14 22.2C14 22.2 21.4 16.4 21.4 11.5C21.4 7.4 18.2 4.2 14 4.2Z"
      fill="#F3D19C"
      stroke="#E7C66D"
      strokeWidth="1.5"
      strokeLinejoin="round"
    />
    <circle cx="14" cy="11.4" r="3" fill="#0D1D34" stroke="#E7C66D" strokeWidth="1.1" />
  </svg>
);

export const MilitaryPowerHudIcon: React.FC<{
  formattedPower: string;
  className?: string;
}> = ({ formattedPower, className = 'w-8 h-8' }) => {
  const fontSize = formattedPower.length >= 6 ? '5.1' : '6.1';
  return (
    <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
      {/* Shield behind crossed swords */}
      <path
        d="M16 4.2L22.2 6.6V12.5C22.2 16.6 19.6 19.8 16 21.3C12.4 19.8 9.8 16.6 9.8 12.5V6.6L16 4.2Z"
        fill="#173154"
        stroke="#E7C66D"
        strokeWidth="1.3"
        strokeLinejoin="round"
      />
      <path
        d="M16 6.4L19.9 7.9V12.3C19.9 15.1 18.2 17.5 16 18.7C13.8 17.5 12.1 15.1 12.1 12.3V7.9L16 6.4Z"
        fill="#244B7D"
      />
      {/* Crossed Swords */}
      <path d="M7.2 5.2L22.5 19.2" stroke="#E2E8F0" strokeWidth="2.1" strokeLinecap="round" />
      <path d="M24.8 5.2L9.5 19.2" stroke="#F8FAFC" strokeWidth="2.1" strokeLinecap="round" />
      {/* Hilts & Pommels */}
      <path d="M21 15.8L18.4 18.5" stroke="#E7C66D" strokeWidth="1.7" strokeLinecap="round" />
      <path d="M11 15.8L13.6 18.5" stroke="#E7C66D" strokeWidth="1.7" strokeLinecap="round" />
      <path d="M22.5 19.2L24.6 21.1" stroke="#F59E0B" strokeWidth="1.9" strokeLinecap="round" />
      <path d="M9.5 19.2L7.4 21.1" stroke="#F59E0B" strokeWidth="1.9" strokeLinecap="round" />
      {/* Bottom Star + K/M/B Power Badge */}
      <polygon
        points="5.2,23.6 6.1,25.5 8.1,25.7 6.6,27.1 7,29.1 5.2,28.1 3.4,29.1 3.8,27.1 2.3,25.7 4.3,25.5"
        fill="#F5B942"
      />
      <text
        x="19.2"
        y="28.6"
        textAnchor="middle"
        fill="#FDE68A"
        fontSize={fontSize}
        fontWeight="900"
        fontFamily="system-ui, sans-serif"
      >
        {formattedPower}
      </text>
    </svg>
  );
};


