import React from 'react';

export const TARGET_WAVES = 20;

/** Health-bar style meter: rises one of 20 steps per cleared wave, headphone reward on top. */
export const WaveTarget: React.FC<{ clearedWaves: number; /** The headphone was reached and is not claimed yet: it glows and opens the claim. */ onOpenPrize?: () => void }> = ({ clearedWaves, onOpenPrize }) => {
  const cleared = Math.max(0, Math.min(TARGET_WAVES, clearedWaves));
  const level = `${(cleared / TARGET_WAVES) * 100}%`;
  return (
    <div className={`wave-target ${cleared === TARGET_WAVES ? 'is-complete' : ''}`} style={{ '--level': level } as React.CSSProperties}>
      {onOpenPrize
        ? <button type="button" className="wave-target-prize is-ready" onClick={onOpenPrize} aria-label="Open your headphone prize" aria-haspopup="dialog"><img src="/wave15-headset.png" alt="" draggable={false} /></button>
        : <div className="wave-target-prize"><img src="/wave15-headset.png" alt="Headphone reward" draggable={false} /></div>}
      <div className="wave-target-bar" role="progressbar" aria-label="Waves cleared towards the headphone reward" aria-valuemin={0} aria-valuemax={TARGET_WAVES} aria-valuenow={cleared}>
        <div className="wave-target-tube">
          <div className="wave-target-fill" />
          <div key={cleared} className="wave-target-flash" />
        </div>
        {[5, 10, 15, 20].map((step) => (
          <small key={step} style={{ bottom: `${(step / TARGET_WAVES) * 100}%` }}>{step}</small>
        ))}
      </div>
      <span className="wave-target-count"><b>{cleared}</b>/{TARGET_WAVES}</span>
    </div>
  );
};
