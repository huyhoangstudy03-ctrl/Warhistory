import React, { useState } from 'react';
import { RESEARCH_IMAGE_PATHS, UNIT_IMAGE_PATHS } from '../data/techAndMilitary';

interface TechAndUnitIconProps {
  iconKey: string;
  className?: string;
  alt?: string;
}

const ALL_CARD_IMAGES: Record<string, string> = {
  ...UNIT_IMAGE_PATHS,
  ...RESEARCH_IMAGE_PATHS,
  foot: UNIT_IMAGE_PATHS.infantry,
};

export const GoldCoinIcon: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <defs>
      <radialGradient id="coinGrad" cx="35%" cy="30%" r="70%">
        <stop offset="0%" stopColor="#FEF08A" />
        <stop offset="55%" stopColor="#EAB308" />
        <stop offset="100%" stopColor="#A16207" />
      </radialGradient>
    </defs>
    <circle cx="12" cy="12" r="10" fill="url(#coinGrad)" stroke="#713F12" strokeWidth="1.4" />
    <circle cx="12" cy="12" r="7.2" fill="none" stroke="#FEF9C3" strokeWidth="0.9" strokeOpacity="0.65" />
    <path d="M12 7.2V16.8M14.2 9.4C14.2 8.5 13.2 8 12 8C10.8 8 9.8 8.6 9.8 9.5C9.8 11.4 14.2 11 14.2 13.4C14.2 14.4 13.2 15.1 12 15.1C10.8 15.1 9.8 14.5 9.8 13.6" fill="none" stroke="#713F12" strokeWidth="1.5" strokeLinecap="round" />
  </svg>
);

