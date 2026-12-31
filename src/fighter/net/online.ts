import type { Look } from '../art/fighter';
import { publicName } from '../profile';
import type { Side } from '../game/duel';
import { openLink, type Link } from './link';

export interface Player { id: string; name: string; look: Look }
export type Status = 'home' | 'searching' | 'busy';
export interface Person extends Player { status: Status }
export interface Match { room: string; host: boolean }
/** New for every open tab, so two tabs of one player are two people. */
export const MY_ID = Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const newCode = () => Array.from({ length: 5 }, () => LETTERS[Math.floor(Math.random() * LETTERS.length)]).join('');
const clean = (s: unknown, n: number) => String(s ?? '').replace(/[^\w .-]/g, '').slice(0, n);
export const cleanPlayer = (p: any): Player => ({ id: clean(p?.id, 40), name: publicName(String(p?.name ?? '').slice(0, 60)), look: p?.look === 'female' ? 'female' : 'male' });

/** Everyone who has the site open. Pairs up players who are searching and carries direct challenges. */
export class Lobby {
  people: Person[] = []; status: Status = 'home'; online = false;
  private link: Link; private offer: { to: string; room: string; at: number; ask: boolean } | null = null; private timer: number;
  constructor(private me: Player, private h: { change(): void; match(m: Match): void; asked(from: Player, room: string): void; refused(name: string): void }) {
    this.link = openLink('lobby', me.id, {
      ready: () => { this.online = true; h.change(); }, lost: () => { this.online = false; h.change(); },
      people: list => { this.people = list.map(p => ({ ...cleanPlayer(p), status: (['searching', 'busy'].includes(p.status as string) ? p.status : 'home') as Status })).filter(p => p.id !== me.id); h.change(); this.pair(); },
      on: (e, d) => this.on(e, d),
    });
    this.set('home');
    this.timer = window.setInterval(() => this.pair(), 1000);
  }
  set(status: Status) { this.status = status; if (status !== 'searching') this.offer = null; this.link.track({ ...this.me, status }); this.h.change(); }
  ask(id: string) { this.offer = { to: id, room: newCode(), at: Date.now(), ask: true }; this.link.send('offer', { to: id, from: this.me, room: this.offer.room, ask: true }); }
  answer(to: string, room: string, yes: boolean) { this.link.send(yes ? 'accept' : 'refuse', { to, room, name: this.me.name }); if (yes) { this.set('busy'); this.h.match({ room, host: false }); } }
  close() { window.clearInterval(this.timer); this.link.close(); }

  private pair() {
    if (this.offer && Date.now() - this.offer.at > (this.offer.ask ? 20000 : 3500)) { if (this.offer.ask) this.h.refused(''); this.offer = null; }
    if (this.status !== 'searching' || this.offer) return;
    const ids = [this.me.id, ...this.people.filter(p => p.status === 'searching').map(p => p.id)].sort(), i = ids.indexOf(this.me.id);
    // Sorted list, neighbours fight: the even one sends the offer.
    if (i % 2 === 0 && ids[i + 1]) { this.offer = { to: ids[i + 1], room: newCode(), at: Date.now(), ask: false }; this.link.send('offer', { to: ids[i + 1], from: this.me, room: this.offer.room, ask: false }); }
  }
  private on(e: string, d: any) {
    if (d?.to !== this.me.id) return;
    const room = clean(d.room, 5);
    if (e === 'offer') {
      const from = cleanPlayer(d.from);
      if (this.status === 'busy') { this.link.send('refuse', { to: from.id, room, name: this.me.name }); return; }
      if (this.status === 'searching') { if (!this.offer || this.offer.ask) this.answer(from.id, room, true); }
      else if (d.ask) this.h.asked(from, room);
    } else if (this.offer?.room === room) {
      this.offer = null;
      if (e === 'accept') { this.set('busy'); this.h.match({ room, host: true }); }
      if (e === 'refuse') this.h.refused(publicName(String(d.name ?? '').slice(0, 60)));
    }
  }
}

export type RoomState = 'connecting' | 'waiting' | 'joined' | 'missing' | 'full' | 'left' | 'offline';
export interface StartInfo { seed: number; round: number }

