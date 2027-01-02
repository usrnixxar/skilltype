import React, { useRef, useEffect, useState } from 'react';
import { Keyboard } from 'lucide-react';

interface MobileInputHelperProps {
  isPlaying: boolean;
  /** Keep the keyboard open through countdowns and wave breaks. */
  keepKeyboardOpen: boolean;
  /** Returns true when the letter finished a word. */
  onCharacterTyped: (char: string) => boolean;
}

export const MobileInputHelper: React.FC<MobileInputHelperProps> = ({
  isPlaying,
  keepKeyboardOpen,
  onCharacterTyped,
}) => {
  const inputRef = useRef<HTMLInputElement>(null);
  // Emptying the box does not tell Android keyboards that the word is over: they join every word
  // into one long suggestion. Moving to a second box does, and the keyboard stays open.
  const spareRef = useRef<HTMLInputElement>(null);
  const [isKeyboardOpen, setIsKeyboardOpen] = useState(false);
  const [isTouchDevice, setIsTouchDevice] = useState(false);

  useEffect(() => {
    // Detect touch capability
    const touch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
    setIsTouchDevice(touch);
  }, []);

  useEffect(() => {
    if (!isTouchDevice) return;
    if (keepKeyboardOpen) inputRef.current?.focus({ preventScroll: true });
    else {
      inputRef.current?.blur();
      spareRef.current?.blur();
    }
  }, [isTouchDevice, keepKeyboardOpen]);

  const handleTapToType = () => {
    if (inputRef.current) {
      inputRef.current.focus();
      setIsKeyboardOpen(true);
    }
  };

  const handleInput = (e: React.FormEvent<HTMLInputElement>) => {
    const inputElement = e.currentTarget;
    const value = inputElement.value;

    // The box just left can still report its old word: that is not a new letter.
    if (isTouchDevice && document.activeElement !== inputElement) {
      inputElement.value = '';
      return;
    }

    if (value && value.length > 0) {
      const lastChar = value.slice(-1);
      // Immediately reset so next character triggers another input event
      inputElement.value = '';
      if (onCharacterTyped(lastChar) && isTouchDevice) {
        const next = inputElement === inputRef.current ? spareRef.current : inputRef.current;
        next?.focus({ preventScroll: true });
      }
    }
  };

  if (!isTouchDevice && !isKeyboardOpen) {
    // Hidden input always mounted so focus can be grabbed if needed
    return (
      <input
        ref={inputRef}
        type="text"
        className="accessible-hidden-input"
        inputMode="text"
        autoComplete="off"
        autoCorrect="off"
        autoCapitalize="none"
        spellCheck={false}
        aria-hidden="true"
        tabIndex={-1}
        onInput={handleInput}
      />
    );
  }

  return (
    <div className="mobile-typing-wrapper">
      {/* Real focusable inputs, used in turn: one word each */}
      {[inputRef, spareRef].map((ref, index) => (
        <input
          key={index}
          ref={ref}
          type="text"
          className="mobile-virtual-input"
          inputMode="text"
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="none"
          spellCheck={false}
          tabIndex={index ? -1 : undefined}
          onInput={handleInput}
          onFocus={() => setIsKeyboardOpen(true)}
          onBlur={(e) => {
            const to = e.relatedTarget;
            if (!to || (to !== inputRef.current && to !== spareRef.current)) setIsKeyboardOpen(false);
          }}
          aria-label="Type game words"
          enterKeyHint="done"
        />
      ))}

      {/* Floating Prompt Button if keyboard closed during play */}
      {isPlaying && !isKeyboardOpen && (
        <button
          className="btn-tap-to-type"
          onClick={handleTapToType}
          aria-label="Tap to open keyboard"
        >
          <Keyboard size={18} />
          <span>Tap to Type</span>
        </button>
      )}
    </div>
  );
};
