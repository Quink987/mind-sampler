import { useEffect, useRef, useState } from "react";
import * as Tone from "tone";

const SOLFEGGIO_FREQUENCIES = [
  { hz: 174, label: "174 Hz", meaning: "Ground / body relief" },
  { hz: 285, label: "285 Hz", meaning: "Repair / tissue awareness" },
  { hz: 396, label: "396 Hz", meaning: "Release / fear weight" },
  { hz: 417, label: "417 Hz", meaning: "Change / reset" },
  { hz: 432, label: "432 Hz", meaning: "Natural tuning / center" },
  { hz: 528, label: "528 Hz", meaning: "Heart / transformation" },
  { hz: 639, label: "639 Hz", meaning: "Connection / harmony" },
  { hz: 741, label: "741 Hz", meaning: "Clarity / expression" },
  { hz: 852, label: "852 Hz", meaning: "Intuition / inner signal" },
  { hz: 963, label: "963 Hz", meaning: "Crown / unity" },
];

const BRAINWAVE_BANDS = [
  { id: "gamma", label: "Gamma", color: "#8b5cf6", base: 0.45, speed: 1.9 },
  { id: "beta", label: "Beta", color: "#3b82f6", base: 0.42, speed: 1.45 },
  { id: "alpha", label: "Alpha", color: "#84cc16", base: 0.52, speed: 1.05 },
  { id: "theta", label: "Theta", color: "#f97316", base: 0.58, speed: 0.72 },
  { id: "delta", label: "Delta", color: "#ef4444", base: 0.62, speed: 0.42 },
];

const GRAPH_FREQUENCIES = [174, 285, 396, 417, 432, 528, 639, 741, 852, 963];

const BRAINWAVE_SOCKET_URL = "ws://127.0.0.1:8000/ws/brainwaves";

const INDICATORS = [
  { id: "bottom-breath", label: "Bottom Breath", detail: "empty / low point", hotkey: "F" },
  { id: "top-breath", label: "Top Breath", detail: "full / high point", hotkey: "J" },
  { id: "breath-catch", label: "Breath Catch", detail: "catch / pressure / tight shift", hotkey: "C" },
  { id: "mind-jump", label: "Mind Jump", detail: "sudden thought / attention shift", hotkey: "M" },
  { id: "yawn", label: "Yawn", detail: "yawn cycle / reset / release", hotkey: "Y" },
];

const MARKER_ICONS = {
  "bottom-breath": "F",
  "top-breath": "J",
  "breath-catch": "C",
  "mind-jump": "M",
  yawn: "Y",
  "session-start": "●",
  "session-stop": "■",
  "tone-on": "♪",
  "tone-off": "×",
};

