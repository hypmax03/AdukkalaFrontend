import React from 'react';
import { BrandLogo } from '../common/BrandLogo';
import { ArrowRight } from 'lucide-react';

interface HomepageHeroProps {
  onExploreMenu: () => void;
}

export const HomepageHero: React.FC<HomepageHeroProps> = ({ onExploreMenu }) => {
  return (
    <section
      aria-label="ADUKKALA Kerala Restaurant Hero"
      className="relative overflow-hidden bg-[#F7F4EE] text-[#20201E] border-b border-[#E2DBD0]"
    >
      <img
        src="/images/hero-mobile.jpg"
        alt=""
        aria-hidden="true"
        width={571}
        height={1024}
        decoding="async"
        className="md:hidden absolute inset-0 w-full h-full object-cover object-center pointer-events-none select-none"
      />
      <img
        src="/images/hero-desktop.svg"
        alt=""
        aria-hidden="true"
        width={1600}
        height={800}
        decoding="async"
        className="hidden md:block absolute inset-0 w-full h-full object-cover object-center pointer-events-none select-none"
      />
      <div className="relative z-10 editorial-container py-9 sm:py-16 lg:py-24">
        <div className="max-w-2xl mx-auto flex flex-col items-center text-center space-y-4 sm:space-y-6">
          <BrandLogo tone="dark" size="sm" align="center" />

          <h1 className="font-display text-[32px] sm:text-[46px] lg:text-[60px] font-semibold leading-[1.08] tracking-[-0.02em] text-[#20201E]">
            Good Food. Beautiful Moments.
          </h1>

          <p className="text-[14px] sm:text-[16px] text-[#493528] leading-relaxed max-w-md">
            Discover delicious food, thoughtfully prepared for you.
          </p>

          <div className="hidden md:block w-full sm:w-auto pt-1">
            <button
              type="button"
              onClick={onExploreMenu}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-7 py-3.5 rounded-xl bg-[#20201E] hover:bg-[#596B45] text-[#F7F4EE] text-[15px] font-medium transition-colors"
            >
              <span>Explore Menu</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};
