import React, { useEffect, useRef, useState } from 'react';
import { GameEngine, GameEngineState } from './game/GameEngine';
import { GameConfiguration, GameStats } from './game/types';
import {
  GameMode,
  loadRecords,
  loadSettings,
  recordCompletedSession,
  saveSettings,
  UserSettings,
} from './utils/storage';
import {
  PlayerProfile,
  loadActivePlayer,
  saveActivePlayer,
  clearActivePlayer,
  generateUuid,
} from './utils/playerProfile';
import { submitGameRun, SubmitRunPayload } from './utils/leaderboardApi';
import { getTargetWPM } from './game/WaveManager';
import { WordCategory } from './data/wordLists';
import soundEngine from './audio/SoundEngine';

// Components
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { MainMenu } from './components/MainMenu';
import { GameplayHUD } from './components/GameplayHUD';
import { HowToPlayModal } from './components/HowToPlayModal';
import { PauseOverlay } from './components/PauseOverlay';
import { ResultsModal } from './components/ResultsModal';
import { PracticeSetupModal } from './components/PracticeSetupModal';
import { RecordsModal } from './components/RecordsModal';
import { SettingsModal } from './components/SettingsModal';
import { useKeyboardGate } from './hooks/useKeyboardGate';
import { useMobileLayout } from './hooks/useMobileLayout';
import { TARGET_WAVES, WaveTarget } from './components/WaveTarget';
import { WavePrizePopup } from './components/WavePrizePopup';
import { keepWavePrize, loadWavePrize, WavePrize } from './utils/wavePrize';
import { GameStatsBar } from './components/GameStatsBar';
import { EventsPopup } from './components/EventsPopup';
import { ShowcaseColumn } from './components/ShowcaseColumn';
import { homeIsBehind, isGameEntry, openGameEntry, resetToHomeEntry, startsInGame } from './utils/homePage';
import { eventsSeenThisVisit, markEventsSeen } from './utils/eventsSeen';
import { backToAskingPage, takeMenuAction } from './utils/menuAction';
import { takeNextGame } from './utils/nextGame';
import { PlayerLinks } from './components/PlayerLinks';
import { PlayerPanel } from './components/PlayerPanel';
import { MobileInputHelper } from './components/MobileInputHelper';
import { WeeklyLeaderboard } from './components/WeeklyLeaderboard';
import { LoadingScreen, leaveFor, PAGE_CHANGE_MS, usePageChange } from './components/Loading';
import { record } from './utils/progress';
import { DemoOver } from './components/DemoOver';
import { SessionEndedPopup } from './components/SessionEndedPopup';
import { clearSessionEnd, readSessionEnd, sessionEndReason, SessionEnd } from './utils/sessionEnd';
import { logoutPlayer, validatePlayerSession } from './utils/playerSession';
import { WelcomeModal } from './components/WelcomeModal';
import { getSupabaseClient } from './utils/supabaseClient';

const MENU_ACTION = takeMenuAction();
let askedByPage = MENU_ACTION === 'events' || MENU_ACTION === 'settings';
const doneForPage = () => { if (askedByPage) { askedByPage = false; backToAskingPage(); } };

/** Desktop: words stay clear of the showcase and the wave meter that float over the edges. */
const SHOWCASE_WIDTH = 124;
const WAVE_METER_WIDTH = 60;

/** How many waves can be played without a login. */
const DEMO_WAVES = 3;