function formatTime(seconds = 0) {
  const safeSeconds = Math.max(0, seconds);
  const mins = Math.floor(safeSeconds / 60);
  const secs = Math.floor(safeSeconds % 60);
  const ms = Math.floor((safeSeconds % 1) * 1000);

  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}.${String(ms).padStart(3, "0")}`;
}

function clamp(value, min = 0, max = 1) {
  return Math.min(max, Math.max(min, value));
}

function createBrainwavePoint(timeSeconds) {
  const point = {
    time: timeSeconds,
  };

  BRAINWAVE_BANDS.forEach((band, index) => {
    const waveA = Math.sin(timeSeconds * band.speed + index * 0.9) * 0.15;
    const waveB = Math.sin(timeSeconds * (band.speed * 0.37) + index * 1.7) * 0.08;
    const noise = (Math.random() - 0.5) * 0.05;

    point[band.id] = clamp(band.base + waveA + waveB + noise, 0.06, 0.94);
  });

  return point;
}

function BrainwaveWriterSquare({
  brainwaveData,
  eventLog,
  sessionRunning,
  sessionStart,
  stoppedSessionSeconds,
  now,
}) {
  const windowSeconds = 20;
  const currentTimeSeconds =
    sessionRunning && sessionStart
      ? (now - sessionStart) / 1000
      : stoppedSessionSeconds;

  const visibleData = brainwaveData.filter(
    (point) => point.time >= currentTimeSeconds - windowSeconds
  );

  const visibleEvents = eventLog
    .filter((event) => event.sessionTime >= currentTimeSeconds - windowSeconds)
    .filter((event) => MARKER_ICONS[event.eventId]);

  function pointsForBand(bandId) {
    if (visibleData.length === 0) return "";

    return visibleData
      .map((point) => {
        const age = currentTimeSeconds - point.time;
        const x = 96 - (age / windowSeconds) * 96;
        const y = 90 - point[bandId] * 74;

        return `${clamp(x, 0, 96).toFixed(2)},${clamp(y, 8, 92).toFixed(2)}`;
      })
      .join(" ");
  }

  return (
    <div style={styles.writerShell}>
      <div style={styles.frequencyColumn}>
        {GRAPH_FREQUENCIES.slice().reverse().map((hz) => (
          <div key={hz} style={styles.frequencyLabel}>
            {hz}
          </div>
        ))}
      </div>

      <div style={styles.writerSquare}>

        {GRAPH_FREQUENCIES.map((hz, index) => (
          <div
            key={hz}
            style={{
              ...styles.horizontalGridLine,
              top: `${(index / (GRAPH_FREQUENCIES.length - 1)) * 100}%`,
            }}
          />
        ))}

        <svg viewBox="0 0 100 100" preserveAspectRatio="none" style={styles.waveSvg}>
          {BRAINWAVE_BANDS.map((band) => (
            <polyline
              key={band.id}
              points={pointsForBand(band.id)}
              fill="none"
              stroke={band.color}
              strokeWidth=".75"
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity="0.92"
            />
          ))}
        </svg>

        {visibleEvents.map((event) => {
          const age = currentTimeSeconds - event.sessionTime;
          const left = 96 - (age / windowSeconds) * 96;

          return (
            <div
              key={event.id}
              style={{
                ...styles.marker,
                left: `${clamp(left, 0, 96)}%`,
              }}
              title={`${event.label} at ${event.readableTime}`}
            >
              <div style={styles.markerLine} />
              <div style={styles.markerBubble}>{MARKER_ICONS[event.eventId] || "•"}</div>
            </div>
          );
        })}

        <div style={styles.writerBottomText}>older data scrolls left ← newest stays near the right edge</div>
      </div>
    </div>
  );
}

function SolfeggioTogglePanel({ activeTones, toggleSolfeggioTone }) {
  return (
    <section style={styles.tonePanel}>
      <p style={styles.cardLabel}>Solfeggio Buttons</p>
      <h2 style={styles.cardTitle}>Click to Play / Click Again to Stop</h2>

      <div style={styles.frequencyGrid}>
        {SOLFEGGIO_FREQUENCIES.map((tone) => {
          const isActive = activeTones.includes(tone.hz);

          return (
            <button
              key={tone.hz}
              type="button"
              style={isActive ? styles.activeToneButton : styles.toneButton}
              onClick={() => toggleSolfeggioTone(tone)}
            >
              <strong>{tone.label}</strong>
              <span>{isActive ? "playing" : tone.meaning}</span>
            </button>
          );
        })}
      </div>

      <p style={styles.helpText}>
        Multiple tones can run at once. Use softer volume when stacking frequencies.
      </p>
    </section>
  );
}

function BrainwaveLegend() {
  return (
    <div style={styles.brainwaveLegend}>
      {BRAINWAVE_BANDS.map((band) => (
        <div key={band.id} style={styles.brainwaveRow}>
          <span style={{ ...styles.brainwaveDot, background: band.color }} />
          <span style={styles.brainwaveText}>{band.label}</span>
        </div>
      ))}
    </div>
  );
}

function MusicGridPage({ goBack }) {
  const rows = SOLFEGGIO_FREQUENCIES.slice().reverse();
  const steps = 16;

  const [grid, setGrid] = useState(() => rows.map(() => Array(steps).fill(false)));
  const [currentStep, setCurrentStep] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [bpm, setBpm] = useState(80);

  const synthRef = useRef(null);
  const intervalRef = useRef(null);

  async function startGridAudio() {
    await Tone.start();

    if (!synthRef.current) {
      synthRef.current = new Tone.PolySynth(Tone.Synth, {
        oscillator: { type: "sine" },
        envelope: {
          attack: 0.015,
          decay: 0.2,
          sustain: 0.15,
          release: 0.55,
        },
      }).toDestination();

      synthRef.current.volume.value = -12;
    }
  }

  async function toggleCell(rowIndex, stepIndex) {
    await startGridAudio();

    const hz = rows[rowIndex].hz;
    synthRef.current.triggerAttackRelease(hz, "8n");

    setGrid((prev) =>
      prev.map((row, r) =>
        row.map((cell, s) => (r === rowIndex && s === stepIndex ? !cell : cell))
      )
    );
  }

  async function toggleGridPlayback() {
    await startGridAudio();

    if (isPlaying) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
      setIsPlaying(false);
      setCurrentStep(0);
      return;
    }

    setIsPlaying(true);
    const stepMs = (60 / bpm / 4) * 1000;

    intervalRef.current = setInterval(() => {
      setCurrentStep((previousStep) => {
        const nextStep = (previousStep + 1) % steps;

        grid.forEach((row, rowIndex) => {
          if (row[nextStep]) {
            synthRef.current.triggerAttackRelease(rows[rowIndex].hz, "8n");
          }
        });

        return nextStep;
      });
    }, stepMs);
  }

  function clearGrid() {
    setGrid(rows.map(() => Array(steps).fill(false)));
    setCurrentStep(0);
  }

  useEffect(() => {
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
      if (synthRef.current) synthRef.current.dispose();
    };
  }, []);

  return (
    <main style={styles.page}>
      <section style={styles.header}>
        <div>
          <p style={styles.kicker}>Music Creation</p>
          <h1 style={styles.title}>Solfeggio MIDI Grid</h1>
          <p style={styles.subtitle}>
            Click squares to place tones. Later this can become sample chopping, dubstep textures, and breath-driven music.
          </p>
        </div>

        <button type="button" style={styles.secondaryButton} onClick={goBack}>
          Back to Mind Sampler
        </button>
      </section>

      <section style={styles.musicPage}>
        <div style={styles.musicHeader}>
          <div style={styles.controlsRowSmall}>
            <button type="button" style={styles.primaryButton} onClick={toggleGridPlayback}>
              {isPlaying ? "Stop Grid" : "Play Grid"}
            </button>

            <button type="button" style={styles.secondaryButton} onClick={clearGrid}>
              Clear
            </button>
          </div>

          <label style={styles.sliderLabel}>
            BPM: {bpm}
            <input
              type="range"
              min="40"
              max="160"
              step="1"
              value={bpm}
              onChange={(event) => setBpm(Number(event.target.value))}
            />
          </label>
        </div>

        <div style={styles.midiGrid}>
          {rows.map((row, rowIndex) => (
            <div key={row.hz} style={styles.midiRow}>
              <div style={styles.midiLabel}>{row.label}</div>

              {Array.from({ length: steps }).map((_, stepIndex) => {
                const isActive = grid[rowIndex][stepIndex];
                const isCurrent = currentStep === stepIndex;

                return (
                  <button
                    key={stepIndex}
                    type="button"
                    style={{
                      ...styles.midiCell,
                      ...(isActive ? styles.midiCellActive : {}),
                      ...(isCurrent ? styles.midiCellCurrent : {}),
                    }}
                    onClick={() => toggleCell(rowIndex, stepIndex)}
                    title={`${row.label} step ${stepIndex + 1}`}
                  />
                );
              })}
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}

export default function App() {
  const [activePage, setActivePage] = useState("mind");
  const [audioReady, setAudioReady] = useState(false);
  const [sessionRunning, setSessionRunning] = useState(false);
  const [pendingSessionReview, setPendingSessionReview] = useState(false);
  const [savedSessions, setSavedSessions] = useState(() => {
    const saved = localStorage.getItem("mindSamplerSavedSessions");
    return saved ? JSON.parse(saved) : [];
  });

  const [sessionStart, setSessionStart] = useState(null);
  const [stoppedSessionSeconds, setStoppedSessionSeconds] = useState(0);
  const [now, setNow] = useState(Date.now());
  const [eventLog, setEventLog] = useState([]);
  const [brainwaveData, setBrainwaveData] = useState([]);
  const [brainwaveConnection, setBrainwaveConnection] = useState("bridge waiting for session");

  const activeToneRefs = useRef(new Map());
  const masterGainRef = useRef(null);
  const lastMarkerTimeRef = useRef(Date.now());

  const sessionSeconds =
    sessionRunning && sessionStart ? (now - sessionStart) / 1000 : stoppedSessionSeconds;

  const activeTones = Array.from(activeToneRefs.current.keys());

  useEffect(() => {
    localStorage.setItem("mindSamplerSavedSessions", JSON.stringify(savedSessions));
  }, [savedSessions]);

  useEffect(() => {
    const timer = setInterval(() => {
      setNow(Date.now());
    }, 50);

    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!sessionRunning || !sessionStart) {
      if (!sessionRunning) {
        setBrainwaveConnection("bridge waiting for session");
      }
      return;
    }

    let socket;
    let reconnectTimer;
    let isActive = true;

    function appendBrainwavePoint(rawPoint) {
      const timeSeconds = (Date.now() - sessionStart) / 1000;

      const nextPoint = {
        time: timeSeconds,
        gamma: clamp(Number(rawPoint.gamma ?? 0.45), 0.06, 0.94),
        beta: clamp(Number(rawPoint.beta ?? 0.42), 0.06, 0.94),
        alpha: clamp(Number(rawPoint.alpha ?? 0.52), 0.06, 0.94),
        theta: clamp(Number(rawPoint.theta ?? 0.58), 0.06, 0.94),
        delta: clamp(Number(rawPoint.delta ?? 0.62), 0.06, 0.94),
      };

      setBrainwaveData((previous) => {
        const next = [...previous, nextPoint];
        return next.filter((point) => point.time >= timeSeconds - 25);
      });
    }

    function connectBrainwaveBridge() {
      setBrainwaveConnection("connecting to local bridge...");
      socket = new WebSocket(BRAINWAVE_SOCKET_URL);

      socket.onopen = () => {
        if (!isActive) return;
        setBrainwaveConnection("connected to local bridge");
      };

      socket.onmessage = (message) => {
        if (!isActive) return;

        try {
          const data = JSON.parse(message.data);
          appendBrainwavePoint(data);
        } catch {
          setBrainwaveConnection("bridge sent unreadable data");
        }
      };

      socket.onerror = () => {
        if (!isActive) return;
        setBrainwaveConnection("bridge error - check server.py terminal");
      };

      socket.onclose = () => {
        if (!isActive) return;
        setBrainwaveConnection("bridge closed - retrying...");
        reconnectTimer = setTimeout(connectBrainwaveBridge, 1500);
      };
    }

    connectBrainwaveBridge();

    return () => {
      isActive = false;
      clearTimeout(reconnectTimer);
      if (socket) socket.close();
    };
  }, [sessionRunning, sessionStart]);

  useEffect(() => {
    function handleKeyDown(event) {
      const tagName = event.target.tagName?.toLowerCase();

      if (tagName === "input" || tagName === "textarea" || tagName === "select") {
        return;
      }

      const key = event.key.toLowerCase();

      if (key === "f") addEvent("bottom-breath", "Bottom Breath", "indicator", "empty / low point");
      if (key === "j") addEvent("top-breath", "Top Breath", "indicator", "full / high point");
      if (key === "c") addEvent("breath-catch", "Breath Catch", "indicator", "catch / pressure / tight shift");      if (key === "m") addEvent("mind-jump", "Mind Jump", "indicator", "sudden thought / dopamine pull / shift");
      if (key === "y") addEvent("yawn", "Yawn", "indicator", "yawn cycle / reset / release");
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  });

  useEffect(() => {
    function cleanup() {
      stopAllTones();
    }

    window.addEventListener("beforeunload", cleanup);

    return () => {
      window.removeEventListener("beforeunload", cleanup);
      cleanup();
    };
  }, []);

  async function startAudio() {
    await Tone.start();

    if (!masterGainRef.current) {
      masterGainRef.current = new Tone.Gain(0.12).toDestination();
    }

    setAudioReady(true);
  }

  function addEvent(eventId, label, type = "indicator", detail = "") {
    const timestamp = Date.now();
    const sessionTime = sessionStart ? (timestamp - sessionStart) / 1000 : 0;
    const reactionTimeMs = timestamp - lastMarkerTimeRef.current;

    lastMarkerTimeRef.current = timestamp;

    const event = {
      id: crypto.randomUUID(),
      eventId,
      label,
      type,
      detail,
      sessionTime,
      readableTime: formatTime(sessionTime),
      reactionTimeMs,
      activeTones: Array.from(activeToneRefs.current.keys()),
      createdAt: new Date(timestamp).toISOString(),
    };

    setEventLog((previous) => [event, ...previous]);
  }

  async function startSession() {
    if (!audioReady) await startAudio();

    const time = Date.now();
    setSessionStart(time);
    setStoppedSessionSeconds(0);
    setSessionRunning(true);
    setPendingSessionReview(false);
    setEventLog([]);
    setBrainwaveData([]);
    lastMarkerTimeRef.current = time;

    addEvent("session-start", "Session Start", "session", "Started tracking session");
  }

  function stopSession() {
    const finalSeconds = sessionStart ? (Date.now() - sessionStart) / 1000 : 0;

    setStoppedSessionSeconds(finalSeconds);
    setSessionRunning(false);
    stopAllTones();

    addEvent("session-stop", "Session Stop", "session", "Stopped tracking session");
    setPendingSessionReview(true);
  }

  function saveCurrentSession() {
    const session = {
      id: crypto.randomUUID(),
      savedAt: new Date().toISOString(),
      durationSeconds: sessionSeconds,
      durationReadable: formatTime(sessionSeconds),
      events: eventLog.slice().reverse(),
      brainwaveData,
    };

    setSavedSessions((previous) => [session, ...previous]);
    setPendingSessionReview(false);
    setEventLog([]);
    setBrainwaveData([]);
    setSessionStart(null);
    setStoppedSessionSeconds(0);
  }

  function deleteCurrentSession() {
    setPendingSessionReview(false);
    setEventLog([]);
    setBrainwaveData([]);
    setSessionStart(null);
    setStoppedSessionSeconds(0);
  }

  async function toggleSolfeggioTone(tone) {
    if (!audioReady) await startAudio();

    const existing = activeToneRefs.current.get(tone.hz);

    if (existing) {
      try {
        existing.stop();
      } catch {
        // Safe to ignore if already stopped.
      }

      try {
        existing.dispose();
      } catch {
        // Safe to ignore if already disposed.
      }

      activeToneRefs.current.delete(tone.hz);
      addEvent("tone-off", `${tone.label} Off`, "tone", tone.meaning);
      setNow(Date.now());
      return;
    }

    const oscillator = new Tone.Oscillator({
      frequency: tone.hz,
      type: "sine",
    }).connect(masterGainRef.current);

    oscillator.start();
    activeToneRefs.current.set(tone.hz, oscillator);
    addEvent("tone-on", `${tone.label} On`, "tone", tone.meaning);
    setNow(Date.now());
  }

  function stopAllTones() {
    activeToneRefs.current.forEach((oscillator) => {
      try {
        oscillator.stop();
      } catch {
        // Safe to ignore.
      }

      try {
        oscillator.dispose();
      } catch {
        // Safe to ignore.
      }
    });

    activeToneRefs.current.clear();
    setNow(Date.now());
  }

  function exportCurrentSession() {
    const data = {
      project: "MindSampler Brainwave Bridge Session",
      exportedAt: new Date().toISOString(),
      durationSeconds: sessionSeconds,
      events: eventLog.slice().reverse(),
      brainwaveData,
      savedSessionsCount: savedSessions.length,
    };

    const blob = new Blob([JSON.stringify(data, null, 2)], {
      type: "application/json",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = `mind-sampler-session-${Date.now()}.json`;
    link.click();

    URL.revokeObjectURL(url);
  }

  if (activePage === "music") {
    return <MusicGridPage goBack={() => setActivePage("mind")} />;
  }

  return (
    <main style={styles.page}>
      <section style={styles.header}>
        <div>
          <p style={styles.kicker}>MindSampler</p>
          <h1 style={styles.title}>Brainwave Breath Writer</h1>
          <p style={styles.subtitle}>
            Alpha, beta, gamma, theta, and delta lines write from a local brainwave bridge. Right now the bridge sends test data; later the Muse SDK can replace the test source.
          </p>
          <p style={styles.connectionPill}>Brainwave bridge: {brainwaveConnection}</p>
        </div>

        <div style={styles.statusBox}>
          <p style={styles.statusLabel}>Session</p>
          <p style={styles.statusTime}>{formatTime(sessionSeconds)}</p>
          <p style={styles.statusSmall}>{sessionRunning ? "tracking" : "not started"}</p>
        </div>
      </section>

      <section style={styles.topControls}>
        <button type="button" style={styles.primaryButton} onClick={startAudio}>
          {audioReady ? "Audio Ready" : "Start Audio"}
        </button>

        <button
          type="button"
          style={sessionRunning ? styles.dangerButton : styles.primaryButton}
          onClick={sessionRunning ? stopSession : startSession}
        >
          {sessionRunning ? "■ Stop Session" : "Start Session"}
        </button>

        <button type="button" style={styles.secondaryButton} onClick={stopAllTones}>
          Stop All Tones
        </button>

        <button type="button" style={styles.musicButton} onClick={() => setActivePage("music")}>
          ♪ Music
        </button>
      </section>

      {pendingSessionReview && (
        <section style={styles.reviewBox}>
          <div>
            <p style={styles.cardLabel}>Session Complete</p>
            <h2 style={styles.cardTitle}>Save or delete this session?</h2>
            <p style={styles.subtitle}>
              This session has {eventLog.length} markers and lasted {formatTime(sessionSeconds)}.
            </p>
          </div>

          <div style={styles.controlsRowSmall}>
            <button type="button" style={styles.primaryButton} onClick={saveCurrentSession}>
              Save Session
            </button>

            <button type="button" style={styles.dangerButton} onClick={deleteCurrentSession}>
              Delete Session
            </button>
          </div>
        </section>
      )}

      <section style={styles.sketchPage}>
        <div style={styles.sketchHeader}>
          <h2 style={styles.sketchTitle}>Mind Sampler</h2>

          <div style={styles.sketchHeaderButtons}>
            <button
              type="button"
              style={styles.sketchIconButton}
              onClick={sessionRunning ? stopSession : startSession}
              title={sessionRunning ? "Stop Session" : "Start Session"}
            >
              {sessionRunning ? "■" : "▶"}
            </button>

            <button
              type="button"
              style={styles.sketchMusicButton}
              onClick={() => setActivePage("music")}
              title="Go to Music Page"
            >
              ♪ Music
            </button>
          </div>
        </div>

        <div style={styles.graphAndLegend}>
          <BrainwaveWriterSquare
            brainwaveData={brainwaveData}
            eventLog={eventLog}
            sessionRunning={sessionRunning}
            sessionStart={sessionStart}
            stoppedSessionSeconds={stoppedSessionSeconds}
            now={now}
          />

          <BrainwaveLegend />
        </div>

        <div style={styles.markerLegend}>
          {INDICATORS.map((indicator) => (
            <button
              key={indicator.id}
              type="button"
              style={styles.markerButton}
              onClick={() => addEvent(indicator.id, indicator.label, "indicator", indicator.detail)}
              disabled={!sessionRunning}
            >
              <strong>{indicator.hotkey}</strong>
              <span>{indicator.label}</span>
            </button>
          ))}
        </div>
      </section>

      <SolfeggioTogglePanel
        activeTones={activeTones}
        toggleSolfeggioTone={toggleSolfeggioTone}
      />

      <section style={styles.logSection}>
        <div style={styles.logHeader}>
          <div>
            <p style={styles.cardLabel}>Event Log</p>
            <h2 style={styles.cardTitle}>Markers + Tone Events</h2>
          </div>

          <button type="button" style={styles.secondaryButton} onClick={exportCurrentSession}>
            Export JSON
          </button>
        </div>

        <div style={styles.logTable}>
          {eventLog.map((event) => (
            <div key={event.id} style={styles.logRow}>
              <div>
                <strong>{event.label}</strong>
                <p>{event.detail}</p>
              </div>

              <div style={styles.logMeta}>
                <span>{event.readableTime}</span>
                <span>{event.reactionTimeMs} ms after last marker</span>
                <span>{event.activeTones.length} active tones</span>
              </div>
            </div>
          ))}

          {eventLog.length === 0 && (
            <p style={styles.emptyText}>
              Start a session, then press F, J, G, M, or Y to write markers.
            </p>
          )}
        </div>
      </section>
    </main>
  );
}

const styles = {
  page: {
    minHeight: "100vh",
    padding: "24px",
    background: "radial-gradient(circle at top, #162033 0%, #080b12 45%, #030407 100%)",
    color: "#f5f7ff",
    fontFamily: "Inter, system-ui, -apple-system, BlinkMacSystemFont, sans-serif",
  },

  header: {
    display: "flex",
    justifyContent: "space-between",
    gap: "20px",
    alignItems: "flex-start",
    marginBottom: "18px",
    flexWrap: "wrap",
  },

  kicker: {
    margin: 0,
    color: "#9dd6ff",
    letterSpacing: "0.12em",
    textTransform: "uppercase",
    fontSize: "12px",
  },

  title: {
    margin: "6px 0",
    fontSize: "34px",
    lineHeight: 1.05,
  },

  subtitle: {
    margin: 0,
    maxWidth: "760px",
    color: "#c6cee3",
  },

  connectionPill: {
    display: "inline-flex",
    margin: "12px 0 0",
    padding: "8px 12px",
    borderRadius: "999px",
    border: "1px solid rgba(255,255,255,0.12)",
    background: "rgba(255,255,255,0.07)",
    color: "#dfe5ff",
    fontSize: "13px",
    fontWeight: 800,
  },

  statusBox: {
    minWidth: "150px",
    padding: "16px",
    border: "1px solid rgba(255,255,255,0.12)",
    borderRadius: "18px",
    background: "rgba(255,255,255,0.07)",
    textAlign: "right",
  },

  statusLabel: {
    margin: 0,
    color: "#aab4d4",
    fontSize: "12px",
    textTransform: "uppercase",
  },

  statusTime: {
    margin: "6px 0",
    fontSize: "24px",
    fontWeight: 800,
  },

  statusSmall: {
    margin: 0,
    color: "#c6cee3",
  },

  topControls: {
    display: "flex",
    flexWrap: "wrap",
    gap: "10px",
    marginBottom: "18px",
  },

  controlsRowSmall: {
    display: "flex",
    flexWrap: "wrap",
    gap: "10px",
    marginTop: "12px",
  },

  primaryButton: {
    border: "none",
    borderRadius: "14px",
    padding: "12px 16px",
    background: "#d7f7ff",
    color: "#071018",
    fontWeight: 800,
    cursor: "pointer",
  },

  secondaryButton: {
    border: "1px solid rgba(255,255,255,0.14)",
    borderRadius: "14px",
    padding: "12px 16px",
    background: "rgba(255,255,255,0.08)",
    color: "#f5f7ff",
    fontWeight: 700,
    cursor: "pointer",
  },

  dangerButton: {
    border: "none",
    borderRadius: "14px",
    padding: "12px 16px",
    background: "#ff9b9b",
    color: "#250606",
    fontWeight: 800,
    cursor: "pointer",
  },

  musicButton: {
    border: "1px solid rgba(255,255,255,0.14)",
    borderRadius: "14px",
    padding: "12px 16px",
    background: "rgba(255,255,255,0.08)",
    color: "#f5f7ff",
    fontWeight: 800,
    cursor: "pointer",
  },

  reviewBox: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "16px",
    padding: "18px",
    marginBottom: "18px",
    border: "1px solid rgba(255,255,255,0.18)",
    borderRadius: "22px",
    background: "rgba(255,255,255,0.1)",
    boxShadow: "0 18px 50px rgba(0,0,0,0.25)",
    flexWrap: "wrap",
  },

  sketchPage: {
    padding: "18px",
    border: "1px solid rgba(255,255,255,0.12)",
    borderRadius: "22px",
    background: "rgba(255,255,255,0.075)",
    boxShadow: "0 18px 50px rgba(0,0,0,0.25)",
  },

  sketchHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "14px",
    marginBottom: "18px",
    flexWrap: "wrap",
  },

  sketchTitle: {
    margin: 0,
    fontSize: "30px",
    lineHeight: 1.1,
  },

  sketchHeaderButtons: {
    display: "flex",
    gap: "10px",
    alignItems: "center",
    flexWrap: "wrap",
  },

  sketchIconButton: {
    width: "46px",
    height: "46px",
    borderRadius: "12px",
    border: "1px solid rgba(255,255,255,0.14)",
    background: "rgba(255,255,255,0.08)",
    color: "#f5f7ff",
    fontSize: "18px",
    fontWeight: 800,
    cursor: "pointer",
  },

  sketchMusicButton: {
    borderRadius: "12px",
    border: "1px solid rgba(255,255,255,0.14)",
    background: "rgba(255,255,255,0.08)",
    color: "#f5f7ff",
    padding: "12px 14px",
    fontSize: "15px",
    fontWeight: 800,
    cursor: "pointer",
  },

  graphAndLegend: {
    display: "flex",
    gap: "18px",
    alignItems: "flex-start",
    flexWrap: "wrap",
  },

  writerShell: {
    display: "flex",
    gap: "12px",
    flex: "1 1 720px",
    minWidth: 0,
  },

  frequencyColumn: {
    width: "56px",
    display: "flex",
    flexDirection: "column",
    justifyContent: "space-between",
    paddingTop: "12px",
    paddingBottom: "20px",
  },

  frequencyLabel: {
    color: "#f5f7ff",
    fontSize: "14px",
    fontWeight: 700,
    lineHeight: 1,
  },

  writerSquare: {
    position: "relative",
    flex: 1,
    aspectRatio: "1 / 1",
    minHeight: "520px",
    border: "2px solid rgba(140,160,255,0.55)",
    borderRadius: "8px",
    background: "rgba(255,255,255,0.03)",
    overflow: "hidden",
  },

  writerTitle: {
    position: "absolute",
    top: "10px",
    left: "12px",
    zIndex: 3,
    padding: "7px 10px",
    borderRadius: "999px",
    background: "rgba(0,0,0,0.45)",
    color: "#c6cee3",
    fontSize: "12px",
  },

  rightEdgeLabel: {
    position: "absolute",
    top: "10px",
    right: "12px",
    zIndex: 3,
    padding: "7px 10px",
    borderRadius: "999px",
    background: "rgba(0,0,0,0.45)",
    color: "#c6cee3",
    fontSize: "12px",
  },

  horizontalGridLine: {
    position: "absolute",
    left: 0,
    right: 0,
    height: "1px",
    background: "rgba(255,255,255,0.10)",
    transform: "translateY(-0.5px)",
  },

  waveSvg: {
    position: "absolute",
    inset: 0,
    width: "100%",
    height: "100%",
    pointerEvents: "none",
  },

  marker: {
    position: "absolute",
    top: 0,
    bottom: 0,
    transform: "translateX(-50%)",
    zIndex: 4,
  },

  markerLine: {
    width: "2px",
    height: "100%",
    background: "rgba(255,255,255,0.72)",
    boxShadow: "0 0 12px rgba(255,255,255,0.35)",
  },

  markerBubble: {
    position: "absolute",
    top: "46px",
    left: "50%",
    transform: "translateX(-50%)",
    width: "30px",
    height: "30px",
    borderRadius: "999px",
    background: "#ffffff",
    color: "#071018",
    display: "grid",
    placeItems: "center",
    fontWeight: 900,
    fontSize: "13px",
    boxShadow: "0 8px 18px rgba(0,0,0,0.35)",
  },

  writerBottomText: {
    position: "absolute",
    left: "12px",
    right: "12px",
    bottom: "12px",
    zIndex: 3,
    padding: "10px",
    borderRadius: "14px",
    background: "rgba(0,0,0,0.45)",
    color: "#c6cee3",
    fontSize: "13px",
  },

  brainwaveLegend: {
    display: "flex",
    flexDirection: "column",
    gap: "10px",
    minWidth: "150px",
    alignSelf: "flex-start",
    paddingTop: "8px",
  },

  brainwaveRow: {
    display: "flex",
    alignItems: "center",
    gap: "10px",
  },

  brainwaveDot: {
    width: "18px",
    height: "18px",
    borderRadius: "999px",
    boxShadow: "0 0 18px rgba(255,255,255,0.22)",
    flexShrink: 0,
  },

  brainwaveText: {
    color: "#f5f7ff",
    fontWeight: 800,
    fontSize: "20px",
    lineHeight: 1.1,
  },

  markerLegend: {
    display: "flex",
    flexWrap: "wrap",
    gap: "10px",
    marginTop: "18px",
  },

  markerButton: {
    display: "flex",
    alignItems: "center",
    gap: "8px",
    padding: "10px 12px",
    borderRadius: "12px",
    background: "rgba(255,255,255,0.07)",
    border: "1px solid rgba(255,255,255,0.10)",
    color: "#f5f7ff",
    fontSize: "14px",
    cursor: "pointer",
  },

  tonePanel: {
    marginTop: "18px",
    padding: "18px",
    border: "1px solid rgba(255,255,255,0.12)",
    borderRadius: "22px",
    background: "rgba(255,255,255,0.075)",
    boxShadow: "0 18px 50px rgba(0,0,0,0.25)",
  },

  cardLabel: {
    margin: 0,
    color: "#9dd6ff",
    textTransform: "uppercase",
    letterSpacing: "0.1em",
    fontSize: "11px",
    fontWeight: 800,
  },

  cardTitle: {
    margin: "6px 0 14px",
    fontSize: "22px",
  },

  frequencyGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
    gap: "8px",
  },

  toneButton: {
    display: "flex",
    flexDirection: "column",
    gap: "4px",
    textAlign: "left",
    border: "1px solid rgba(255,255,255,0.12)",
    borderRadius: "14px",
    padding: "12px",
    background: "rgba(255,255,255,0.07)",
    color: "#f5f7ff",
    cursor: "pointer",
  },

  activeToneButton: {
    display: "flex",
    flexDirection: "column",
    gap: "4px",
    textAlign: "left",
    border: "1px solid rgba(255,255,255,0.45)",
    borderRadius: "14px",
    padding: "12px",
    background: "#ffffff",
    color: "#071018",
    cursor: "pointer",
    boxShadow: "0 0 24px rgba(255,255,255,0.35)",
  },

  helpText: {
    color: "#c6cee3",
    marginBottom: 0,
  },

  logSection: {
    marginTop: "18px",
    padding: "18px",
    border: "1px solid rgba(255,255,255,0.12)",
    borderRadius: "22px",
    background: "rgba(255,255,255,0.06)",
  },

  logHeader: {
    display: "flex",
    justifyContent: "space-between",
    gap: "16px",
    alignItems: "flex-start",
    flexWrap: "wrap",
  },

  logTable: {
    display: "flex",
    flexDirection: "column",
    gap: "10px",
  },

  logRow: {
    display: "flex",
    justifyContent: "space-between",
    gap: "16px",
    padding: "12px",
    borderRadius: "14px",
    background: "rgba(0,0,0,0.2)",
  },

  logMeta: {
    display: "flex",
    flexDirection: "column",
    gap: "4px",
    color: "#c6cee3",
    fontSize: "13px",
    textAlign: "right",
    minWidth: "190px",
  },

  emptyText: {
    color: "#aab4d4",
  },

  musicPage: {
    padding: "18px",
    border: "1px solid rgba(255,255,255,0.12)",
    borderRadius: "22px",
    background: "rgba(255,255,255,0.075)",
    boxShadow: "0 18px 50px rgba(0,0,0,0.25)",
  },

  musicHeader: {
    display: "flex",
    justifyContent: "space-between",
    gap: "16px",
    alignItems: "flex-start",
    marginBottom: "16px",
    flexWrap: "wrap",
  },

  sliderLabel: {
    display: "flex",
    flexDirection: "column",
    gap: "6px",
    marginTop: "12px",
    color: "#dfe5ff",
    minWidth: "220px",
  },

  midiGrid: {
    display: "flex",
    flexDirection: "column",
    gap: "8px",
    marginTop: "18px",
    overflowX: "auto",
    paddingBottom: "10px",
  },

  midiRow: {
    display: "grid",
    gridTemplateColumns: "80px repeat(16, 42px)",
    gap: "6px",
    alignItems: "center",
  },

  midiLabel: {
    color: "#c6cee3",
    fontWeight: 800,
    fontSize: "13px",
    textAlign: "right",
    paddingRight: "6px",
  },

  midiCell: {
    width: "42px",
    height: "42px",
    borderRadius: "10px",
    border: "1px solid rgba(255,255,255,0.12)",
    background: "rgba(255,255,255,0.07)",
    cursor: "pointer",
  },

  midiCellActive: {
    background: "#d7f7ff",
    boxShadow: "0 0 18px rgba(157,214,255,0.45)",
  },

  midiCellCurrent: {
    outline: "2px solid #ffffff",
    outlineOffset: "2px",
  },
};