const FallbackSvg: React.FC<{ iconKey: string; className?: string }> = ({ iconKey, className = 'w-full h-full' }) => {
  const renderArt = () => {
    switch (iconKey) {
      case 'wooden_ship':
        return (
          <>
            <path d="M0 64 Q30 58 60 64 T120 64 V84 H0 Z" fill="#1D4ED8" opacity="0.55" />
            <path d="M22 52 L96 52 L84 68 L32 68 Z" fill="#78350F" stroke="#FDE68A" strokeWidth="1.8" />
            <line x1="58" y1="14" x2="58" y2="52" stroke="#D97706" strokeWidth="3" />
            <path d="M58 16 Q85 26 58 46 Z" fill="#FEF3C7" stroke="#92400E" strokeWidth="1.2" />
            <path d="M55 20 Q36 30 55 46 Z" fill="#FDE68A" stroke="#92400E" strokeWidth="1.2" />
          </>
        );
      case 'ship':
        return (
          <>
            <path d="M0 65 Q30 60 60 65 T120 65 V84 H0 Z" fill="#0284C7" opacity="0.55" />
            <path d="M16 52 L104 52 L92 67 L26 67 Z" fill="#334155" stroke="#94A3B8" strokeWidth="1.8" />
            <rect x="44" y="34" width="30" height="18" fill="#E2E8F0" stroke="#1E293B" strokeWidth="1.2" />
            <rect x="28" y="42" width="14" height="10" fill="#DC2626" />
            <rect x="76" y="40" width="14" height="12" fill="#D97706" />
            <path d="M62 18 L62 34 M62 18 L86 28" stroke="#F59E0B" strokeWidth="2.4" />
          </>
        );
      case 'plane':
        return (
          <>
            <path d="M22 46 L94 38 L104 44 L94 50 L22 50 Z" fill="#CBD5E1" stroke="#334155" strokeWidth="1.5" />
            <path d="M48 42 L68 18 L78 18 L64 42 Z" fill="#94A3B8" stroke="#1E293B" strokeWidth="1.2" />
            <path d="M46 49 L66 70 L76 70 L62 49 Z" fill="#94A3B8" stroke="#1E293B" strokeWidth="1.2" />
            <path d="M22 46 L14 28 L24 28 L30 46 Z" fill="#D97706" />
          </>
        );
      case 'infantry':
        return (
          <>
            <circle cx="42" cy="28" r="9" fill="#4D7C0F" stroke="#D9F99D" strokeWidth="1.2" />
            <rect x="34" y="38" width="16" height="28" rx="3" fill="#3F6212" stroke="#ECFCCB" strokeWidth="1.1" />
            <circle cx="76" cy="30" r="9" fill="#4D7C0F" stroke="#D9F99D" strokeWidth="1.2" />
            <rect x="68" y="40" width="16" height="26" rx="3" fill="#365314" stroke="#ECFCCB" strokeWidth="1.1" />
            <line x1="48" y1="45" x2="64" y2="38" stroke="#FDE68A" strokeWidth="2.5" />
          </>
        );
      case 'tank':
        return (
          <>
            <rect x="20" y="52" width="76" height="16" rx="8" fill="#1E293B" stroke="#94A3B8" strokeWidth="1.8" />
            <path d="M26 52 L34 38 L82 38 L92 52 Z" fill="#4D7C0F" stroke="#D9F99D" strokeWidth="1.4" />
            <rect x="44" y="25" width="30" height="14" rx="4" fill="#3F6212" stroke="#D9F99D" strokeWidth="1.3" />
            <line x1="74" y1="31" x2="108" y2="27" stroke="#CBD5E1" strokeWidth="4" strokeLinecap="round" />
          </>
        );
      case 'fighter_jet':
        return (
          <>
            <path d="M18 48 L106 38 L86 52 L22 52 Z" fill="#64748B" stroke="#E2E8F0" strokeWidth="1.4" />
            <path d="M44 45 L62 14 L74 16 L60 44 Z" fill="#475569" stroke="#CBD5E1" strokeWidth="1.2" />
            <path d="M46 51 L62 72 L72 70 L58 51 Z" fill="#475569" stroke="#CBD5E1" strokeWidth="1.2" />
            <ellipse cx="78" cy="40" rx="10" ry="3.5" fill="#38BDF8" />
          </>
        );
      case 'refinery':
        return (
          <>
            <rect x="0" y="68" width="120" height="16" fill="#0B1320" />
            <rect x="24" y="16" width="18" height="54" rx="4" fill="#CBD5E1" stroke="#475569" strokeWidth="1.5" />
            <rect x="50" y="24" width="16" height="46" rx="4" fill="#94A3B8" stroke="#334155" strokeWidth="1.5" />
            <path d="M76 36 H104 V70 H76 Z" fill="#475569" stroke="#CBD5E1" strokeWidth="1.4" />
            <path d="M42 36 H50 M66 44 H76" stroke="#F59E0B" strokeWidth="3" />
            <circle cx="33" cy="11" r="4.5" fill="#FB923C" />
            <circle cx="33" cy="11" r="2.2" fill="#FEF08A" />
          </>
        );
      case 'steel_frame':
        return (
          <>
            <rect x="20" y="20" width="80" height="44" fill="none" stroke="#94A3B8" strokeWidth="4.5" />
            <line x1="20" y1="20" x2="60" y2="64" stroke="#64748B" strokeWidth="3.2" />
            <line x1="60" y1="20" x2="100" y2="64" stroke="#64748B" strokeWidth="3.2" />
            <line x1="60" y1="20" x2="20" y2="64" stroke="#CBD5E1" strokeWidth="2.5" />
            <line x1="100" y1="20" x2="60" y2="64" stroke="#CBD5E1" strokeWidth="2.5" />
            <circle cx="20" cy="20" r="3" fill="#FDE68A" />
            <circle cx="100" cy="20" r="3" fill="#FDE68A" />
            <circle cx="20" cy="64" r="3" fill="#FDE68A" />
            <circle cx="100" cy="64" r="3" fill="#FDE68A" />
          </>
        );
      case 'plastic':
        return (
          <>
            <rect x="22" y="22" width="28" height="40" rx="6" fill="#38BDF8" stroke="#E0F2FE" strokeWidth="1.5" />
            <circle cx="78" cy="34" r="14" fill="#2DD4BF" stroke="#CCFBF1" strokeWidth="1.5" />
            <polygon points="62,64 78,44 96,64" fill="#FBBF24" stroke="#FEF3C7" strokeWidth="1.4" />
          </>
        );
      case 'gunpowder':
        return (
          <>
            <ellipse cx="44" cy="48" rx="18" ry="22" fill="#78350F" stroke="#F59E0B" strokeWidth="1.8" />
            <line x1="27" y1="42" x2="61" y2="42" stroke="#CBD5E1" strokeWidth="2.5" />
            <line x1="27" y1="54" x2="61" y2="54" stroke="#CBD5E1" strokeWidth="2.5" />
            <path d="M68 62 Q84 42 102 62 Z" fill="#1E293B" stroke="#94A3B8" strokeWidth="1.5" />
            <circle cx="88" cy="27" r="6" fill="#F97316" />
            <circle cx="88" cy="27" r="3" fill="#FEF08A" />
          </>
        );
      case 'heat_shield':
        return (
          <>
            <path d="M26 24 L60 14 L94 24 V48 C94 64 60 74 60 74 C60 74 26 64 26 48 Z" fill="#334155" stroke="#F59E0B" strokeWidth="2.5" />
            <path d="M36 30 L60 22 L84 30" stroke="#F97316" strokeWidth="3" fill="none" />
            <path d="M40 44 L80 44 M44 54 L76 54" stroke="#FB923C" strokeWidth="2.5" />
          </>
        );
      case 'propeller':
        return (
          <>
            <ellipse cx="60" cy="22" rx="9" ry="18" fill="#D97706" stroke="#FEF3C7" strokeWidth="1.4" />
            <ellipse cx="38" cy="54" rx="18" ry="9" transform="rotate(-30 38 54)" fill="#D97706" stroke="#FEF3C7" strokeWidth="1.4" />
            <ellipse cx="82" cy="54" rx="18" ry="9" transform="rotate(30 82 54)" fill="#D97706" stroke="#FEF3C7" strokeWidth="1.4" />
            <circle cx="60" cy="42" r="8" fill="#FDE68A" stroke="#78350F" strokeWidth="1.8" />
          </>
        );
      case 'vehicle_frame':
        return (
          <>
            <rect x="24" y="38" width="72" height="10" rx="3" fill="#64748B" stroke="#CBD5E1" strokeWidth="1.5" />
            <circle cx="34" cy="54" r="11" fill="#0F172A" stroke="#94A3B8" strokeWidth="3" />
            <circle cx="86" cy="54" r="11" fill="#0F172A" stroke="#94A3B8" strokeWidth="3" />
            <path d="M42 38 L52 24 H76 L86 38" fill="none" stroke="#94A3B8" strokeWidth="3" />
          </>
        );
      case 'airframe':
        return (
          <>
            <path d="M18 42 H102" stroke="#CBD5E1" strokeWidth="5" strokeLinecap="round" />
            <path d="M46 42 L62 16 M46 42 L62 68" stroke="#38BDF8" strokeWidth="4" strokeLinecap="round" />
            <path d="M22 42 L14 26" stroke="#F59E0B" strokeWidth="3.5" strokeLinecap="round" />
          </>
        );
      case 'jet_engine':
        return (
          <>
            <rect x="26" y="28" width="56" height="28" rx="10" fill="#475569" stroke="#CBD5E1" strokeWidth="1.8" />
            <ellipse cx="28" cy="42" rx="7" ry="13" fill="#0F172A" stroke="#94A3B8" strokeWidth="1.5" />
            <path d="M82 34 L110 42 L82 50 Z" fill="#F97316" />
            <path d="M84 38 L102 42 L84 46 Z" fill="#FEF08A" />
          </>
        );
      case 'rocket_engine':
        return (
          <>
            <rect x="48" y="14" width="24" height="26" rx="4" fill="#94A3B8" stroke="#E2E8F0" strokeWidth="1.4" />
            <polygon points="44,40 76,40 84,56 36,56" fill="#475569" stroke="#CBD5E1" strokeWidth="1.5" />
            <polygon points="46,56 74,56 60,78" fill="#F97316" />
            <polygon points="52,56 68,56 60,71" fill="#FEF08A" />
          </>
        );
      case 'car':
        return (
          <>
            <path d="M20 50 L28 36 L44 26 H76 L92 36 L102 48 V56 H18 Z" fill="#DC2626" stroke="#FCA5A5" strokeWidth="1.4" />
            <path d="M46 29 H74 L84 37 H36 Z" fill="#BAE6FD" />
            <circle cx="36" cy="56" r="10" fill="#0F172A" stroke="#E2E8F0" strokeWidth="2.5" />
            <circle cx="84" cy="56" r="10" fill="#0F172A" stroke="#E2E8F0" strokeWidth="2.5" />
          </>
        );
      case 'ammo':
        return (
          <>
            {[34, 54, 74].map((x) => (
              <g key={x}>
                <rect x={x} y="34" width="12" height="32" rx="1.5" fill="#D97706" stroke="#FDE68A" strokeWidth="1.2" />
                <path d={`M${x} 34 L${x + 6} 18 L${x + 12} 34 Z`} fill="#B45309" stroke="#FDE68A" strokeWidth="1.1" />
              </g>
            ))}
          </>
        );
      case 'artillery':
        return (
          <>
            <line x1="22" y1="64" x2="60" y2="50" stroke="#4D7C0F" strokeWidth="5" strokeLinecap="round" />
            <line x1="50" y1="48" x2="100" y2="24" stroke="#64748B" strokeWidth="6" strokeLinecap="round" />
            <circle cx="56" cy="54" r="14" fill="none" stroke="#D97706" strokeWidth="4" />
            <circle cx="56" cy="54" r="5" fill="#94A3B8" />
          </>
        );
      case 'apc':
        return (
          <>
            <path d="M20 50 L28 32 H88 L98 46 V54 H20 Z" fill="#4D7C0F" stroke="#D9F99D" strokeWidth="1.5" />
            <circle cx="34" cy="58" r="8" fill="#0F172A" stroke="#94A3B8" strokeWidth="2.5" />
            <circle cx="60" cy="58" r="8" fill="#0F172A" stroke="#94A3B8" strokeWidth="2.5" />
            <circle cx="86" cy="58" r="8" fill="#0F172A" stroke="#94A3B8" strokeWidth="2.5" />
          </>
        );
      case 'spg':
        return (
          <>
            <rect x="22" y="52" width="70" height="14" rx="7" fill="#1E293B" stroke="#94A3B8" strokeWidth="1.6" />
            <rect x="28" y="34" width="46" height="18" rx="3" fill="#4D7C0F" stroke="#BEF264" strokeWidth="1.3" />
            <line x1="72" y1="40" x2="106" y2="18" stroke="#CBD5E1" strokeWidth="4.5" strokeLinecap="round" />
          </>
        );
      case 'air_defense':
        return (
          <>
            <rect x="24" y="54" width="72" height="14" rx="4" fill="#334155" stroke="#94A3B8" strokeWidth="1.5" />
            <line x1="44" y1="54" x2="72" y2="18" stroke="#E2E8F0" strokeWidth="5" strokeLinecap="round" />
            <line x1="58" y1="54" x2="86" y2="22" stroke="#CBD5E1" strokeWidth="5" strokeLinecap="round" />
            <circle cx="36" cy="40" r="8" fill="none" stroke="#38BDF8" strokeWidth="2" />
          </>
        );
      case 'missile':
        return (
          <>
            <path d="M26 60 L82 22 L94 20 L88 32 L34 68 Z" fill="#E2E8F0" stroke="#475569" strokeWidth="1.4" />
            <path d="M82 22 L94 20 L88 32 Z" fill="#DC2626" />
            <path d="M22 66 L34 62 L28 74 Z" fill="#F97316" />
          </>
        );
      case 'telephone':
        return (
          <>
            <path d="M30 28 C44 18 76 18 90 28 L86 38 C76 34 74 34 72 30 H48 C46 34 44 34 34 38 Z" fill="#EAB308" stroke="#713F12" strokeWidth="1.4" />
            <path d="M36 44 H84 L92 66 H28 Z" fill="#334155" stroke="#CBD5E1" strokeWidth="1.5" />
            <circle cx="60" cy="55" r="8" fill="#F8FAFC" stroke="#1E293B" strokeWidth="1.5" />
          </>
        );
      case 'radar':
        return (
          <>
            <circle cx="60" cy="42" r="28" fill="#064E3B" stroke="#34D399" strokeWidth="2" />
            <circle cx="60" cy="42" r="18" fill="none" stroke="#10B981" strokeWidth="1" strokeDasharray="3 3" />
            <line x1="60" y1="42" x2="80" y2="24" stroke="#6EE7B7" strokeWidth="2.5" />
            <circle cx="72" cy="34" r="3.5" fill="#FDE047" />
          </>
        );
      case 'computer':
        return (
          <>
            <rect x="26" y="16" width="68" height="44" rx="4" fill="#1E293B" stroke="#94A3B8" strokeWidth="2" />
            <rect x="33" y="22" width="54" height="32" fill="#0284C7" />
            <path d="M40 34 H72 M40 42 H64" stroke="#BAE6FD" strokeWidth="2.5" strokeLinecap="round" />
            <rect x="22" y="64" width="76" height="8" rx="2" fill="#CBD5E1" />
          </>
        );
      default:
        return (
          <circle cx="60" cy="42" r="20" fill="#C8A252" opacity="0.45" stroke="#FDE68A" strokeWidth="2" />
        );
    }
  };

  return (
    <svg viewBox="0 0 120 84" className={className} aria-hidden="true">
      <defs>
        <radialGradient id="cardBgGlow" cx="50%" cy="40%" r="68%">
          <stop offset="0%" stopColor="#1E3A5F" />
          <stop offset="65%" stopColor="#0F213B" />
          <stop offset="100%" stopColor="#091324" />
        </radialGradient>
      </defs>
      <rect width="120" height="84" fill="url(#cardBgGlow)" />
      {renderArt()}
    </svg>
  );
};

export const TechAndUnitIcon: React.FC<TechAndUnitIconProps> = ({
  iconKey,
  className = 'w-full h-full object-cover',
  alt = '',
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const imageSrc = ALL_CARD_IMAGES[iconKey];

  if (imageSrc && !imgFailed) {
    return (
      <img
        src={imageSrc}
        alt={alt || iconKey}
        referrerPolicy="no-referrer"
        onError={() => setImgFailed(true)}
        className={className}
      />
    );
  }

  return <FallbackSvg iconKey={iconKey} className={className} />;
};

