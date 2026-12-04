import React, { useState } from 'react';
import { useDemo } from '../../context/DemoContext';
import { RestaurantStorefront } from './RestaurantStorefront';
import { Edit3, CheckCircle2, Sparkles, Globe } from 'lucide-react';

export const WebsitePreview: React.FC = () => {
  const { websiteConfig, updateWebsiteConfig } = useDemo();

  const [isEditorOpen, setIsEditorOpen] = useState<boolean>(true);
  const [formDraft, setFormDraft] = useState<Partial<typeof websiteConfig>>({});
  const [isPublishing, setIsPublishing] = useState<boolean>(false);
  const [justPublished, setJustPublished] = useState<boolean>(false);

  const formData = { ...websiteConfig, ...formDraft };
  const setFormData = (updater: Partial<typeof websiteConfig>) => {
    setFormDraft((prev) => ({ ...prev, ...updater }));
  };

  const handlePublish = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (isPublishing) return;
    setIsPublishing(true);
    const formatted = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const res = await updateWebsiteConfig({
      ...formData,
      isPublished: true,
      lastPublishedAt: `Today at ${formatted}`
    });
    setIsPublishing(false);
    if (res.ok) {
      setFormDraft({});
      setJustPublished(true);
      setTimeout(() => setJustPublished(false), 3500);
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F4EE] text-[#20201E]">
      {/* Studio Top Bar */}
      <div className="sticky top-20 z-40 bg-[#EDE7DC]/95 backdrop-blur-md text-[#20201E] px-5 md:px-8 lg:px-[5%] py-4 border-b border-[#E2DBD0] flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <Globe className="w-5 h-5 text-[#596B45]" />
          <span className="font-display text-2xl font-medium text-[#20201E]">
            {websiteConfig.restaurantName} · Site Studio
          </span>
          <span className="hidden md:inline-flex items-center gap-2 text-[14px] text-[#77736D] bg-[#F7F4EE] px-3.5 py-1.5 rounded-lg border border-[#E2DBD0]">
            <span className="w-2 h-2 rounded-full bg-[#596B45]" />
            <span>
              {websiteConfig.isPublished ? 'Published Live' : 'Draft'}
              {websiteConfig.lastPublishedAt ? ` (${websiteConfig.lastPublishedAt})` : ''}
            </span>
          </span>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setIsEditorOpen(!isEditorOpen)}
            className={`px-5 py-3 rounded-xl text-[15px] font-medium flex items-center gap-2 transition-colors border ${
              isEditorOpen
                ? 'bg-[#171715] text-[#F7F4EE] border-[#171715]'
                : 'bg-[#F7F4EE] text-[#20201E] border-[#E2DBD0] hover:border-[#596B45]'
            }`}
          >
            <Edit3 className="w-4 h-4" />
            <span>{isEditorOpen ? 'Hide Customizer' : 'Open Customizer'}</span>
          </button>

          <button
            type="button"
            disabled={isPublishing}
            onClick={() => void handlePublish()}
            className="px-6 py-3 rounded-xl bg-[#596B45] hover:bg-[#4A5939] text-[#F7F4EE] font-semibold text-[15px] transition-colors flex items-center gap-2 disabled:opacity-50"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>{isPublishing ? 'Publishing...' : 'Publish Changes'}</span>
          </button>
        </div>
      </div>

      {justPublished && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-28 left-1/2 -translate-x-1/2 z-50 bg-[#171715] text-[#F7F4EE] px-6 py-3 rounded-full shadow-2xl border border-[#B69A63]/50 text-[15px] font-medium flex items-center gap-2.5"
        >
          <Sparkles className="w-4 h-4 text-[#B69A63]" />
          <span>Live Website Updated &amp; Published</span>
        </div>
      )}

      <div className="flex flex-col lg:flex-row">
        {isEditorOpen && (
          <aside className="w-full lg:w-96 bg-[#F7F4EE] border-b lg:border-b-0 lg:border-r border-[#E2DBD0] p-6 sm:p-8 shrink-0 lg:max-h-[calc(100vh-150px)] lg:overflow-y-auto">
            <form onSubmit={handlePublish} className="space-y-5 text-[15px]">
              <div className="flex items-center justify-between pb-4 border-b border-[#E2DBD0]">
                <span className="font-semibold text-[#20201E] uppercase tracking-[0.16em] text-[13px]">
                  Brand Customizer
                </span>
                <span className="text-[13px] bg-[#EDE7DC] text-[#77736D] px-2.5 py-1 rounded font-mono">
                  Live Sync
                </span>
              </div>

              <div>
                <label htmlFor="ws-name" className="block font-semibold text-[#20201E] mb-2">
                  Restaurant Name
                </label>
                <input
                  id="ws-name"
                  type="text"
                  value={formData.restaurantName}
                  onChange={(e) => setFormData({ ...formData, restaurantName: e.target.value })}
                  className="w-full px-4 py-3 bg-white border border-[#E2DBD0] rounded-xl text-[15px] focus:border-[#596B45] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="ws-tagline" className="block font-semibold text-[#20201E] mb-2">
                  English Tagline
                </label>
                <input
                  id="ws-tagline"
                  type="text"
                  value={formData.tagline}
                  onChange={(e) => setFormData({ ...formData, tagline: e.target.value })}
                  className="w-full px-4 py-3 bg-white border border-[#E2DBD0] rounded-xl text-[15px] focus:border-[#596B45] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="ws-ml-tagline" className="block font-semibold text-[#20201E] mb-2">
                  Malayalam Tagline
                </label>
                <input
                  id="ws-ml-tagline"
                  type="text"
                  value={formData.malayalamTagline}
                  onChange={(e) => setFormData({ ...formData, malayalamTagline: e.target.value })}
                  className="w-full px-4 py-3 bg-white border border-[#E2DBD0] rounded-xl text-[15px] font-malayalam focus:border-[#596B45] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="ws-headline" className="block font-semibold text-[#20201E] mb-2">
                  Hero Headline
                </label>
                <textarea
                  id="ws-headline"
                  rows={2}
                  value={formData.heroHeadline}
                  onChange={(e) => setFormData({ ...formData, heroHeadline: e.target.value })}
                  className="w-full px-4 py-3 bg-white border border-[#E2DBD0] rounded-xl text-[15px] leading-snug focus:border-[#596B45] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="ws-subheadline" className="block font-semibold text-[#20201E] mb-2">
                  Hero Subheadline
                </label>
                <textarea
                  id="ws-subheadline"
                  rows={3}
                  value={formData.heroSubheadline}
                  onChange={(e) => setFormData({ ...formData, heroSubheadline: e.target.value })}
                  className="w-full px-4 py-3 bg-white border border-[#E2DBD0] rounded-xl text-[15px] leading-relaxed focus:border-[#596B45] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="ws-color" className="block font-semibold text-[#20201E] mb-2">
                  Primary Accent Color
                </label>
                <div className="flex items-center gap-3 p-2.5 bg-white border border-[#E2DBD0] rounded-xl">
                  <input
                    id="ws-color"
                    type="color"
                    value={formData.brandColor}
                    onChange={(e) => setFormData({ ...formData, brandColor: e.target.value })}
                    className="w-9 h-9 rounded border border-[#E2DBD0] cursor-pointer"
                  />
                  <span className="font-mono text-[15px] text-[#77736D]">{formData.brandColor}</span>
                </div>
              </div>

              <div>
                <label htmlFor="ws-phone" className="block font-semibold text-[#20201E] mb-2">
                  Reservation Phone
                </label>
                <input
                  id="ws-phone"
                  type="tel"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  className="w-full px-4 py-3 bg-white border border-[#E2DBD0] rounded-xl text-[15px] font-mono focus:border-[#596B45] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="ws-whatsapp" className="block font-semibold text-[#20201E] mb-2">
                  WhatsApp Concierge
                </label>
                <input
                  id="ws-whatsapp"
                  type="tel"
                  value={formData.whatsapp}
                  onChange={(e) => setFormData({ ...formData, whatsapp: e.target.value })}
                  className="w-full px-4 py-3 bg-white border border-[#E2DBD0] rounded-xl text-[15px] font-mono focus:border-[#596B45] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="ws-email" className="block font-semibold text-[#20201E] mb-2">
                  Contact Email
                </label>
                <input
                  id="ws-email"
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className="w-full px-4 py-3 bg-white border border-[#E2DBD0] rounded-xl text-[15px] focus:border-[#596B45] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="ws-delivery-areas" className="block font-semibold text-[#20201E] mb-2">
                  Delivery Areas
                </label>
                <input
                  id="ws-delivery-areas"
                  type="text"
                  value={formData.deliveryAreas}
                  onChange={(e) => setFormData({ ...formData, deliveryAreas: e.target.value })}
                  className="w-full px-4 py-3 bg-white border border-[#E2DBD0] rounded-xl text-[15px] focus:border-[#596B45] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="ws-hours" className="block font-semibold text-[#20201E] mb-2">
                  Opening Hours
                </label>
                <input
                  id="ws-hours"
                  type="text"
                  value={formData.openingHours}
                  onChange={(e) => setFormData({ ...formData, openingHours: e.target.value })}
                  className="w-full px-4 py-3 bg-white border border-[#E2DBD0] rounded-xl text-[15px] focus:border-[#596B45] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="ws-address" className="block font-semibold text-[#20201E] mb-2">
                  Physical Address
                </label>
                <textarea
                  id="ws-address"
                  rows={2}
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  className="w-full px-4 py-3 bg-white border border-[#E2DBD0] rounded-xl text-[15px] leading-relaxed focus:border-[#596B45] focus:outline-none"
                />
              </div>

              <button type="submit" className="btn-editorial-primary w-full">
                Publish to Live Preview
              </button>
            </form>
          </aside>
        )}

        <div className="flex-1 min-w-0">
          <RestaurantStorefront config={formData} showPlatformPortalStrip={false} />
        </div>
      </div>
    </div>
  );
};
