import React, { useState, useMemo } from 'react';
import type { MenuItem } from '../../types';
import { useDemo } from '../../context/DemoContext';
import { ModalDialog } from '../common/ModalDialog';
import { FoodRatingBadge } from './FoodRatingBadge';
import { X, Plus, Minus, Sparkles, Flame, Clock, Check, Award } from 'lucide-react';

interface FoodDetailDialogProps {
  item: MenuItem | null;
  allItems: MenuItem[];
  userRated?: number;
  onRateItem?: (item: MenuItem) => void;
  onClose: () => void;
  onAddToCart: (item: MenuItem, qty: number, notes?: string) => void;
  onSelectRelated: (item: MenuItem) => void;
}

const SPICE_OPTIONS = [
  'Traditional Preparation',
  'Mild Spice',
  'Extra Pepper & Spice',
  'Less Oil'
];

export const FoodDetailDialog: React.FC<FoodDetailDialogProps> = ({
  item,
  allItems,
  userRated,
  onRateItem,
  onClose,
  onAddToCart,
  onSelectRelated
}) => {
  const { authUser, posStatus, getPermittedRouteForRole, setActiveWorkspace } = useDemo();
  const isOperationsUser = Boolean(
    authUser && ['admin', 'manager', 'staff'].includes(authUser.role)
  );
  const [quantity, setQuantity] = useState(1);
  const [selectedPrep, setSelectedPrep] = useState(SPICE_OPTIONS[0]);
  const [selectedAddOns, setSelectedAddOns] = useState<string[]>([]);
  const [customNote, setCustomNote] = useState('');

  const relatedItems = useMemo(() => {
    if (!item) return [];
    const sameCategory = allItems.filter(
      (m) => m.id !== item.id && m.isAvailable && m.category === item.category
    );
    if (sameCategory.length >= 3) return sameCategory.slice(0, 3);
    const specials = allItems.filter(
      (m) => m.id !== item.id && m.isAvailable && !sameCategory.some((s) => s.id === m.id)
    );
    return [...sameCategory, ...specials].slice(0, 3);
  }, [item, allItems]);

  if (!item) return null;

  const toggleAddOn = (id: string) => {
    setSelectedAddOns((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const addOnTotal = (item.addOns || [])
    .filter((a) => selectedAddOns.includes(a.id))
    .reduce((sum, a) => sum + a.price, 0);

  const handleAdd = () => {
    const chosenAddOnNames = (item.addOns || [])
      .filter((a) => selectedAddOns.includes(a.id))
      .map((a) => `${a.name} (+₹${a.price})`);
    const noteParts = [
      selectedPrep !== SPICE_OPTIONS[0] ? selectedPrep : '',
      ...chosenAddOnNames,
      customNote.trim()
    ].filter(Boolean);
    onAddToCart(item, quantity, noteParts.length > 0 ? noteParts.join(' · ') : undefined);
    onClose();
  };

  return (
    <ModalDialog
      open={Boolean(item)}
      onClose={onClose}
      labelledBy="food-detail-title"
      maxWidthClass="max-w-4xl"
    >
      <div className="bg-[#F7F4EE] rounded-2xl border border-[#E2DBD0] shadow-2xl overflow-hidden max-h-[92dvh] flex flex-col">
        <div className="overflow-y-auto flex-1">
          <div className="relative h-72 sm:h-96 bg-[#20201E]">
            <img
              src={item.image}
              alt={`${item.name} — ADUKKALA Kerala cuisine`}
              width={800}
              height={600}
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#20201E]/85 via-transparent to-[#20201E]/30" />

            <button
              type="button"
              onClick={onClose}
              aria-label="Close dish details"
              className="absolute top-5 right-5 w-11 h-11 rounded-full bg-[#20201E]/80 hover:bg-[#20201E] text-[#F7F4EE] flex items-center justify-center backdrop-blur-sm transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="absolute bottom-5 left-6 sm:left-8 right-6 sm:right-8 flex flex-wrap items-center justify-between gap-3 text-[14px] text-[#F7F4EE]">
              <div className="flex items-center gap-2">
                <span className="uppercase tracking-[0.14em] text-[13px] font-semibold text-[#B69A63] bg-[#20201E]/85 px-3.5 py-1.5 rounded-lg">
                  {item.category}
                </span>
                {item.region && (
                  <span className="text-[13px] bg-[#493528]/90 px-3 py-1.5 rounded-lg">
                    {item.region}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2.5">
                <span className="bg-[#20201E]/85 px-3.5 py-1.5 rounded-lg flex items-center gap-2">
                  <Clock className="w-4 h-4 text-[#B69A63]" />
                  {item.prepTimeMinutes} mins
                </span>
                {item.calories && (
                  <span className="bg-[#20201E]/85 px-3.5 py-1.5 rounded-lg">
                    {item.calories} kcal
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="p-6 sm:p-9 space-y-7">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-[#E2DBD0] pb-6">
              <div className="space-y-2.5">
                <div className="flex items-center gap-2.5 flex-wrap">
                  <span
                    className={`w-4 h-4 rounded-sm border flex items-center justify-center p-0.5 ${
                      item.isVeg ? 'border-[#596B45]' : 'border-rose-700'
                    }`}
                  >
                    <span
                      className={`w-2 h-2 rounded-full ${
                        item.isVeg ? 'bg-[#596B45]' : 'bg-rose-700'
                      }`}
                    />
                  </span>
                  <span className="text-[14px] font-medium text-[#77736D]">
                    {item.isVeg ? 'Vegetarian' : 'Non-Vegetarian'}
                  </span>
                  {item.isBestseller && (
                    <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold bg-[#493528] text-[#F7F4EE] px-3 py-1 rounded-full">
                      <Award className="w-3.5 h-3.5 text-[#B69A63]" />
                      Bestseller
                    </span>
                  )}
                  {item.isChefSpecial && (
                    <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold bg-[#EDE7DC] text-[#20201E] border border-[#B69A63]/40 px-3 py-1 rounded-full">
                      <Sparkles className="w-3.5 h-3.5 text-[#B69A63]" />
                      Chef’s Special
                    </span>
                  )}
                  {item.isSpicy && (
                    <span className="inline-flex items-center gap-1 text-[13px] font-semibold bg-rose-50 text-rose-800 border border-rose-200 px-3 py-1 rounded-full">
                      <Flame className="w-3.5 h-3.5" />
                      Spiced
                    </span>
                  )}
                </div>

                <h1 id="food-detail-title" className="type-section text-[#20201E]">
                  {item.name}
                </h1>
                {item.malayalamName && (
                  <div className="font-malayalam text-[18px] text-[#596B45] font-medium">
                    {item.malayalamName}
                  </div>
                )}

                {onRateItem && (
                  <div className="pt-1">
                    <FoodRatingBadge
                      item={item}
                      userRated={userRated}
                      onRateClick={(dish) => {
                        onClose();
                        onRateItem(dish);
                      }}
                    />
                  </div>
                )}
              </div>

              <div className="font-mono text-[24px] sm:text-[28px] font-semibold text-[#493528] shrink-0">
                ₹{item.price}
              </div>
            </div>

            {item.description?.trim() && (
              <div className="space-y-1.5">
                <p className="type-body text-[#57534E] leading-relaxed">
                  {item.description.trim()}
                </p>
              </div>
            )}

            {item.isAvailable && (
              <div className="space-y-5 bg-[#EDE7DC]/65 p-6 sm:p-7 rounded-2xl border border-[#E2DBD0]">
                <div>
                  <div className="text-[14px] uppercase tracking-[0.14em] font-semibold text-[#20201E] mb-3">
                    Customizations
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    {SPICE_OPTIONS.map((option) => {
                      const active = selectedPrep === option;
                      return (
                        <button
                          key={option}
                          type="button"
                          onClick={() => setSelectedPrep(option)}
                          className={`px-4 py-3 rounded-xl text-[15px] font-medium border text-left flex items-center justify-between transition-colors ${
                            active
                              ? 'bg-[#493528] text-[#F7F4EE] border-[#493528]'
                              : 'bg-[#F7F4EE] text-[#20201E] border-[#E2DBD0] hover:border-[#B69A63]'
                          }`}
                        >
                          <span className="truncate">{option}</span>
                          {active && <Check className="w-4 h-4 text-[#B69A63] shrink-0 ml-1" />}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {item.addOns && item.addOns.length > 0 && (
                  <div>
                    <div className="text-[14px] uppercase tracking-[0.14em] font-semibold text-[#20201E] mb-3">
                      Traditional Add-Ons (Optional)
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      {item.addOns.map((ao) => {
                        const checked = selectedAddOns.includes(ao.id);
                        return (
                          <button
                            key={ao.id}
                            type="button"
                            onClick={() => toggleAddOn(ao.id)}
                            className={`px-4 py-3 rounded-xl text-[14px] font-medium border text-left flex items-center justify-between transition-colors ${
                              checked
                                ? 'bg-[#596B45] text-[#F7F4EE] border-[#596B45]'
                                : 'bg-white text-[#20201E] border-[#E2DBD0]'
                            }`}
                          >
                            <span className="truncate">{ao.name}</span>
                            <span className="font-mono ml-2 shrink-0">+₹{ao.price}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div>
                  <label
                    htmlFor="dish-custom-note"
                    className="block text-[14px] uppercase tracking-[0.14em] font-semibold text-[#20201E] mb-2"
                  >
                    Kitchen Note (Optional)
                  </label>
                  <input
                    id="dish-custom-note"
                    type="text"
                    value={customNote}
                    onChange={(e) => setCustomNote(e.target.value)}
                    placeholder="e.g. Extra curry leaves, less chilli, serve hot..."
                    className="w-full px-4 py-3.5 bg-white border border-[#E2DBD0] rounded-xl text-[15px] text-[#20201E] focus:border-[#596B45] focus:outline-none"
                  />
                </div>
              </div>
            )}

            {relatedItems.length > 0 && (
              <div className="pt-2">
                <div className="text-[14px] uppercase tracking-[0.16em] font-semibold text-[#77736D] mb-4">
                  Pair With
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {relatedItems.map((rel) => (
                    <button
                      key={rel.id}
                      type="button"
                      onClick={() => onSelectRelated(rel)}
                      className="p-3.5 rounded-xl bg-white border border-[#E2DBD0] hover:border-[#B69A63] transition-colors flex items-center gap-3.5 text-left"
                    >
                      <img
                        src={rel.image}
                        alt={rel.name}
                        width={800}
                        height={600}
                        className="w-16 h-16 rounded-lg object-cover shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="text-[15px] font-semibold text-[#20201E] truncate">
                          {rel.name}
                        </div>
                        <div className="text-[15px] font-mono text-[#596B45] font-semibold mt-0.5">
                          ₹{rel.price}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="p-6 sm:p-7 bg-white border-t border-[#E2DBD0] flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
          {isOperationsUser && authUser ? (
            <div className="w-full flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="text-[14px] text-[#77736D]">
                Customer ordering is disabled for{' '}
                <strong className="uppercase text-[#20201E]">{authUser.role}</strong> accounts. Use Staff Station or your Dashboard to manage orders.
              </div>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  const dest = getPermittedRouteForRole(authUser.role);
                  setActiveWorkspace(dest.workspace, dest.ownerTab);
                }}
                className="btn-editorial-primary shrink-0"
              >
                Open Dashboard
              </button>
            </div>
          ) : !posStatus.posOpen ? (
            <div className="w-full text-center py-2.5 px-4 rounded-xl bg-[#EDE7DC] border border-[#E2DBD0] text-[15px] font-semibold text-[#493528]">
              Restaurant ordering is currently closed. Please check back later.
            </div>
          ) : item.isAvailable ? (
            <>
              <div className="flex items-center justify-between sm:justify-start gap-5">
                <span className="text-[16px] text-[#77736D] font-medium">Quantity</span>
                <div className="inline-flex items-center gap-4 bg-[#F7F4EE] border border-[#E2DBD0] rounded-xl px-4 py-2.5">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    aria-label="Decrease quantity"
                    className="p-1 text-[#20201E] hover:text-[#596B45]"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="font-mono text-[17px] font-semibold w-6 text-center">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => q + 1)}
                    aria-label="Increase quantity"
                    className="p-1 text-[#20201E] hover:text-[#596B45]"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <button type="button" onClick={handleAdd} className="btn-editorial-primary">
                Add to Order · ₹{(item.price * quantity + addOnTotal).toFixed(0)}
              </button>
            </>
          ) : (
            <div className="w-full text-center py-2.5 px-4 rounded-xl bg-rose-50 border border-rose-200 text-[15px] font-semibold text-rose-800">
              Out of Stock — This dish is currently unavailable.
            </div>
          )}
        </div>
      </div>
    </ModalDialog>
  );
};