/** Two players in one room. The host picks the words and decides who won. */
export class Room {
  foe: Player | null = null; state: RoomState = 'connecting';
  private link: Link; private timer: number; private heard = 0; private begun: StartInfo | null = null; private started = 0; private acked = 0; private up = false; private born = Date.now(); private last: unknown = null; private lastEnd: unknown = null;
  constructor(public code: string, public host: boolean, private me: Player, private h: { change(): void; start(s: StartInfo): void; foe(round: number, s: Side): void; end(round: number, winner: 'host' | 'guest' | 'draw'): void; again(): void }) {
    this.link = openLink('room:' + code, me.id, {
      ready: () => { this.up = true; if (this.state !== 'connecting') return; if (host) this.to('waiting'); else this.hello(); }, lost: () => { if (!this.up) this.to('offline'); }, on: (e, d) => this.on(e, d),
    });
    this.timer = window.setInterval(() => this.beat(), 1000);
  }
  private to(s: RoomState) { if (this.state !== s) { this.state = s; this.h.change(); } }
  private hello() { this.link.send('hello', { me: this.me }); }
  private beat() {
    if (!this.up) { if (Date.now() - this.born > 12000) this.to('offline'); return; }
    if (this.state === 'connecting' && !this.host) { if (Date.now() - this.born > 7000) this.to('missing'); else this.hello(); return; }
    if (this.state !== 'joined') return;
    this.link.send('ping', { id: this.me.id });
    if (this.last) this.link.send('state', this.last);
    if (this.host && this.begun && this.acked < this.begun.round) this.link.send('start', this.begun);
    if (Date.now() - this.heard > 8000) this.gone();
  }
  private gone() { if (this.host) this.foe = null; this.last = null; this.to('left'); }
  /** The host opens the room again after the other player has left. */
  reopen() { this.foe = null; this.begun = null; this.to('waiting'); }
  start() { if (!this.host || !this.foe) return; this.lastEnd = null; this.begun = { seed: Math.floor(Math.random() * 2 ** 31), round: (this.begun?.round ?? this.started) + 1 }; this.link.send('start', this.begun); this.begin(this.begun); }
  private begin(s: StartInfo) { if (s.round <= this.started) return; this.started = s.round; this.last = null; this.h.start(s); }
  sendState(round: number, s: Side) { this.last = { id: this.me.id, round, s }; this.link.send('state', this.last); }
  sendEnd(round: number, winner: 'host' | 'guest' | 'draw') { this.lastEnd = { id: this.me.id, round, winner }; this.link.send('end', this.lastEnd); }
  sendAgain() { this.link.send('again', { id: this.me.id }); }
  close() { this.link.send('leave', { id: this.me.id }); window.clearInterval(this.timer); window.setTimeout(() => this.link.close(), 150); }

  private on(e: string, d: any) {
    if (e === 'hello' && this.host) {
      const p = cleanPlayer(d?.me);
      if (this.foe && this.foe.id !== p.id) { this.link.send('full', { to: p.id }); return; }
      if (this.state === 'left') return;
      this.foe = p; this.heard = Date.now(); this.link.send('welcome', { to: p.id, me: this.me }); this.to('joined'); return;
    }
    if (e === 'full' && d?.to === this.me.id && !this.host && !this.foe) { this.to('full'); return; }
    if (e === 'welcome' && d?.to === this.me.id && !this.host) { this.foe = cleanPlayer(d.me); this.heard = Date.now(); this.to('joined'); return; }
    if (e === 'start' && !this.host && this.state === 'joined') { const s = { seed: Number(d?.seed) >>> 0, round: Number(d?.round) || 1 }; this.heard = Date.now(); this.link.send('ready', { id: this.me.id, round: s.round }); this.begin(s); return; }
    if (!this.foe || d?.id !== this.foe.id) return;
    this.heard = Date.now();
    if (e === 'ready') this.acked = Number(d.round) || 0;
    if (e === 'state' && d.round === this.started) {
      const n = (v: unknown) => Math.max(0, Math.min(5000, Math.floor(Number(v) || 0)));
      this.h.foe(d.round, { word: n(d.s?.word), typed: n(d.s?.typed), hits: n(d.s?.hits), bad: n(d.s?.bad) });
      if (this.lastEnd) this.link.send('end', this.lastEnd);
    }
    if (e === 'end' && !this.host && d.round === this.started && ['host', 'guest', 'draw'].includes(d.winner)) this.h.end(d.round, d.winner);
    if (e === 'again') this.h.again();
    if (e === 'leave') this.gone();
  }
}
