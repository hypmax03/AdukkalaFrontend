import React, { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown } from 'lucide-react';

export interface ThemedSelectOption<T extends string = string> {
  value: T;
  label: string;
  hint?: string;
  disabled?: boolean;
}

interface ThemedSelectProps<T extends string = string> {
  id?: string;
  name?: string;
  value?: T;
  defaultValue?: T;
  onChange?: (value: T) => void;
  options: ReadonlyArray<ThemedSelectOption<T>>;
  placeholder?: string;
  ariaLabel?: string;
  ariaLabelledBy?: string;
  required?: boolean;
  disabled?: boolean;
  size?: 'sm' | 'md';
  tone?: 'ivory' | 'white';
  className?: string;
  triggerClassName?: string;
  menuMinWidth?: number;
}

interface FloatingPanelCoords {
  top: number;
  left: number;
  width: number;
  maxHeight: number;
  openUpward: boolean;
}

/**
 * Shared ADUKKALA custom accessible dropdown (WAI-ARIA listbox pattern).
 * Renders its panel via portal into the nearest open <dialog> top-layer or document.body
 * with viewport-aware flip positioning so parent overflow-hidden never clips options.
 */
export function ThemedSelect<T extends string = string>({
  id,
  name,
  value,
  defaultValue,
  onChange,
  options,
  placeholder = 'Select an option...',
  ariaLabel,
  ariaLabelledBy,
  required = false,
  disabled = false,
  size = 'md',
  tone = 'ivory',
  className = '',
  triggerClassName = '',
  menuMinWidth
}: ThemedSelectProps<T>) {
  const generatedId = useId();
  const controlId = id || `themed-select-${generatedId}`;
  const listboxId = `${controlId}-listbox`;

  const isControlled = value !== undefined;
  const [uncontrolledValue, setUncontrolledValue] = useState<T | ''>(defaultValue ?? '');
  const currentValue = (isControlled ? value : uncontrolledValue) ?? '';

  const [isOpen, setIsOpen] = useState<boolean>(false);
  const [highlightedIndex, setHighlightedIndex] = useState<number>(-1);
  const [panelCoords, setPanelCoords] = useState<FloatingPanelCoords | null>(null);
  const [portalTarget, setPortalTarget] = useState<HTMLElement | null>(null);

  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const typeAheadRef = useRef<{ buffer: string; timer: number | null }>({
    buffer: '',
    timer: null
  });

  const selectedIndex = options.findIndex((o) => o.value === currentValue);
  const selectedOption = selectedIndex >= 0 ? options[selectedIndex] : undefined;

  const commitSelection = (nextOption: ThemedSelectOption<T>) => {
    if (nextOption.disabled) return;
    if (!isControlled) {
      setUncontrolledValue(nextOption.value);
    }
    onChange?.(nextOption.value);
    setIsOpen(false);
    window.requestAnimationFrame(() => {
      triggerRef.current?.focus();
    });
  };

  const computePanelPosition = useCallback(() => {
    const trigger = triggerRef.current;
    if (!trigger) return;

    const triggerRect = trigger.getBoundingClientRect();
    const dialogHost = trigger.closest('dialog');
    const hostRect = dialogHost ? dialogHost.getBoundingClientRect() : null;
    const offsetTop = hostRect ? hostRect.top : 0;
    const offsetLeft = hostRect ? hostRect.left : 0;

    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const gutter = 12;
    const gap = 6;
    const desiredWidth = Math.max(triggerRect.width, menuMinWidth || 0);
    const width = Math.min(desiredWidth, vw - gutter * 2);

    const spaceBelow = vh - triggerRect.bottom - gutter;
    const spaceAbove = triggerRect.top - gutter;
    const estimatedListHeight = Math.min(280, Math.max(88, options.length * 42 + 12));
    const openUpward = spaceBelow < Math.min(200, estimatedListHeight) && spaceAbove > spaceBelow;

    const maxHeight = Math.max(120, Math.min(280, (openUpward ? spaceAbove : spaceBelow) - gap));
    const clampedViewportLeft = Math.max(
      gutter,
      Math.min(triggerRect.left, vw - width - gutter)
    );

    const viewportTop = openUpward
      ? Math.max(gutter, triggerRect.top - Math.min(estimatedListHeight, maxHeight) - gap)
      : triggerRect.bottom + gap;

    setPortalTarget((dialogHost as HTMLElement | null) || document.body);
    setPanelCoords({
      top: viewportTop - offsetTop,
      left: clampedViewportLeft - offsetLeft,
      width,
      maxHeight,
      openUpward
    });
  }, [menuMinWidth, options.length]);

  useLayoutEffect(() => {
    if (!isOpen) return;
    computePanelPosition();
  }, [isOpen, computePanelPosition]);

  useEffect(() => {
    if (!isOpen) return;

    const handleReposition = () => computePanelPosition();

    const handleOutsidePointerDown = (e: PointerEvent) => {
      const target = e.target as Node | null;
      if (!target) return;
      if (triggerRef.current?.contains(target)) return;
      if (panelRef.current?.contains(target)) return;
      setIsOpen(false);
    };

    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        setIsOpen(false);
        triggerRef.current?.focus();
      }
    };

    window.addEventListener('resize', handleReposition);
    window.addEventListener('scroll', handleReposition, true);
    document.addEventListener('pointerdown', handleOutsidePointerDown, true);
    document.addEventListener('keydown', handleEscape, true);

    return () => {
      window.removeEventListener('resize', handleReposition);
      window.removeEventListener('scroll', handleReposition, true);
      document.removeEventListener('pointerdown', handleOutsidePointerDown, true);
      document.removeEventListener('keydown', handleEscape, true);
    };
  }, [isOpen, computePanelPosition]);

  useEffect(() => {
    if (!isOpen || highlightedIndex < 0 || !panelRef.current) return;
    const activeEl = panelRef.current.querySelector<HTMLElement>(
      `[data-option-index="${highlightedIndex}"]`
    );
    activeEl?.scrollIntoView({ block: 'nearest' });
  }, [isOpen, highlightedIndex]);

  const moveHighlight = (step: 1 | -1) => {
    if (options.length === 0) return;
    let idx = highlightedIndex;
    for (let count = 0; count < options.length; count += 1) {
      idx = (idx + step + options.length) % options.length;
      if (!options[idx]?.disabled) {
        setHighlightedIndex(idx);
        return;
      }
    }
  };

  const openMenu = (preferredIndex?: number) => {
    if (disabled || options.length === 0) return;
    const initialIdx =
      preferredIndex !== undefined
        ? preferredIndex
        : selectedIndex >= 0
          ? selectedIndex
          : options.findIndex((o) => !o.disabled);
    setHighlightedIndex(initialIdx);
    setIsOpen(true);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (disabled) return;
    switch (e.key) {
      case 'ArrowDown': {
        e.preventDefault();
        if (!isOpen) {
          openMenu(selectedIndex >= 0 ? selectedIndex : 0);
        } else {
          moveHighlight(1);
        }
        break;
      }
      case 'ArrowUp': {
        e.preventDefault();
        if (!isOpen) {
          openMenu(selectedIndex >= 0 ? selectedIndex : options.length - 1);
        } else {
          moveHighlight(-1);
        }
        break;
      }
      case 'Home': {
        if (!isOpen) return;
        e.preventDefault();
        const firstEnabled = options.findIndex((o) => !o.disabled);
        if (firstEnabled >= 0) setHighlightedIndex(firstEnabled);
        break;
      }
      case 'End': {
        if (!isOpen) return;
        e.preventDefault();
        for (let i = options.length - 1; i >= 0; i -= 1) {
          if (!options[i]?.disabled) {
            setHighlightedIndex(i);
            break;
          }
        }
        break;
      }
      case 'Enter':
      case ' ': {
        e.preventDefault();
        if (!isOpen) {
          openMenu();
        } else if (highlightedIndex >= 0 && options[highlightedIndex]) {
          commitSelection(options[highlightedIndex]);
        }
        break;
      }
      case 'Tab': {
        if (isOpen) setIsOpen(false);
        break;
      }
      default: {
        if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
          const tracker = typeAheadRef.current;
          tracker.buffer += e.key.toLowerCase();
          if (tracker.timer) window.clearTimeout(tracker.timer);
          tracker.timer = window.setTimeout(() => {
            tracker.buffer = '';
          }, 500);
          const matchIdx = options.findIndex(
            (o) => !o.disabled && o.label.toLowerCase().startsWith(tracker.buffer)
          );
          if (matchIdx >= 0) {
            if (!isOpen) {
              openMenu(matchIdx);
            } else {
              setHighlightedIndex(matchIdx);
            }
          }
        }
      }
    }
  };

  const sizeStyles =
    size === 'sm'
      ? 'px-3 py-2 text-[13px] min-h-[38px]'
      : 'px-3.5 py-2.5 text-[14px] sm:text-[15px] min-h-[44px]';

  const toneStyles =
    tone === 'white'
      ? 'bg-white border-[#E2DBD0] hover:border-[#B69A63]'
      : 'bg-[#F7F4EE] border-[#E2DBD0] hover:border-[#B69A63]';

  return (
    <div className={`relative ${className}`}>
      {(name || required) && (
        <input
          type="text"
          name={name}
          tabIndex={-1}
          aria-hidden="true"
          required={required}
          value={currentValue}
          onChange={() => {}}
          className="sr-only pointer-events-none"
        />
      )}

      <button
        ref={triggerRef}
        id={controlId}
        type="button"
        disabled={disabled}
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-controls={listboxId}
        aria-label={ariaLabel}
        aria-labelledby={ariaLabelledBy}
        onClick={() => (isOpen ? setIsOpen(false) : openMenu())}
        onKeyDown={handleKeyDown}
        className={`w-full flex items-center justify-between gap-2.5 rounded-xl border text-left font-medium transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#596B45]/50 focus-visible:border-[#596B45] disabled:opacity-50 disabled:cursor-not-allowed ${sizeStyles} ${toneStyles} ${
          isOpen ? 'border-[#596B45] ring-2 ring-[#596B45]/25' : ''
        } ${triggerClassName}`}
      >
        <span className={`truncate ${selectedOption ? 'text-[#20201E]' : 'text-[#77736D]'}`}>
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <ChevronDown
          aria-hidden="true"
          className={`w-4 h-4 shrink-0 text-[#493528] transition-transform duration-200 motion-reduce:transition-none ${
            isOpen ? 'rotate-180 text-[#596B45]' : ''
          }`}
        />
      </button>

      {isOpen &&
        panelCoords &&
        portalTarget &&
        createPortal(
          <div
            ref={panelRef}
            id={listboxId}
            role="listbox"
            data-themed-select-panel="true"
            aria-labelledby={ariaLabelledBy}
            aria-label={ariaLabel}
            onPointerDown={(e) => e.stopPropagation()}
            style={{
              position: 'fixed',
              top: `${panelCoords.top}px`,
              left: `${panelCoords.left}px`,
              width: `${panelCoords.width}px`,
              maxHeight: `${panelCoords.maxHeight}px`,
              zIndex: 9999
            }}
            className={`overflow-y-auto rounded-2xl bg-[#F7F4EE] border border-[#B69A63]/60 shadow-[0_18px_42px_rgba(32,32,30,0.18)] p-1.5 space-y-0.5 themed-select-panel ${
              panelCoords.openUpward ? 'origin-bottom' : 'origin-top'
            }`}
          >
            {options.map((opt, idx) => {
              const isSelected = opt.value === currentValue;
              const isActive = idx === highlightedIndex;
              return (
                <button
                  key={`${opt.value}-${idx}`}
                  type="button"
                  role="option"
                  data-option-index={idx}
                  aria-selected={isSelected}
                  disabled={opt.disabled}
                  onMouseEnter={() => !opt.disabled && setHighlightedIndex(idx)}
                  onClick={() => commitSelection(opt)}
                  className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl text-left text-[14px] transition-colors disabled:opacity-45 disabled:cursor-not-allowed ${
                    isSelected
                      ? 'bg-[#596B45]/15 text-[#20201E] font-semibold'
                      : isActive
                        ? 'bg-[#EDE7DC] text-[#20201E]'
                        : 'text-[#20201E] hover:bg-[#EDE7DC]'
                  }`}
                >
                  <span className="min-w-0 flex-1">
                    <span className="block truncate">{opt.label}</span>
                    {opt.hint && (
                      <span className="block text-[11px] text-[#77736D] truncate mt-0.5">
                        {opt.hint}
                      </span>
                    )}
                  </span>
                  {isSelected && (
                    <Check aria-hidden="true" className="w-4 h-4 shrink-0 text-[#596B45]" />
                  )}
                </button>
              );
            })}
          </div>,
          portalTarget
        )}
    </div>
  );
}