export const App: React.FC = () => {
  useEffect(() => {
    try {
      const key='skilltype_visitor_id';
      let id=localStorage.getItem(key);
      if(!id){id=crypto.randomUUID();localStorage.setItem(key,id)}
      const client=getSupabaseClient();
      if(client)void client.functions.invoke('site-visit',{body:{visitorId:id}}).catch(()=>{});
    }catch{/* analytics must never interrupt the game */}
  }, []);
  const { isMobile, isKeyboardCheckOpen, withKeyboard, cancelKeyboardCheck, keyboardGate } = useKeyboardGate();
  const isMobileLayout = useMobileLayout();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<GameEngine | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const submittedRunIds = useRef<Set<string>>(new Set());
  const retryPayloadRef = useRef<SubmitRunPayload | null>(null);
  const activeSessionIdRef = useRef<string>(generateUuid());

  // Player profile for this page only; a reload requires login
  const [activePlayer, setActivePlayer] = useState<PlayerProfile | null>(loadActivePlayer);
  const [welcomeModalOpen, setWelcomeModalOpen] = useState(false);
  // Players choose a game on the home page, also after logging in.
  const [atHome, setAtHome] = useState(() => !startsInGame());
  const showHome = atHome;
  // Without a login anyone can play the first waves of Cosmic Keys. Nothing from a demo is saved.
  const [demoOver, setDemoOver] = useState(false);
  const [askLogin, setAskLogin] = useState('');

  const [sessionEnded, setSessionEnded] = useState<SessionEnd | null>(readSessionEnd);
  const [logoutError, setLogoutError] = useState('');
  const [loggingOut, setLoggingOut] = useState(false);
  const [openingGame, setOpeningGame] = useState('');
  const { cover, screen: pageChange } = usePageChange();
  const handleLogout = () => { if (activePlayer && !loggingOut) cover('Logging out…', logOut); };
  // Logout was pressed in the menu of another page.
  useEffect(() => { if (MENU_ACTION === 'logout') handleLogout(); }, []);
  const logOut = async () => {
    if (!activePlayer || loggingOut) return;
    engineRef.current?.pause();
    setLoggingOut(true); setLogoutError('');
    try {
      await logoutPlayer(activePlayer);
      cancelKeyboardCheck();
      retryPayloadRef.current = null;
      activeSessionIdRef.current = generateUuid();
      setActivePlayer(null); setAppState('menu'); setModalOpen('none');
      setSaveError(null); setIsSavingRun(false); setWelcomeModalOpen(false);
      resetToHomeEntry(); setAtHome(true); setEventsOpen(false);
    } catch (error) { setLogoutError(error instanceof Error ? error.message : 'Logout failed. Please retry.'); }
    finally { setLoggingOut(false); }
  };
  useEffect(() => {
    if (!activePlayer?.sessionToken) return;

    let stopped = false;

    const forceLocalLogout = () => {
      if (stopped) return;
      engineRef.current?.reset();
      clearActivePlayer();
      cancelKeyboardCheck();
      retryPayloadRef.current = null;
      activeSessionIdRef.current = generateUuid();
      setActivePlayer(null);
      setAppState('menu');
      setModalOpen('none');
      setSaveError(null);
      setIsSavingRun(false);
      setLogoutError('');
      setSessionEnded(sessionEndReason(activePlayer));
      resetToHomeEntry(); setAtHome(true); setEventsOpen(false);
    };

    const checkSession = async () => {
      try {
        const valid = await validatePlayerSession(activePlayer);
        if (!valid) forceLocalLogout();
      } catch {
        // Temporary network errors must not log the player out.
      }
    };

    void checkSession();
    const timer = window.setInterval(checkSession, 5000);

    const checkOnFocus = () => void checkSession();
    window.addEventListener('focus', checkOnFocus);
    document.addEventListener('visibilitychange', checkOnFocus);

    return () => {
      stopped = true;
      window.clearInterval(timer);
      window.removeEventListener('focus', checkOnFocus);
      document.removeEventListener('visibilitychange', checkOnFocus);
    };
  }, [activePlayer?.sessionToken]);

  useEffect(() => {
    const syncProfile = (event: StorageEvent) => {
      if (event.key !== 'skilltype_active_player' && event.key !== null) return;
      engineRef.current?.reset();
      cancelKeyboardCheck();
      retryPayloadRef.current = null;
      activeSessionIdRef.current = generateUuid();
      setActivePlayer(loadActivePlayer()); setAppState('menu'); setModalOpen('none');
      setSaveError(null); setIsSavingRun(false); setWelcomeModalOpen(false);
      if (!loadActivePlayer()) { resetToHomeEntry(); setAtHome(true); }
    };
    // The browser's Back button can bring this page back as it was before login or logout.
    const refresh = (event: PageTransitionEvent) => { if (event.persisted) window.location.reload(); };
    window.addEventListener('storage', syncProfile);
    window.addEventListener('pageshow', refresh);
    return () => { window.removeEventListener('storage', syncProfile); window.removeEventListener('pageshow', refresh); };
  }, []);

  // Leaderboard sync states
  const [isSavingRun, setIsSavingRun] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [lastSavedRunId, setLastSavedRunId] = useState<string | null>(null);
  const [wheelClaimRun, setWheelClaimRun] = useState<{gameSessionId:string;wave:number}|null>(null);

  const saveLeaderboardRun = async (payload: SubmitRunPayload) => {
    const id = payload.gameSessionId!;
    if (submittedRunIds.current.has(id)) return;
    submittedRunIds.current.add(id);
    retryPayloadRef.current = payload;
    setSaveError(null);
    setIsSavingRun(true);
    try {
      await submitGameRun(payload);
      if ((payload.wave ?? 0) >= 11 && activePlayer?.kind === 'student') {
        setWheelClaimRun({ gameSessionId: id, wave: payload.wave! });
      }
      if (retryPayloadRef.current?.gameSessionId === id) retryPayloadRef.current = null;
      setLastSavedRunId(id);
    } catch (error) {
      submittedRunIds.current.delete(id);
      const message = error instanceof Error ? error.message : '';
      const sessionExpired =
        /please log in again|session expired|invalid session|unauthorized/i.test(message);

      if (sessionExpired) {
        clearActivePlayer();
        cancelKeyboardCheck();
        retryPayloadRef.current = null;
        activeSessionIdRef.current = generateUuid();
        setActivePlayer(null);
        setAppState('menu');
        setModalOpen('none');
        setSaveError(null);
        setSessionEnded(sessionEndReason(activePlayer));
        resetToHomeEntry(); setAtHome(true); setEventsOpen(false);
        return;
      }

      if (activeSessionIdRef.current === id) {
        setSaveError('Your result is saved on this device, but has not reached the leaderboard. Please retry before leaving this screen.');
      }
    } finally {
      if (activeSessionIdRef.current === id) setIsSavingRun(false);
    }
  };

  // Persistence State
  const [settings, setSettings] = useState<UserSettings>(loadSettings);
  const [records, setRecords] = useState(loadRecords);

  // App Navigation & Modal States
  const [eventsOpen, setEventsOpen] = useState(() => !!activePlayer && MENU_ACTION !== 'logout' && MENU_ACTION !== 'settings' && (MENU_ACTION === 'events' || !eventsSeenThisVisit()));
  const [siteSettings, setSiteSettings] = useState(MENU_ACTION === 'settings');
  const [clearedWaves, setClearedWaves] = useState(0);
  // The headphone for 20 waves: kept until it is claimed, also for a later game.
  const [wavePrize, setWavePrize] = useState<WavePrize | null>(() => loadWavePrize(activePlayer?.id));
  const [prizeOpen, setPrizeOpen] = useState(false);
  const posterDue = useRef(false);
  const afterEvents = useRef<(() => void) | null>(null);
  useEffect(() => { setWavePrize(loadWavePrize(activePlayer?.id)); setPrizeOpen(false); posterDue.current = false; }, [activePlayer?.id]);
  const [appState, setAppState] = useState<'menu' | 'gameplay'>('menu');
  const [engineState, setEngineState] = useState<GameEngineState>('idle');
  const [modalOpen, setModalOpen] = useState<
    'none' | 'how_to_play' | 'practice_setup' | 'records' | 'settings' | 'results'
  >('none');

  // Active Game State
  const [currentMode, setCurrentMode] = useState<GameMode>('arcade');
  const [isNewPersonalBest, setIsNewPersonalBest] = useState(false);
  const [stats, setStats] = useState<GameStats>({
    score: 0,
    wave: 1,
    targetWpm: getTargetWPM(1),
    lives: 3,
    maxLives: 3,
    pulsesRemaining: 3,
    maxPulses: 3,
    comboStreak: 0,
    bestCombo: 0,
    multiplier: 1,
    correctKeystrokes: 0,
    incorrectKeystrokes: 0,
    wordsCompleted: 0,
    activePlayTimeMs: 0,
    mistypedLetters: {},
  });

  // Apply initial audio settings & start background music
  useEffect(() => {
    soundEngine.setSfxVolume(settings.sfxVolume);
    soundEngine.setMusicVolume(settings.musicVolume);
    soundEngine.setMuted(settings.isMuted);

    // Attempt starting BGM immediately
    soundEngine.startMusic();

    // Start BGM on first user interaction if browser autoplay blocked initial play
    const handleFirstGesture = () => {
      soundEngine.startMusic();
      window.removeEventListener('pointerdown', handleFirstGesture);
      window.removeEventListener('keydown', handleFirstGesture);
      window.removeEventListener('touchstart', handleFirstGesture);
    };

    window.addEventListener('pointerdown', handleFirstGesture, { once: true });
    window.addEventListener('keydown', handleFirstGesture, { once: true });
    window.addEventListener('touchstart', handleFirstGesture, { once: true });

    return () => {
      window.removeEventListener('pointerdown', handleFirstGesture);
      window.removeEventListener('keydown', handleFirstGesture);
      window.removeEventListener('touchstart', handleFirstGesture);
    };
  }, []);

  // Update settings helper
  const handleUpdateSettings = (newSettings: Partial<UserSettings>) => {
    setSettings((prev) => {
      const updated = { ...prev, ...newSettings };
      saveSettings(updated);
      if (engineRef.current) {
        engineRef.current.updateConfig({
          reducedMotion: updated.reducedMotion,
        });
      }
      return updated;
    });
  };

  // Initialize GameEngine
  useEffect(() => {
    if (!canvasRef.current) return;

    const gameConfig: GameConfiguration = {
      mode: currentMode,
      difficulty: settings.difficulty,
      category: settings.category,
      customWords: [],
      practiceTimedMinutes: settings.practiceTimedMinutes,
      practiceRelaxed: settings.practiceRelaxed,
      practicePace: settings.practicePace,
      reducedMotion: settings.reducedMotion,
    };

    const engine = new GameEngine(canvasRef.current, gameConfig, {
      onStatsUpdate: (newStats) => {
        setStats({ ...newStats });
        if (newStats.activePlayTimeMs === 0) setClearedWaves(0); // new run
      },
      onStateChange: (state) => {
        setEngineState(state);
      },
      onWaveComplete: (wave) => {
        setClearedWaves(wave);
        if (activePlayer && wave === TARGET_WAVES && engineRef.current?.getConfig().mode === 'arcade') {
          const s = engineRef.current.getStats(), keys = s.correctKeystrokes + s.incorrectKeystrokes, minutes = s.activePlayTimeMs / 60000;
          const prize: WavePrize = { gameSessionId: activeSessionIdRef.current, wave, score: s.score, seconds: Math.round(s.activePlayTimeMs / 1000),
            wpm: minutes > 0 ? Math.min(400, Math.round(s.correctKeystrokes / 5 / minutes)) : 0, accuracy: keys ? Math.round((100 * s.correctKeystrokes) / keys) : 0, difficulty: engineRef.current.getConfig().difficulty };
          keepWavePrize(activePlayer.id, prize); setWavePrize(prize);
        }
        if (!activePlayer && wave >= DEMO_WAVES) { engineRef.current?.pause(); const s = engineRef.current?.getStats(); if (s) record('game', { right: s.correctKeystrokes, wrong: s.incorrectKeystrokes, ms: s.activePlayTimeMs }); setDemoOver(true); }
      },
      onGameOver: async (finalStats) => {
        record('game', { right: finalStats.correctKeystrokes, wrong: finalStats.incorrectKeystrokes, ms: finalStats.activePlayTimeMs });
        const activeMinutes = finalStats.activePlayTimeMs / 60000;
        const finalWpm =
          finalStats.activePlayTimeMs > 3000 && activeMinutes > 0
            ? Math.round((finalStats.correctKeystrokes / 5) / activeMinutes)
            : 0;

        const totalKeys = finalStats.correctKeystrokes + finalStats.incorrectKeystrokes;
        const finalAccuracy =
          totalKeys > 0
            ? Math.round((finalStats.correctKeystrokes / totalKeys) * 100)
            : 0;

        // A demo shows its result and keeps nothing.
        if (!activePlayer) { setIsNewPersonalBest(false); setModalOpen('results'); return; }

        // Save local session record
        const { isNewPersonalBest: isPb, updatedRecords } = recordCompletedSession({
          mode: currentMode,
          difficulty: settings.difficulty,
          score: finalStats.score,
          wpm: finalWpm,
          accuracy: finalAccuracy,
          wave: finalStats.wave,
          wordsCompleted: finalStats.wordsCompleted,
          durationSeconds: Math.floor(finalStats.activePlayTimeMs / 1000),
        });

        setIsNewPersonalBest(isPb);
        setRecords(updatedRecords);
        setModalOpen('results');

        // Step 2 & 3: Standardize on single name getter and identity source
        const playerName = activePlayer?.name || "";
        const playerId = activePlayer?.id || "";



        if (!playerName || playerName.length < 2) {
          console.warn('Leaderboard save aborted: Player name is empty or missing. Prompting for player name.');
          setWelcomeModalOpen(true);
          return;
        }

        const sessionId = activeSessionIdRef.current || generateUuid();

        if (finalStats.score > 0 || finalStats.wordsCompleted > 0) {
          await saveLeaderboardRun({
            gameSessionId: sessionId, runId: sessionId, playerId, playerName, sessionToken: activePlayer?.sessionToken,
            wpm: finalWpm, score: finalStats.score, accuracy: finalAccuracy,
            wave: finalStats.wave, wordsCompleted: finalStats.wordsCompleted,
            durationSeconds: Math.floor(finalStats.activePlayTimeMs / 1000),
          });
        }

      },
    });

    engineRef.current = engine;
    engine.startLoop();
    const handleResize = () => engine.resize();
    window.addEventListener('resize', handleResize);

    // ResizeObserver ensures canvas updates when container dimensions shift
    const resizeObserver = new ResizeObserver(() => {
      engine.resize();
    });
    if (containerRef.current) {
      resizeObserver.observe(containerRef.current);
    }
    resizeObserver.observe(canvasRef.current);

    // Auto-pause when losing window focus or tab visibility
    const handleBlur = () => {
      if (engine.getState() === 'playing') {
        engine.pause();
      }
    };
    const handleVisibility = () => {
      if (document.hidden) {
        if (engine.getState() === 'playing') {
          engine.pause();
        }
        soundEngine.pauseMusic();
      } else {
        if (!settings.isMuted) {
          soundEngine.resumeMusic();
        }
      }
    };

    window.addEventListener('blur', handleBlur);
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      window.removeEventListener('resize', handleResize);
      resizeObserver.disconnect();
      window.removeEventListener('blur', handleBlur);
      document.removeEventListener('visibilitychange', handleVisibility);
      engine.destroy();
      engineRef.current = null;
    };
  }, [activePlayer]);

  // Balance fall speeds for the original playfield height: phones lose space to
  // the keyboard, desktops to the player strip and stats bar. Reaction time, and
  // so difficulty and scores, stay comparable.
  useEffect(() => {
    if (!isMobileLayout) {
      engineRef.current?.setSideInsets(SHOWCASE_WIDTH, WAVE_METER_WIDTH);
      const updateDesktop = () => {
        const isWide = window.innerWidth > 1180;
        const padding = 2 * Math.max(8, Math.min(16, window.innerWidth * 0.01));
        engineRef.current?.setReferenceHeight(
          isWide ? window.innerHeight - padding : Math.max(500, Math.min(760, window.innerHeight * 0.8))
        );
      };
      updateDesktop();
      window.addEventListener('resize', updateDesktop);
      return () => window.removeEventListener('resize', updateDesktop);
    }
    engineRef.current?.setSideInsets(0, 0);
    let tallest = 0;
    const update = () => {
      tallest = Math.max(tallest, window.innerHeight);
      engineRef.current?.setReferenceHeight(Math.max(500, Math.min(760, tallest * 0.8)));
    };
    const reset = () => { tallest = 0; update(); };
    update();
    window.addEventListener('resize', update);
    screen.orientation?.addEventListener?.('change', reset);
    return () => {
      window.removeEventListener('resize', update);
      screen.orientation?.removeEventListener?.('change', reset);
    };
  }, [isMobileLayout, activePlayer]);

  // Phones: the leaderboard sits below the game. Pause when the player scrolls
  // to it, so shields are not lost while the battlefield is off screen.
  const [isGameInView, setIsGameInView] = useState(true);
  const leaderboardRef = useRef<HTMLElement>(null);
  const isMobileGameplay = isMobileLayout && appState === 'gameplay';
  useEffect(() => {
    if (!isMobileGameplay || !containerRef.current) { setIsGameInView(true); return; }
    const observer = new IntersectionObserver(
      ([entry]) => setIsGameInView(entry.intersectionRatio >= 0.6),
      { threshold: 0.6 }
    );
    observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, [isMobileGameplay]);

  useEffect(() => {
    if (isGameInView || (engineState !== 'playing' && engineState !== 'wave_transition')) return;
    engineRef.current?.pause();
    // Pausing closes the keyboard and makes the game taller; stay on the list.
    window.setTimeout(() => leaderboardRef.current?.scrollIntoView({ behavior: 'smooth' }), 400);
  }, [isGameInView, engineState]);

  useEffect(() => {
    if (isMobileGameplay && engineState === 'countdown') document.getElementById('skilltype-root')?.scrollTo({ top: 0 });
  }, [isMobileGameplay, engineState]);

  // The game never runs behind the events popup or the prize.
  useEffect(() => {
    if ((eventsOpen || prizeOpen) && (engineState === 'playing' || engineState === 'wave_transition')) engineRef.current?.pause();
  }, [eventsOpen, prizeOpen, engineState]);

  // Keyboard listener for gameplay
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // If any modal is open or on main menu, allow normal keyboard navigation
      if (
        isKeyboardCheckOpen ||
        prizeOpen ||
        eventsOpen ||
        modalOpen !== 'none' ||
        appState !== 'gameplay' ||
        welcomeModalOpen ||
        showHome
      ) {
        return;
      }

      if (isMobile && (e.isComposing || e.keyCode === 229 || !e.code || !e.isTrusted)) return;
      if (isMobile && engineRef.current?.getState() === 'paused' && e.key === 'Escape') {
        e.preventDefault();
        withKeyboard(() => engineRef.current?.resume());
        return;
      }
      if (engineRef.current) {
        engineRef.current.handleKeyDown(e);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [prizeOpen, eventsOpen, modalOpen, appState, welcomeModalOpen, showHome, isMobile, isKeyboardCheckOpen, withKeyboard]);

  // --- Actions ---

  /** The first game after a claim: the poster of the winner comes first, then the game starts. */
  const posterFirst = (start: () => void) => () => {
    if (!posterDue.current) { start(); return; }
    posterDue.current = false; afterEvents.current = start; setModalOpen('none'); setEventsOpen(true);
  };
  const startArcadeGame = () => posterFirst(beginArcadeGame)();
  const beginArcadeGame = () => withKeyboard(() => {
    activeSessionIdRef.current = generateUuid();
    setSaveError(null);
    setIsSavingRun(false);
    retryPayloadRef.current = null;
    setCurrentMode('arcade');
    setAppState('gameplay');
    setModalOpen('none');

    if (engineRef.current) {
      engineRef.current.updateConfig({
        mode: 'arcade',
        difficulty: settings.difficulty,
        category: 'common',
        practiceTimedMinutes: 0,
        practiceRelaxed: false,
        reducedMotion: settings.reducedMotion,
      });
      engineRef.current.startGame();
    }
  });

  const closeEvents = () => {
    markEventsSeen();
    setEventsOpen(false); doneForPage();
    const next = afterEvents.current; afterEvents.current = null; next?.();
  };

  const openCosmicKeys = (section?: 'leaderboard') => cover('Opening Cosmic Keys…', () => {
    openGameEntry();
    setAtHome(false);
    if (section && isMobileLayout) window.setTimeout(() => leaderboardRef.current?.scrollIntoView({ behavior: 'smooth' }), PAGE_CHANGE_MS);
  });
  /** From the demo back to the home page, with the login popup open. */
  const loginFromDemo = (title: string) => {
    setDemoOver(false);
    cover('Opening login…', () => {
      engineRef.current?.reset(); cancelKeyboardCheck(); setAppState('menu'); setModalOpen('none');
      resetToHomeEntry(); setAtHome(true); setAskLogin(title);
    });
  };
  const openGame = (path: string, name: string) => { setOpeningGame(name); leaveFor(path); };
  const goHome = () => cover('Opening home page…', () => { if (homeIsBehind()) { window.history.back(); return; }
    engineRef.current?.reset(); cancelKeyboardCheck(); setAppState('menu'); setModalOpen('none');
    resetToHomeEntry(); setAtHome(true);
  });
  useEffect(() => {
    const onHistory = () => {
      const home = !isGameEntry();
      if (home) { engineRef.current?.reset(); cancelKeyboardCheck(); setAppState('menu'); setModalOpen('none'); }
      setAtHome(home);
      cover(home ? 'Opening home page…' : 'Opening Cosmic Keys…');
    };
    window.addEventListener('popstate', onHistory);
    return () => window.removeEventListener('popstate', onHistory);
  }, [cancelKeyboardCheck, cover]);

  const startPracticeGame = (practiceConfig: {
    category: WordCategory;
    customWords: string[];
    practiceTimedMinutes: number;
    practiceRelaxed: boolean;
    practicePace: 'slow' | 'normal' | 'fast';
  }) => withKeyboard(() => {
    if (!activePlayer) {
      setWelcomeModalOpen(true);
      return;
    }

    activeSessionIdRef.current = generateUuid();
    setSaveError(null);
    setIsSavingRun(false);
    retryPayloadRef.current = null;
    setCurrentMode('practice');
    setAppState('gameplay');
    setModalOpen('none');

    handleUpdateSettings({
      category: practiceConfig.category,
      practiceTimedMinutes: practiceConfig.practiceTimedMinutes,
      practiceRelaxed: practiceConfig.practiceRelaxed,
      practicePace: practiceConfig.practicePace,
      customWordsRaw: practiceConfig.customWords.join(', '),
    });

    if (engineRef.current) {
      engineRef.current.updateConfig({
        mode: 'practice',
        difficulty: settings.difficulty,
        category: practiceConfig.category,
        customWords: practiceConfig.customWords,
        practiceTimedMinutes: practiceConfig.practiceTimedMinutes,
        practiceRelaxed: practiceConfig.practiceRelaxed,
        practicePace: practiceConfig.practicePace,
        reducedMotion: settings.reducedMotion,
      });
      engineRef.current.startGame();
    }
  });

  const handlePauseToggle = () => {
    if (!engineRef.current) return;
    if (engineState === 'playing') {
      engineRef.current.pause();
    } else if (engineState === 'paused') {
      withKeyboard(() => engineRef.current?.resume());
    }
  };

  const handleRestart = () => posterFirst(beginAgain)();
  const beginAgain = () => withKeyboard(() => {
    activeSessionIdRef.current = generateUuid();
    setSaveError(null);
    setIsSavingRun(false);
    retryPayloadRef.current = null;
    setModalOpen('none');
    if (engineRef.current) {
      engineRef.current.startGame();
    }
  });

  const handleReturnToMenu = () => {
    setModalOpen('none');
    setAppState('menu');
    if (engineRef.current) {
      engineRef.current.reset();
    }
  };

  const handleEmergencyPulse = () => {
    if (engineRef.current) {
      engineRef.current.triggerEmergencyPulse();
    }
  };

  const handleEndPractice = () => {
    if (engineRef.current && currentMode === 'practice') {
      engineRef.current.endPractice();
    }
  };

  // Current personal best for difficulty
  const pbKey = `${currentMode}_${settings.difficulty}`;
  const currentBest = records.personalBests[pbKey] || null;

  const showWaveTarget = appState === 'gameplay' && currentMode === 'arcade';

  return (
    <div className={`skilltype-app${showHome ? ' login-required' : ''} is-${appState}${showWaveTarget ? ' has-wave-target' : ''}`} id="skilltype-root">
      {/* Desktop: game on the left, leaderboard on the right */}
      <div className="skilltype-layout-container" aria-hidden={showHome || undefined}>
        {/* Phones: player strip above the game. Desktop shows it inside the game header. */}
        {isMobileLayout && (
          <aside className="skilltype-side-column skilltype-left-column">
            <PlayerPanel activePlayer={activePlayer} onLogin={() => loginFromDemo('Log in to SkillType')} onChangePlayer={handleLogout} onHome={goHome} onOpenEvents={() => setEventsOpen(true)} />
          </aside>
        )}

        {/* Game */}
        <main className="skilltype-center-column">
          <div className="game-viewport-container" ref={containerRef}
            onMouseDown={(e) => {
              // Tapping the battlefield must not steal focus and close the phone keyboard.
              if (isMobile && appState === 'gameplay' && e.target === canvasRef.current) e.preventDefault();
            }}
          >
            <canvas
              ref={canvasRef}
              className="game-canvas"
              id="skilltype-canvas"
              tabIndex={-1}
              aria-label="SkillType Space Battlefield"
            />

            <MobileInputHelper
              isPlaying={appState === 'gameplay' && engineState === 'playing'}
              keepKeyboardOpen={
                appState === 'gameplay' && modalOpen === 'none' &&
                (engineState === 'countdown' || engineState === 'playing' || engineState === 'wave_transition')
              }
              onCharacterTyped={(char) => {
                const engine = engineRef.current;
                if (!engine) return false;
                const before = engine.getStats().wordsCompleted;
                engine.processTypingCharacter(char);
                return engine.getStats().wordsCompleted > before;
              }}
            />

            {/* Ambient Top Header */}
            <Header
              isPlaying={appState === 'gameplay'}
              isPaused={engineState === 'paused'}
              onPauseToggle={handlePauseToggle}
              onOpenSettings={() => setModalOpen('settings')}
              isMuted={settings.isMuted}
              onToggleMute={() => {
                const next = !settings.isMuted;
                handleUpdateSettings({ isMuted: next });
              }}
            >
              {!isMobileLayout && <PlayerLinks player={activePlayer} onLogin={() => loginFromDemo('Log in to SkillType')} onLogout={handleLogout} onHome={goHome} onOpenEvents={() => setEventsOpen(true)} />}
            </Header>
            {!isMobileLayout && <ShowcaseColumn />}

            {showWaveTarget && <WaveTarget clearedWaves={clearedWaves} onOpenPrize={wavePrize && activePlayer ? () => setPrizeOpen(true) : undefined} />}

            {appState === 'gameplay' && (
              <GameStatsBar
                stats={stats}
                mode={currentMode}
                practiceTimedMs={engineRef.current?.getPracticeTimeRemainingMs() ?? 0}
                isRelaxed={settings.practiceRelaxed}
                onPause={handlePauseToggle}
              />
            )}

            {/* Bottom In-Game HUD Controls (Shields, Pulses, End Practice) */}
            {appState === 'gameplay' && (
              <GameplayHUD
                stats={stats}
                mode={currentMode}
                practiceTimedMs={
                  engineRef.current
                    ? engineRef.current.getPracticeTimeRemainingMs()
                    : 0
                }
                isRelaxed={settings.practiceRelaxed}
                onTriggerPulse={handleEmergencyPulse}
                onEndPractice={
                  currentMode === 'practice' ? handleEndPractice : undefined
                }
              />
            )}

            {/* Main Menu Overlay */}
            {appState === 'menu' && (
              <MainMenu
                onStartArcade={startArcadeGame}
                onOpenPractice={() => {
                  if (!activePlayer) { loginFromDemo('Log in to use Practice Mode'); return; }
                  setModalOpen('practice_setup');
                }}
                onOpenHowToPlay={() => setModalOpen('how_to_play')}
                onOpenRecords={() => setModalOpen('records')}
                onOpenSettings={() => setModalOpen('settings')}
                difficulty={settings.difficulty}
                onChangeDifficulty={(diff) =>
                  handleUpdateSettings({ difficulty: diff })
                }
                currentBest={currentBest}
              />
            )}

            {/* Pause Overlay */}
            <PauseOverlay
              isOpen={
                appState === 'gameplay' &&
                engineState === 'paused' && !prizeOpen && !eventsOpen &&
                modalOpen === 'none'
              }
              onResume={() => withKeyboard(() => engineRef.current?.resume())}
              onRestart={handleRestart}
              onOpenSettings={() => setModalOpen('settings')}
              onReturnToMenu={handleReturnToMenu}
            />

            {/* Modals */}
            <HowToPlayModal
              isOpen={modalOpen === 'how_to_play'}
              onClose={() => setModalOpen('none')}
              onStartPlaying={startArcadeGame}
            />

            <PracticeSetupModal
              isOpen={modalOpen === 'practice_setup'}
              onClose={() => setModalOpen('none')}
              settings={settings}
              onStartPractice={startPracticeGame}
            />

            <RecordsModal
              isOpen={modalOpen === 'records'}
              onClose={() => setModalOpen('none')}
              records={records}
              onRecordsCleared={() => setRecords(loadRecords())}
            />

            <SettingsModal
              isOpen={modalOpen === 'settings'}
              onClose={() => setModalOpen('none')}
              settings={settings}
              onUpdateSettings={handleUpdateSettings}
            />

            <ResultsModal
              isSavingRun={isSavingRun}
              saveError={saveError}
              onRetrySave={() => { if (retryPayloadRef.current) void saveLeaderboardRun(retryPayloadRef.current); }}
              isOpen={modalOpen === 'results'}
              stats={stats}
              mode={currentMode}
              difficulty={settings.difficulty}
              isNewPersonalBest={isNewPersonalBest}
              onPlayAgain={
                currentMode === 'arcade'
                  ? startArcadeGame
                  : () => setModalOpen('practice_setup')
              }
              onReturnToMenu={handleReturnToMenu}
            />

            <Footer />
          </div>
        </main>

        {/* RIGHT COLUMN: Weekly Player Leaderboard */}
        {isMobileGameplay && (
          <button type="button" className="leaderboard-peek" onClick={() => leaderboardRef.current?.scrollIntoView({ behavior: 'smooth' })}>
            Leaderboard ↓
          </button>
        )}
        <aside className="skilltype-side-column skilltype-right-column" ref={leaderboardRef}>
          <WeeklyLeaderboard
            activePlayer={activePlayer}
            lastSavedRunId={lastSavedRunId}
            isSavingRun={isSavingRun}
            wheelClaimRun={wheelClaimRun}
            onWheelClaimed={() => setWheelClaimRun(null)}
            showRewards={isMobileLayout}
          />
        </aside>
      </div>

      {keyboardGate}
      {pageChange}
      {demoOver && !activePlayer && <DemoOver onLogin={() => loginFromDemo('Log in to keep playing')} onClose={() => { setDemoOver(false); handleReturnToMenu(); }} />}
      {openingGame && <LoadingScreen label={`Opening ${openingGame}…`} show="page" />}
      {logoutError && <div className="session-error" role="alert">{logoutError}</div>}
      {sessionEnded && <SessionEndedPopup reason={sessionEnded} onClose={() => { clearSessionEnd(); setSessionEnded(null); }} />}
      {prizeOpen && wavePrize && activePlayer?.sessionToken && <WavePrizePopup prize={wavePrize} name={activePlayer.name} sessionToken={activePlayer.sessionToken}
        onClaimed={() => { keepWavePrize(activePlayer.id, null); posterDue.current = true; }}
        onClose={() => { setPrizeOpen(false); setWavePrize(loadWavePrize(activePlayer.id)); }} />}
      <EventsPopup open={eventsOpen && !!activePlayer} playerId={activePlayer?.id} sessionToken={activePlayer?.sessionToken} onClose={closeEvents} />
      {showHome && <div className="site-settings"><SettingsModal site isOpen={siteSettings} onClose={() => { setSiteSettings(false); doneForPage(); }} settings={settings} onUpdateSettings={handleUpdateSettings} /></div>}
      {/* Name Entry Welcome & Profile Switching Screen */}
      <WelcomeModal
        isMuted={settings.isMuted}
        onToggleMute={() => {
          const next = !settings.isMuted;
          soundEngine.setMuted(next);
          handleUpdateSettings({ isMuted: next });
          if (!next) soundEngine.startMusic();
        }}
        isOpen={welcomeModalOpen || showHome}
        activePlayer={activePlayer}
        askLogin={askLogin}
        onLoginAsked={() => setAskLogin('')}
        onOpenCosmicKeys={openCosmicKeys}
        onOpenGame={openGame}
        onOpenEvents={() => setEventsOpen(true)}
        onOpenSettings={() => setSiteSettings(true)}
        onLogout={handleLogout}
        onSavePlayerAndStart={(profile) => {
          const nextGame = takeNextGame();
          if (nextGame) { saveActivePlayer(profile); setOpeningGame('Typing Fighter'); window.location.assign(nextGame); return; }
          setActivePlayer(profile);
          saveActivePlayer(profile);
          setWelcomeModalOpen(false);

          setModalOpen('none');
          setSaveError(null);
          // The player stays on the home page and picks a game there.
          resetToHomeEntry(); setAtHome(true);
          setEventsOpen(true);
        }}
      />
    </div>
  );
};

export default App;
