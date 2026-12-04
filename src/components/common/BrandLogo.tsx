import React from 'react';

interface BrandLogoProps {
  tone?: 'light' | 'dark';
  size?: 'sm' | 'md' | 'lg';
  showTagline?: boolean;
  align?: 'left' | 'center';
}

/**
 * Official അടുക്കള brand mark used consistently across all views.
 */
export const BrandLogo: React.FC<BrandLogoProps> = ({
  tone = 'light',
  size = 'md',
  showTagline = false,
  align = 'left'
}) => {
  const logoSrc =
    tone === 'light' ? '/images/adukkala-logo-light.webp' : '/images/adukkala-logo-dark.webp';
  const taglineColor = tone === 'light' ? 'text-[#D6D0C4]' : 'text-[#77736D]';

  const sizes = {
    sm: {
      img: 'h-8 sm:h-10 w-auto',
      tag: 'text-[11px] sm:text-[12px]'
    },
    md: {
      img: 'h-10 sm:h-13 w-auto',
      tag: 'text-[12px] sm:text-[13px]'
    },
    lg: {
      img: 'h-12 sm:h-18 w-auto',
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
        alt="അടുക്കള"
        width={608}
        height={271}
        className={`${sizes.img} object-contain select-none`}
      />
      {showTagline && (
        <span className={`mt-1.5 font-sans ${sizes.tag} ${taglineColor}`}>
          The Heart of Kerala Flavours.
        </span>
      )}
    </div>
  );
};
