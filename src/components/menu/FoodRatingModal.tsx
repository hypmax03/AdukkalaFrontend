import React, { useState } from 'react';
import type { MenuItem, CustomerDishRating } from '../../types';
import { ModalDialog } from '../common/ModalDialog';
import { Star, X, CheckCircle2, Loader2, AlertCircle } from 'lucide-react';

interface FoodRatingModalProps {
  item: MenuItem | null;
  existingRating?: CustomerDishRating;
  onClose: () => void;
  onSubmit: (
    foodItemId: string,
    rating: number,
    review: string
  ) => Promise<{
    ok: boolean;
    averageRating?: number;
    ratingCount?: number;
    updatedExisting?: boolean;
    error?: string;
  }>;
}

const RATING_LABELS: Record<number, string> = {
  1: 'Poor',
  2: 'Fair',
  3: 'Good',
  4: 'Very Good',
  5: 'Excellent'
};

export const FoodRatingModal: React.FC<FoodRatingModalProps> = ({
  item,
  existingRating,
  onClose,
  onSubmit
}) => {
  const [selectedStar, setSelectedStar] = useState<number>(existingRating?.rating || 0);
  const [hoverStar, setHoverStar] = useState<number>(0);
  const [review, setReview] = useState<string>(existingRating?.review || '');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successInfo, setSuccessInfo] = useState<{
    message: string;
    averageRating: number;
    ratingCount: number;
  } | null>(null);

  if (!item) return null;

  const activeStar = hoverStar || selectedStar;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    if (selectedStar < 1 || selectedStar > 5) {
      setErrorMsg('Please select a star rating from 1 to 5.');
      return;
    }

    setErrorMsg(null);
    setIsSubmitting(true);
    const res = await onSubmit(item.id, selectedStar, review.trim());
    setIsSubmitting(false);

    if (!res.ok) {
      setErrorMsg(res.error || 'Failed to save your rating. Please try again.');
      return;
    }

    setSuccessInfo({
      message: res.updatedExisting
        ? 'Thank you! Your rating has been updated.'
        : 'Thank you! Your rating has been submitted.',
      averageRating: res.averageRating ?? selectedStar,
      ratingCount: res.ratingCount ?? 1
    });
  };

  return (
    <ModalDialog
      open={Boolean(item)}
      onClose={onClose}
      labelledBy="rate-food-title"
      maxWidthClass="max-w-md"
    >
      <div className="bg-[#F7F4EE] rounded-2xl border border-[#E2DBD0] shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 bg-[#20201E] text-[#F7F4EE] flex items-center justify-between gap-3">
          <div>
            <div className="text-[11px] uppercase tracking-[0.14em] text-[#B69A63] font-semibold">
              Rate Dish · ADUKKALA
            </div>
            <h2 id="rate-food-title" className="font-display text-[19px] sm:text-[21px] font-semibold leading-snug">
              Share Your Taste Review
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close rating modal"
            className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 text-[#F7F4EE] flex items-center justify-center transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Dish Summary */}
        <div className="px-5 pt-5 pb-3 flex items-center gap-3.5 border-b border-[#E2DBD0] bg-white">
          <img
            src={item.image}
            alt={item.name}
            width={400}
            height={300}
            className="w-16 h-16 sm:w-20 sm:h-20 rounded-xl object-cover shrink-0 bg-[#EDE7DC]"
          />
          <div className="min-w-0 flex-1">
            <h3 className="font-display text-[17px] sm:text-[18px] font-semibold text-[#20201E] leading-snug">
              {item.name}
            </h3>
            {item.malayalamName && (
              <div className="font-malayalam text-[12px] text-[#596B45] mt-0.5">
                {item.malayalamName}
              </div>
            )}
            <div className="font-mono text-[14px] font-bold text-[#493528] mt-1">
              ₹{item.price}
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-5">
          {successInfo ? (
            <div className="space-y-4 text-center py-2">
              <div className="w-12 h-12 rounded-full bg-[#596B45]/15 text-[#596B45] mx-auto flex items-center justify-center">
                <CheckCircle2 className="w-7 h-7" />
              </div>
              <div className="space-y-1">
                <p className="text-[16px] font-semibold text-[#20201E]">{successInfo.message}</p>
                <p className="text-[14px] text-[#77736D]">
                  Current dish rating:{' '}
                  <span className="font-mono font-bold text-[#20201E]">
                    ★ {successInfo.averageRating.toFixed(1)}
                  </span>{' '}
                  ({successInfo.ratingCount}{' '}
                  {successInfo.ratingCount === 1 ? 'rating' : 'ratings'})
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="btn-editorial-primary w-full"
              >
                Back to Menu
              </button>
            </div>
          ) : (
            <>
              {/* Interactive 5-Star Selector */}
              <div className="text-center space-y-2.5">
                <div className="text-[13px] font-medium text-[#77736D]">
                  {existingRating
                    ? 'Update your star rating for this dish'
                    : 'How was this dish?'}
                </div>

                <div
                  className="flex items-center justify-center gap-2 sm:gap-3"
                  role="radiogroup"
                  aria-label={`Rate ${item.name} from 1 to 5 stars`}
                >
                  {[1, 2, 3, 4, 5].map((starValue) => {
                    const isActive = starValue <= activeStar;
                    const label = RATING_LABELS[starValue];
                    return (
                      <button
                        key={starValue}
                        type="button"
                        role="radio"
                        aria-checked={selectedStar === starValue}
                        aria-label={`${starValue} ${starValue === 1 ? 'star' : 'stars'} - ${label}`}
                        onMouseEnter={() => setHoverStar(starValue)}
                        onMouseLeave={() => setHoverStar(0)}
                        onClick={() => {
                          setSelectedStar(starValue);
                          setErrorMsg(null);
                        }}
                        className={`w-11 h-11 sm:w-12 sm:h-12 rounded-xl border flex items-center justify-center transition-all ${
                          isActive
                            ? 'bg-[#FFF7E6] border-[#D99B26] scale-105 shadow-sm'
                            : 'bg-white border-[#E2DBD0] hover:border-[#B69A63]'
                        }`}
                      >
                        <Star
                          className={`w-6 h-6 sm:w-7 sm:h-7 transition-colors ${
                            isActive
                              ? 'text-[#D99B26] fill-[#D99B26]'
                              : 'text-[#C6BEB1]'
                          }`}
                        />
                      </button>
                    );
                  })}
                </div>

                <div className="min-h-[24px] text-[14px] font-semibold text-[#493528]">
                  {activeStar > 0 ? (
                    <span>
                      {activeStar} {activeStar === 1 ? 'Star' : 'Stars'} —{' '}
                      <span className="text-[#596B45]">{RATING_LABELS[activeStar]}</span>
                    </span>
                  ) : (
                    <span className="text-[13px] font-normal text-[#77736D]">
                      Tap a star to select your rating
                    </span>
                  )}
                </div>
              </div>

              {/* Optional Short Feedback */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="rating-feedback"
                    className="text-[13px] font-semibold text-[#20201E]"
                  >
                    Optional Feedback
                  </label>
                  <span className="text-[11px] font-mono text-[#77736D]">
                    {review.length}/300
                  </span>
                </div>
                <textarea
                  id="rating-feedback"
                  rows={3}
                  maxLength={300}
                  value={review}
                  onChange={(e) => setReview(e.target.value)}
                  placeholder="Share a quick note on flavour, spice, or freshness..."
                  className="w-full px-3.5 py-2.5 bg-white border border-[#E2DBD0] rounded-xl text-[14px] text-[#20201E] placeholder:text-[#77736D] focus:outline-none focus:border-[#596B45] resize-none"
                />
              </div>

              {errorMsg && (
                <div
                  role="alert"
                  className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-[13px] flex items-center gap-2"
                >
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <div className="flex items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={onClose}
                  disabled={isSubmitting}
                  className="flex-1 py-3 px-4 rounded-xl border border-[#E2DBD0] bg-white hover:bg-[#EDE7DC]/70 text-[#20201E] text-[14px] font-semibold transition-colors disabled:opacity-60"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex-[1.5] py-3 px-5 rounded-xl bg-[#596B45] hover:bg-[#493528] text-[#F7F4EE] text-[14px] font-semibold inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Saving...</span>
                    </>
                  ) : (
                    <span>{existingRating ? 'Update Rating' : 'Submit Rating'}</span>
                  )}
                </button>
              </div>
            </>
          )}
        </form>
      </div>
    </ModalDialog>
  );
};
