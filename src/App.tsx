import { Award, Settings } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CreditsModal } from './components/CreditsModal';
import { Game3DHud } from './components/Game3DHud';
import { DossierModal, EndingModal, PauseModal } from './components/Modals';
import { SettingsModal } from './components/SettingsModal';
import { StoryOverlay } from './components/StoryOverlay';
import { audioEngine } from './game/audio';
import { loadProgress, saveProgress } from './game/engine';
import { computeAtmosphere, SCIENCE_LOGS } from './game/science';
import type { EndingId, PersistentProgress, RunSnapshot } from './game/types';
import { SaturnSceneController } from './game3d/SaturnScene';
import { loadSettings, saveSettings, type GameSettings } from './game3d/settings';
import {
  beginFlyingChapter,
  buildHudSnapshot,
  createInitialSimState,
  enterChapter,
  selectChapterChoice,
  startNewMission,
} from './game3d/sim';
import { CHAPTERS } from './game3d/story3d';
import type { FlightInput, FlightSimState, SimHudSnapshot } from './game3d/types';

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const controllerRef = useRef<SaturnSceneController | null>(null);
  const inputRef = useRef<FlightInput>({
    left: false,
    right: false,
    up: false,
    down: false,
    boost: false,
  });

  const [progress, setProgress] = useState<PersistentProgress>(() => loadProgress());
  const [hud, setHud] = useState<SimHudSnapshot>(() => {
    const initial = loadProgress();
    return buildHudSnapshot(createInitialSimState(initial.discoveredLogIds));
  });

  const [settings, setSettings] = useState<GameSettings>(() => loadSettings());
  const settingsRef = useRef<GameSettings>(settings);
  const [dossierOpen, setDossierOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [creditsOpen, setCreditsOpen] = useState(false);
  const [contextLost, setContextLost] = useState(false);

  // Sync graphics, audio, and sensory settings cleanly without remounting WebGL
  useEffect(() => {
    settingsRef.current = settings;
    saveSettings(settings);
    audioEngine.setVolume(settings.volume);
    audioEngine.setMuted(settings.muted);
    controllerRef.current?.applySettings(settings);
  }, [settings]);

  // Sync body state attribute cleanly for game shell
  useEffect(() => {
    document.body.dataset.state =
      hud.mode === 'flying' || hud.mode === 'story' ? 'playing' : hud.mode;
  }, [hud.mode]);

  // Update ambient Web Audio biome soundscape
  useEffect(() => {
    const cfg = CHAPTERS[hud.chapterId];
    audioEngine.setAtmosphere(cfg.biome, hud.mode === 'flying' || hud.mode === 'story');
  }, [hud.chapterId, hud.mode]);

  const persistProgress = useCallback((state: FlightSimState, runComplete: boolean) => {
    setProgress((prev) => {
      const logs = new Set([...prev.discoveredLogIds, ...state.discoveredLogIds]);
      const endings = new Set<EndingId>(prev.unlockedEndings);
      if (state.ending) endings.add(state.ending.id);
      const next: PersistentProgress = {
        discoveredLogIds: Array.from(logs),
        unlockedEndings: Array.from(endings),
        bestMaxDepthKm: Math.max(prev.bestMaxDepthKm, Math.round(state.maxDepthKm)),
        runsCompleted: prev.runsCompleted + (runComplete ? 1 : 0),
      };
      saveProgress(next);
      return next;
    });
  }, []);

  // Mount Three.js WebGL scene ONCE outside React reconciliation
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const saved = loadProgress();
    const params = new URLSearchParams(window.location.search);
    const autostart = params.get('autostart') === '1';
    const rawChapter = params.get('chapter');
    const targetChapter =
      rawChapter && rawChapter in CHAPTERS
        ? (rawChapter as keyof typeof CHAPTERS)
        : 'upper_clouds';

    const initialSim = autostart
      ? enterChapter(createInitialSimState(saved.discoveredLogIds), targetChapter, undefined, true)
      : createInitialSimState(saved.discoveredLogIds);

    const controller = new SaturnSceneController(container, initialSim, {
      onHudUpdate: (snap) => setHud(snap),
      onStateEvent: (event, state) => {
        if (event === 'gate') {
          audioEngine.playLogChime();
          if (settingsRef.current.haptics && 'vibrate' in navigator) {
            navigator.vibrate(18);
          }
        } else if (event === 'hit') {
          audioEngine.playHullStrain();
          if (settingsRef.current.haptics && 'vibrate' in navigator) {
            navigator.vibrate([55, 25, 45]);
          }
        } else if (event === 'complete') {
          audioEngine.playLogChime();
          persistProgress(state, false);
        } else if (event === 'gameover') {
          audioEngine.playOutcome(Boolean(state.ending?.isVictory));
          persistProgress(state, true);
        }
      },
      onContextLost: () => setContextLost(true),
    });

    controller.applySettings(settingsRef.current);
    controllerRef.current = controller;
    setHud(buildHudSnapshot(initialSim));

    return () => {
      controller.dispose();
      controllerRef.current = null;
    };
  }, [persistProgress]);

  const clearInputs = useCallback(() => {
    inputRef.current = { left: false, right: false, up: false, down: false, boost: false };
    controllerRef.current?.setInput(inputRef.current);
  }, []);

  const handleStartMission = useCallback(() => {
    audioEngine.unlock();
    audioEngine.playClick(1.1);
    setDossierOpen(false);
    clearInputs();
    const next = startNewMission(progress.discoveredLogIds);
    controllerRef.current?.syncSimState(next);
    persistProgress(next, false);
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
  }, [clearInputs, persistProgress, progress.discoveredLogIds]);

  const handleBeginFlight = useCallback(() => {
    const ctrl = controllerRef.current;
    if (!ctrl) return;
    audioEngine.unlock();
    audioEngine.playClick(1.15);
    clearInputs();
    const next = beginFlyingChapter(ctrl.getSimState());
    ctrl.syncSimState(next);
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
  }, [clearInputs]);

  const handleSelectChoice = useCallback(
    (choiceId: string) => {
      const ctrl = controllerRef.current;
      if (!ctrl) return;
      audioEngine.unlock();
      audioEngine.playClick(1.0);
      clearInputs();
      const next = selectChapterChoice(ctrl.getSimState(), choiceId);
      ctrl.syncSimState(next);
      persistProgress(next, next.mode === 'gameover');
      if (next.mode === 'gameover') {
        audioEngine.playOutcome(Boolean(next.ending?.isVictory));
      }
    },
    [clearInputs, persistProgress],
  );

  const handleTogglePause = useCallback(() => {
    const ctrl = controllerRef.current;
    if (!ctrl) return;
    setDossierOpen(false);
    const cur = ctrl.getSimState();
    if (cur.mode === 'flying' || cur.mode === 'story') {
      clearInputs();
      ctrl.syncSimState({ ...cur, mode: 'paused' });
      audioEngine.playClick(0.85);
    } else if (cur.mode === 'paused') {
      const resumeMode = cur.entities.length > 0 || cur.collected > 0 ? 'flying' : 'story';
      ctrl.syncSimState({ ...cur, mode: resumeMode });
      audioEngine.playClick(1.05);
    }
  }, [clearInputs]);

  const handleReturnTitle = useCallback(() => {
    const ctrl = controllerRef.current;
    if (!ctrl) return;
    audioEngine.playClick(0.9);
    setDossierOpen(false);
    clearInputs();
    ctrl.syncSimState(createInitialSimState(progress.discoveredLogIds));
  }, [clearInputs, progress.discoveredLogIds]);

  const handleToggleMute = useCallback(() => {
    audioEngine.unlock();
    setSettings((prev) => ({ ...prev, muted: !prev.muted }));
  }, []);

  const handleTouchInput = useCallback(
    (key: keyof FlightInput, pressed: boolean) => {
      inputRef.current = { ...inputRef.current, [key]: pressed };
      controllerRef.current?.setInput(inputRef.current);
      if (pressed && key === 'boost') {
        audioEngine.playThrusterPulse();
      }
    },
    [],
  );

  // Unified keyboard listener (flight controls + story/menu shortcuts)
  useEffect(() => {
    const updateKey = (e: KeyboardEvent, down: boolean) => {
      const k = e.key.toLowerCase();
      if (k === 'arrowleft' || k === 'a') {
        if (hud.mode === 'flying') e.preventDefault();
        inputRef.current.left = down;
        controllerRef.current?.setInput({ ...inputRef.current });
      } else if (k === 'arrowright' || k === 'd') {
        if (hud.mode === 'flying') e.preventDefault();
        inputRef.current.right = down;
        controllerRef.current?.setInput({ ...inputRef.current });
      } else if (k === 'arrowup' || k === 'w') {
        if (hud.mode === 'flying') e.preventDefault();
        inputRef.current.up = down;
        controllerRef.current?.setInput({ ...inputRef.current });
      } else if (k === 'arrowdown' || k === 's') {
        if (hud.mode === 'flying') e.preventDefault();
        inputRef.current.down = down;
        controllerRef.current?.setInput({ ...inputRef.current });
      } else if (e.code === 'Space' || k === 'shift') {
        if (hud.mode === 'flying') {
          e.preventDefault();
          if (down && !inputRef.current.boost) audioEngine.playThrusterPulse();
          inputRef.current.boost = down;
          controllerRef.current?.setInput({ ...inputRef.current });
        }
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (creditsOpen) {
        if (e.key === 'Escape') {
          e.preventDefault();
          setCreditsOpen(false);
        }
        return;
      }

      if (settingsOpen) {
        if (e.key === 'Escape') {
          e.preventDefault();
          setSettingsOpen(false);
        }
        return;
      }

      if (dossierOpen) {
        if (e.key === 'Escape' || e.key.toLowerCase() === 'l') {
          e.preventDefault();
          setDossierOpen(false);
        }
        return;
      }

      if (hud.mode === 'title' && (e.key === 'Enter' || e.code === 'Space')) {
        e.preventDefault();
        handleStartMission();
        return;
      }

      if (hud.mode === 'story' && hud.storyStage === 'intro' && (e.key === 'Enter' || e.code === 'Space')) {
        e.preventDefault();
        handleBeginFlight();
        return;
      }

      if (hud.mode === 'story' && hud.storyStage === 'complete') {
        const idx = Number(e.key) - 1;
        const choices = CHAPTERS[hud.chapterId].completeChoices ?? [];
        if (idx >= 0 && idx < choices.length) {
          e.preventDefault();
          handleSelectChoice(choices[idx].id);
          return;
        }
      }

      if (e.key.toLowerCase() === 'm') {
        handleToggleMute();
        return;
      }
      if (e.key.toLowerCase() === 'l') {
        e.preventDefault();
        setDossierOpen(true);
        return;
      }
      if (e.key === 'Escape' || e.key.toLowerCase() === 'p') {
        if (hud.mode === 'flying' || hud.mode === 'story' || hud.mode === 'paused') {
          e.preventDefault();
          handleTogglePause();
        }
        return;
      }
      if (hud.mode === 'gameover' && e.key.toLowerCase() === 'r') {
        e.preventDefault();
        handleStartMission();
        return;
      }

      updateKey(e, true);
    };

    const onKeyUp = (e: KeyboardEvent) => updateKey(e, false);

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', clearInputs);
    document.addEventListener('visibilitychange', clearInputs);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', clearInputs);
      document.removeEventListener('visibilitychange', clearInputs);
    };
  }, [
    clearInputs,
    creditsOpen,
    dossierOpen,
    handleBeginFlight,
    handleSelectChoice,
    handleStartMission,
    handleToggleMute,
    handleTogglePause,
    hud.chapterId,
    hud.mode,
    hud.storyStage,
    settingsOpen,
  ]);

  const endSnapshot = useMemo<RunSnapshot | null>(() => {
    if (hud.mode !== 'gameover' || !hud.ending) return null;
    const atmo = computeAtmosphere(hud.maxDepthKm);
    return {
      ending: hud.ending,
      maxDepthKm: hud.maxDepthKm,
      peakPressureFormatted: atmo.pressureFormatted,
      peakPressureUnit: atmo.pressureUnit,
      logsFound: hud.discoveredLogIds.length,
      totalLogs: SCIENCE_LOGS.length,
      turnsTaken: hud.collected,
      stats: hud.stats,
      defeatReason: hud.defeatReason,
    };
  }, [hud]);

  return (
    <main className="relative h-full w-full overflow-hidden bg-[#0b0d12]">
      {/* Isolated Three.js WebGL mount container */}
      <div ref={mountRef} className="fixed inset-0 z-0" />

      {/* Graceful fallback notice if WebGL context is lost */}
      {contextLost && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0b0d12] p-6 text-center">
          <div>
            <h2 className="font-display text-2xl text-[#f3ead8]">3D Renderer Interrupted</h2>
            <p className="mt-2 text-sm text-[#c7bba7]">Reload the page to restore the WebGL scene.</p>
          </div>
        </div>
      )}

      {/* Subtle peripheral impact flash (respects sensory Flash setting) */}
      {hud.damageFlash > 0.05 && settings.flashLevel !== 'off' && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-10"
          style={{
            boxShadow: `inset 0 0 110px rgba(226, 109, 90, ${Math.min(
              settings.flashLevel === 'soft' ? 0.25 : 0.65,
              hud.damageFlash * (settings.flashLevel === 'soft' ? 0.25 : 0.65),
            )})`,
          }}
        />
      )}

      {/* TITLE SCREEN over live 3D Saturn & Aurelia-7 flyover */}
      {hud.mode === 'title' && (
        <>
          <div
            aria-hidden="true"
            className="pointer-events-none fixed inset-0 z-10"
            style={{
              background:
                'linear-gradient(90deg, rgba(8,10,16,0.8) 0%, rgba(8,10,16,0.45) 36%, rgba(8,10,16,0.0) 68%), linear-gradient(to top, rgba(8,10,16,0.65) 0%, transparent 24%)',
            }}
          />
          <div className="pointer-events-none relative z-20 flex h-full w-full flex-col justify-between px-6 py-8 sm:px-12 sm:py-12 lg:px-16">
          <div className="flex flex-wrap items-center justify-end gap-4">
            <div className="pointer-events-auto flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  audioEngine.unlock();
                  setSettingsOpen(true);
                }}
                aria-label="Open graphics and sensory settings"
                className="flex h-8 cursor-pointer items-center gap-1.5 rounded border border-[#f3ead8]/22 bg-[#0b0d12]/65 px-3 font-mono text-xs text-[#dfd5c3] transition-colors hover:border-[#e0a94f]/65 hover:text-[#f0c674]"
              >
                <Settings className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Settings</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  audioEngine.unlock();
                  setCreditsOpen(true);
                }}
                aria-label="Open credits"
                className="flex h-8 cursor-pointer items-center gap-1.5 rounded border border-[#f3ead8]/22 bg-[#0b0d12]/65 px-3 font-mono text-xs text-[#dfd5c3] transition-colors hover:border-[#f5a623]/65 hover:text-[#f5a623]"
              >
                <Award className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Credits</span>
              </button>
            </div>
            <div className="font-mono text-xs tracking-wide text-[#dfd5c3] tabular-nums">
              <span>
                {progress.discoveredLogIds.length}/{SCIENCE_LOGS.length} Science Logs
              </span>
              {progress.unlockedEndings.length > 0 && (
                <>
                  <span className="mx-2 text-[#f3ead8]/35" aria-hidden="true">·</span>
                  <span>{progress.unlockedEndings.length}/5 Endings</span>
                </>
              )}
            </div>
          </div>

          <div
            className="pointer-events-auto max-w-lg rounded-lg px-2 py-2"
            style={{ textShadow: '0 2px 24px rgba(7,9,13,0.92)' }}
          >
            <div className="mb-4 flex items-center gap-3 text-[#e0a94f]">
              <svg width="46" height="22" viewBox="0 0 46 22" fill="none" aria-hidden="true">
                <ellipse
                  cx="23"
                  cy="11"
                  rx="20"
                  ry="4.5"
                  transform="rotate(-14 23 11)"
                  stroke="#e0a94f"
                  strokeWidth="1.4"
                  opacity="0.9"
                />
                <circle cx="23" cy="11" r="6.5" fill="#0b0d12" stroke="#f3ead8" strokeWidth="1.5" />
              </svg>
              <span className="font-mono text-xs tracking-widest text-[#e0a94f] uppercase">
                3D Saturn Survival Story
              </span>
            </div>

            <h1
              className="font-display text-5xl font-semibold leading-[1.03] tracking-tight text-[#f3ead8] sm:text-6xl lg:text-7xl"
              style={{ textWrap: 'balance' }}
            >
              Below the Rings
            </h1>

            <p className="mt-4 max-w-md text-base leading-relaxed text-[#e6dcc9] sm:text-lg">
              Pilot Aurelia-7 through Saturn’s crushing hydrogen storms with no solid ground below—and choose your escape to Enceladus or Titan.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <button
                type="button"
                data-start="true"
                onClick={handleStartMission}
                className="min-h-[48px] cursor-pointer whitespace-nowrap rounded bg-[#e0a94f] px-7 py-3 text-sm font-semibold tracking-wide text-[#0b0d12] transition-colors hover:bg-[#f0c674]"
              >
                Begin Descent
              </button>

              <button
                type="button"
                onClick={() => {
                  audioEngine.unlock();
                  setDossierOpen(true);
                }}
                className="min-h-[48px] cursor-pointer whitespace-nowrap rounded border border-[#f3ead8]/30 bg-[#0b0d12]/65 px-6 py-3 text-sm font-medium text-[#f3ead8] transition-colors hover:border-[#e0a94f]/70 hover:text-[#f0c674]"
              >
                Science Dossier
              </button>
            </div>
          </div>

          <p
            className="font-mono text-xs text-[#cfc4b2]"
            style={{ textShadow: '0 2px 12px rgba(7,9,13,0.95)' }}
          >
            Enter Start <span className="mx-1.5 text-[#f3ead8]/35" aria-hidden="true">·</span> WASD / Arrows Fly <span className="mx-1.5 text-[#f3ead8]/35" aria-hidden="true">·</span> Space Boost <span className="mx-1.5 text-[#f3ead8]/35" aria-hidden="true">·</span> Esc Pause
          </p>
          </div>
        </>
      )}

      {/* ACTIVE 3D HUD */}
      {hud.mode !== 'title' && (
        <Game3DHud
          hud={hud}
          muted={settings.muted}
          highContrastHud={settings.highContrastHud}
          onToggleMute={handleToggleMute}
          onOpenPause={handleTogglePause}
          onOpenDossier={() => setDossierOpen(true)}
          onOpenSettings={() => setSettingsOpen(true)}
          onRestart={handleStartMission}
          onTouchInput={handleTouchInput}
        />
      )}

      {/* STORYLINE BEAT OVERLAY (chapter intro & branching crossroads) */}
      {hud.mode === 'story' && !dossierOpen && !settingsOpen && !creditsOpen && (
        <StoryOverlay
          chapterId={hud.chapterId}
          stage={hud.storyStage}
          hud={hud}
          onBeginFlight={handleBeginFlight}
          onSelectChoice={handleSelectChoice}
          onOpenDossier={() => setDossierOpen(true)}
        />
      )}

      {/* PAUSE MODAL */}
      {hud.mode === 'paused' && !dossierOpen && !settingsOpen && !creditsOpen && (
        <PauseModal
          onResume={handleTogglePause}
          onRestart={handleStartMission}
          onOpenSettings={() => setSettingsOpen(true)}
          onOpenCredits={() => setCreditsOpen(true)}
          onReturnTitle={handleReturnTitle}
        />
      )}

      {/* ENDING MODAL */}
      {hud.mode === 'gameover' && endSnapshot && !dossierOpen && !settingsOpen && !creditsOpen && (
        <EndingModal
          snapshot={endSnapshot}
          unlockedEndingsCount={progress.unlockedEndings.length}
          onPlayAgain={handleStartMission}
          onOpenDossier={() => setDossierOpen(true)}
          onReturnTitle={handleReturnTitle}
        />
      )}

      {/* SCIENCE DOSSIER */}
      {dossierOpen && (
        <DossierModal
          discoveredLogIds={Array.from(
            new Set([...progress.discoveredLogIds, ...hud.discoveredLogIds]),
          )}
          unlockedEndings={progress.unlockedEndings}
          bestMaxDepthKm={Math.max(progress.bestMaxDepthKm, hud.maxDepthKm)}
          onClose={() => setDossierOpen(false)}
        />
      )}

      {/* GRAPHICS & SENSORY SETTINGS MODAL */}
      {settingsOpen && (
        <SettingsModal
          settings={settings}
          onChange={setSettings}
          onClose={() => setSettingsOpen(false)}
        />
      )}

      {/* CREDITS MODAL */}
      {creditsOpen && <CreditsModal onClose={() => setCreditsOpen(false)} />}
    </main>
  );
}
