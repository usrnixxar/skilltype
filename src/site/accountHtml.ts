/** The right part of the menu, shared by the home page and the reading pages: the login buttons, or the player with a small menu. */
const esc = (s: string) => s.replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
const icon = (d: string) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
export function accountHtml(name = ''): string {
  if (!name) return '<a class="sk-join" href="/?login=guest" data-act="guest">Sign up free</a><a class="sk-in-link" href="/?login=home" data-act="login">Log in</a>';
  const n = esc(name), first = esc([...name.trim()][0]?.toUpperCase() ?? '');
  return `<button type="button" class="sk-user" data-toggle="h-account" aria-expanded="false" aria-controls="h-account" aria-label="${n}, your account"><span class="sk-face">${first}</span><span class="sk-me">${n}</span>${icon('<path d="M6 9l6 6 6-6"/>')}</button>
<div class="sk-drop" id="h-account"><p><span class="sk-face">${first}</span><strong>${n}</strong></p>
<a href="/progress/">${icon('<path d="M5 20V11M12 20V4M19 20v-6"/>')}My progress</a>
<button type="button" data-act="events">${icon('<path d="M4 7h16v13H4zM4 11h16M8 4v5M16 4v5"/>')}Events</button>
<button type="button" data-act="settings">${icon('<path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="2.5"/><circle cx="8" cy="17" r="2.5"/>')}Settings</button>
<button type="button" class="sk-out" data-act="logout">${icon('<path d="M10 4H5v16h5M10 12h10M16 8l4 4-4 4"/>')}Logout</button></div>`;
}
