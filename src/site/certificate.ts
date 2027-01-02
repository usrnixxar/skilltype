/** A picture of the result that the player can save or print. */
export function certificate(r: { wpm: number; accuracy: number; test: string }) {
  let name = ''; try { name = JSON.parse(localStorage.getItem('skilltype_active_player') || 'null')?.name ?? ''; } catch { /* ask for it */ }
  const dialog = document.createElement('dialog'); dialog.className = 'cert';
  dialog.innerHTML = `<form method="dialog"><h2>Your certificate</h2><label>Name on the certificate<input id="c-name" maxlength="32" autocomplete="name"></label><canvas width="1600" height="1130" role="img" aria-label="Typing speed certificate"></canvas><div class="row"><button type="button" class="play" id="c-save">Download</button><button class="play quiet">Close</button></div></form>`;
  document.body.append(dialog);
  const input = dialog.querySelector<HTMLInputElement>('#c-name')!, canvas = dialog.querySelector('canvas')!, c = canvas.getContext('2d')!, logo = new Image();
  input.value = name;
  const draw = () => {
    const line = (s: string, y: number, font: string, color: string) => { c.font = font; c.fillStyle = color; let size = +font.match(/(\d+)px/)![1]; while (c.measureText(s).width > 1280 && size > 30) c.font = font.replace(/\d+px/, `${--size}px`); c.fillText(s, 800, y); };
    c.fillStyle = '#fffdf7'; c.fillRect(0, 0, 1600, 1130); c.strokeStyle = '#0e356b'; c.lineWidth = 14; c.strokeRect(36, 36, 1528, 1058); c.strokeStyle = '#f28c28'; c.lineWidth = 4; c.strokeRect(58, 58, 1484, 1014);
    c.textAlign = 'center'; if (logo.complete && logo.naturalWidth) c.drawImage(logo, 710, 96, 180, 180);
    const sans = 'system-ui, "Segoe UI", sans-serif';
    line('Typing Speed Certificate', 372, 'bold 66px Georgia, serif', '#0e356b'); line('This result belongs to', 446, `30px ${sans}`, '#4a5a70');
    line(input.value.trim() || 'Your name', 546, 'bold 78px Georgia, serif', '#14202f');
    c.fillStyle = '#f28c28'; c.fillRect(500, 580, 600, 4);
    line(`${r.wpm} WPM`, 726, `800 112px ${sans}`, '#0e356b'); line(`${r.accuracy}% accuracy`, 796, `600 42px ${sans}`, '#14202f'); line(r.test, 856, `32px ${sans}`, '#4a5a70');
    line(new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' }), 964, `30px ${sans}`, '#4a5a70'); line('Practice result from skilltype.in by Skillence Academy', 1018, `26px ${sans}`, '#4a5a70');
  };
  logo.onload = draw; logo.src = '/skillence-academy-logo.png'; input.addEventListener('input', draw); draw();
  dialog.querySelector('#c-save')!.addEventListener('click', () => canvas.toBlob(blob => {
    if (!blob) return; const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'typing-certificate.png'; a.click(); window.setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }, 'image/png'));
  input.addEventListener('keydown', e => { if (e.key === 'Enter') e.preventDefault(); });
  dialog.addEventListener('close', () => dialog.remove()); dialog.showModal();
}
