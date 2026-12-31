import { useCallback, useState } from 'react';

// Mobile players use the phone/tablet's built-in software keyboard.
// Desktop players continue using their physical keyboard as before.
export function isMobileKeyboardDevice(): boolean {
  return /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
}

export function useKeyboardGate() {
  const [isMobile] = useState(isMobileKeyboardDevice);
  const withKeyboard = useCallback((action: () => void) => {
    action();
  }, []);
  const cancel = useCallback(() => {}, []);

  return {
    isMobile,
    isKeyboardCheckOpen: false,
    withKeyboard,
    cancelKeyboardCheck: cancel,
    keyboardGate: null,
  };
}
