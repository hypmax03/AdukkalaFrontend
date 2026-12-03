import React from 'react';

interface BrandLogoProps {
  tone?: 'light' | 'dark';
  size?: 'sm' | 'md' | 'lg';
  showTagline?: boolean;
  align?: 'left' | 'center';
}

/**
 * Official text-based ADUKKALA | അടുക്കള brand mark used consistently across all views.
 */
export const BrandLogo: React.FC<BrandLogoProps> = ({
  tone = 'light',
  size = 'md',
  showTagline = false,
  align = 'left'
}) => {
  const logoSrc =
    tone === 'light' ? '/images/adukkala-logo-light.webp' : '/images/adukkala-logo-dark.webp';
  const englishColor = tone === 'light' ? 'text-[#B69A63]' : 'text-[#493528]';
  const taglineColor = tone === 'light' ? 'text-[#D6D0C4]' : 'text-[#77736D]';

  const sizes = {
    sm: {
      img: 'h-7 sm:h-9 w-auto',
      en: 'text-[10px] sm:text-[11px] tracking-[0.24em]',
      tag: 'text-[11px] sm:text-[12px]'
    },
    md: {
      img: 'h-9 sm:h-12 w-auto',
      en: 'text-[11px] sm:text-[13px] tracking-[0.24em]',
      tag: 'text-[12px] sm:text-[13px]'
    },
    lg: {
      img: 'h-12 sm:h-18 w-auto',
      en: 'text-[12px] sm:text-[15px] tracking-[0.26em]',
      tag: 'text-[12px] sm:text-[14px]'
    }
  }[size];

  return (
    <div
      className={`inline-flex flex-col leading-none ${
        align === 'center' ? 'items-center text-center' : 'items-start text-left'
      }`}
    >
      <img
        src={logoSrc}
        alt="അടുക്കള — ADUKKALA"
        width={608}
        height={271}
        className={`${sizes.img} object-contain select-none`}
      />
      <span className={`font-display font-semibold uppercase mt-1 ${sizes.en} ${englishColor}`}>
        ADUKKALA
      </span>
      {showTagline && (
        <span className={`mt-1.5 font-sans ${sizes.tag} ${taglineColor}`}>
          The Heart of Kerala Flavours.
        </span>
      )}
    </div>
  );
};
