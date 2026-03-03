"use client";

import { useEffect, useRef, useState, useCallback } from "react";

const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000/api";

// All standard BJJ scoring actions
const SCORING_ACTIONS = [
  { label: "Takedown", event_type: "takedown", points_delta: 2 },
  { label: "Sweep", event_type: "sweep", points_delta: 2 },
  { label: "Guard Pass", event_type: "guard_pass", points_delta: 3 },
  { label: "Mount", event_type: "mount", points_delta: 4 },
  { label: "Back Take", event_type: "back_take", points_delta: 4 },
  { label: "Near Fall", event_type: "near_fall", points_delta: 2 },
];

const DURATION_OPTIONS = [
  { label: "3 min", value: 180 },
  { label: "5 min", value: 300 },
  { label: "7 min", value: 420 },
  { label: "10 min", value: 600 },
];

// ─── Helpers ───────────────────────────────────────────────────────────────

function formatTime(totalSeconds) {
  const s = Math.max(0, Math.floor(totalSeconds));
  const m = Math.floor(s / 60).toString().padStart(2, "0");
  const sec = (s % 60).toString().padStart(2, "0");
  return `${m}:${sec}`;
}

/**
 * Compute how many seconds have elapsed in the match so far.
 * When running:  paused_elapsed_seconds + seconds since started_at
 * When paused:   paused_elapsed_seconds (frozen)
 */
function computeElapsed(match) {
  if (!match) return 0;
  const banked = match.paused_elapsed_seconds || 0;
  if (match.status === "running" && match.started_at) {
    const live = (Date.now() - new Date(match.started_at).getTime()) / 1000;
    return Math.min(banked + live, match.duration_seconds);
  }
  return Math.min(banked, match.duration_seconds);
}

// ─── API helpers ───────────────────────────────────────────────────────────

async function apiFetch(path, opts = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { "Content-Type": "application/json" },
    ...opts,
  });
  if (!res.ok) throw new Error(`API ${path} → ${res.status}`);
  return res.json();
}

// ═══════════════════════════════════════════════════════════════════════════
// SETUP SCREEN
// ═══════════════════════════════════════════════════════════════════════════

function SetupScreen({ onMatchReady }) {
  const [redName, setRedName] = useState("Fighter A");
  const [blueName, setBlueName] = useState("Fighter B");
  const [duration, setDuration] = useState(300);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  async function createMatch() {
    setLoading(true);
    setError(null);
    try {
      const [redPlayer, bluePlayer] = await Promise.all([
        apiFetch("/players/", {
          method: "POST",
          body: JSON.stringify({ name: redName.trim() || "Red Fighter", team: "", belt: "", weight_class: "" }),
        }),
        apiFetch("/players/", {
          method: "POST",
          body: JSON.stringify({ name: blueName.trim() || "Blue Fighter", team: "", belt: "", weight_class: "" }),
        }),
      ]);

      const match = await apiFetch("/matches/", {
        method: "POST",
        body: JSON.stringify({
          red_player_id: redPlayer.id,
          blue_player_id: bluePlayer.id,
          duration_seconds: duration,
        }),
      });

      onMatchReady(match.id);
    } catch (e) {
      setError("Failed to create match. Is the backend running?");
      console.error(e);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-gray-950 flex items-center justify-center p-4">
      {/* Ambient glow */}
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-red-600/10 rounded-full blur-3xl" />
        <div className="absolute top-1/4 right-1/4 w-96 h-96 bg-blue-600/10 rounded-full blur-3xl" />
      </div>

      <div className="relative bg-gray-900/80 backdrop-blur border border-gray-700/50 rounded-2xl p-8 w-full max-w-lg shadow-2xl">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="text-5xl mb-3">🥋</div>
          <h1 className="text-3xl font-bold text-white tracking-tight">BJJ Score Tracker</h1>
          <p className="text-gray-400 mt-1 text-sm">Professional competition scoring system</p>
        </div>

        <div className="space-y-6">
          {/* Player names */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-red-400 uppercase tracking-wider mb-2">
                🔴 Red Corner
              </label>
              <input
                id="red-fighter-name"
                value={redName}
                onChange={(e) => setRedName(e.target.value)}
                className="w-full bg-gray-800 border border-red-800/60 rounded-xl px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:border-red-500 focus:ring-1 focus:ring-red-500 transition"
                placeholder="Fighter name"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-blue-400 uppercase tracking-wider mb-2">
                🔵 Blue Corner
              </label>
              <input
                id="blue-fighter-name"
                value={blueName}
                onChange={(e) => setBlueName(e.target.value)}
                className="w-full bg-gray-800 border border-blue-800/60 rounded-xl px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition"
                placeholder="Fighter name"
              />
            </div>
          </div>

          {/* Duration */}
          <div>
            <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">
              Match Duration
            </label>
            <div className="grid grid-cols-4 gap-2">
              {DURATION_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  id={`duration-${opt.label.replace(" ", "")}`}
                  onClick={() => setDuration(opt.value)}
                  className={`py-3 rounded-xl font-semibold text-sm transition-all ${
                    duration === opt.value
                      ? "bg-yellow-500 text-black shadow-lg shadow-yellow-500/30"
                      : "bg-gray-800 text-gray-300 hover:bg-gray-700 border border-gray-700"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {error && (
            <div className="bg-red-900/40 border border-red-700 text-red-300 text-sm px-4 py-3 rounded-xl">
              {error}
            </div>
          )}

          <button
            id="create-match-btn"
            onClick={createMatch}
            disabled={loading}
            className="w-full py-4 bg-gradient-to-r from-yellow-500 to-yellow-400 hover:from-yellow-400 hover:to-yellow-300 text-black font-bold text-lg rounded-xl shadow-lg shadow-yellow-500/20 transition-all disabled:opacity-50 disabled:cursor-not-allowed active:scale-98"
          >
            {loading ? (
              <span className="flex items-center justify-center gap-2">
                <span className="inline-block w-4 h-4 border-2 border-black border-t-transparent rounded-full animate-spin" />
                Creating match…
              </span>
            ) : (
              "Create Match →"
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// SCOREBOARD
// ═══════════════════════════════════════════════════════════════════════════

function Scoreboard({ matchId, onNewMatch }) {
  const [match, setMatch] = useState(null);
  const [remaining, setRemaining] = useState(0);
  const [loading, setLoading] = useState(false);
  const timerRef = useRef(null);
  const pollRef = useRef(null);

  // ── Data fetching ────────────────────────────────────────────────────────

  const fetchMatch = useCallback(async () => {
    try {
      const data = await apiFetch(`/matches/${matchId}/`);
      setMatch(data);
      // If not running, snap the displayed time
      if (data.status !== "running") {
        const elapsed = computeElapsed(data);
        setRemaining(Math.max(0, data.duration_seconds - elapsed));
      }
    } catch (e) {
      console.error(e);
    }
  }, [matchId]);

  // Initial load + poll every 3 s (catches external changes)
  useEffect(() => {
    fetchMatch();
    pollRef.current = setInterval(fetchMatch, 3000);
    return () => clearInterval(pollRef.current);
  }, [fetchMatch]);

  // ── Live countdown tick ──────────────────────────────────────────────────

  useEffect(() => {
    clearInterval(timerRef.current);

    if (!match) return;

    if (match.status === "running") {
      const tick = () => {
        const elapsed = computeElapsed(match);
        const rem = Math.max(0, match.duration_seconds - elapsed);
        setRemaining(rem);
        if (rem <= 0) {
          clearInterval(timerRef.current);
          // Auto-end the match on timeout
          fetch(`${API_BASE}/matches/${matchId}/end/`, { method: "POST" })
            .then(() => fetchMatch())
            .catch(console.error);
        }
      };
      tick(); // immediate first tick
      timerRef.current = setInterval(tick, 200);
    } else {
      const elapsed = computeElapsed(match);
      setRemaining(Math.max(0, match.duration_seconds - elapsed));
    }

    return () => clearInterval(timerRef.current);
  }, [match?.status, match?.started_at, match?.paused_elapsed_seconds, match?.duration_seconds]);

  // ── Match controls ───────────────────────────────────────────────────────

  async function matchAction(endpoint) {
    setLoading(true);
    try {
      const data = await apiFetch(`/matches/${matchId}/${endpoint}/`, { method: "POST" });
      setMatch(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }

  async function sendEvent(competitor, payload) {
    const elapsed = match ? Math.floor(computeElapsed(match)) : 0;
    setLoading(true);
    try {
      const data = await apiFetch(`/matches/${matchId}/events/`, {
        method: "POST",
        body: JSON.stringify({
          competitor,
          event_type: payload.event_type,
          points_delta: payload.points_delta ?? 0,
          advantage_delta: payload.advantage_delta ?? 0,
          penalty_delta: payload.penalty_delta ?? 0,
          time_in_match: elapsed,
        }),
      });
      setMatch(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }

  // ── Derived state ────────────────────────────────────────────────────────

  if (!match) {
    return (
      <div className="min-h-screen bg-gray-950 flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-10 h-10 border-4 border-yellow-500 border-t-transparent rounded-full animate-spin" />
          <div className="text-gray-400">Loading match…</div>
        </div>
      </div>
    );
  }

  const state = match.state || {};
  const red = state.red || { points: 0, advantages: 0, penalties: 0 };
  const blue = state.blue || { points: 0, advantages: 0, penalties: 0 };
  const events = match.events || [];
  const isRunning = match.status === "running";
  const isFinished = match.status === "finished";
  const isPending = match.status === "pending";

  // Determine who is winning
  let leader = null;
  if (red.points !== blue.points) leader = red.points > blue.points ? "red" : "blue";
  else if (red.advantages !== blue.advantages) leader = red.advantages > blue.advantages ? "red" : "blue";
  else if (red.penalties !== blue.penalties) leader = red.penalties < blue.penalties ? "red" : "blue";

  const isTimeLow = remaining <= 30 && isRunning;
  const isTimeCritical = remaining <= 10 && isRunning;

  return (
    <div className="min-h-screen bg-gray-950 flex flex-col select-none">
      {/* ── Top bar ──────────────────────────────────────────────────────── */}
      <header className="bg-gray-900/90 backdrop-blur border-b border-gray-800 px-4 py-2 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span className="text-2xl">🥋</span>
          <div>
            <h1 className="font-bold text-white leading-tight">BJJ Score Tracker</h1>
            <p className="text-xs text-gray-500">Match #{matchId}</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {/* Status badge */}
          <span
            className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${
              isRunning
                ? "bg-green-500/20 text-green-400 border border-green-500/30"
                : isFinished
                ? "bg-gray-600/40 text-gray-400 border border-gray-600/40"
                : "bg-yellow-500/20 text-yellow-400 border border-yellow-500/30"
            }`}
          >
            {isRunning ? "⬤ Live" : isFinished ? "Finished" : "⏸ Paused"}
          </span>

          {isFinished && (
            <button
              id="new-match-btn"
              onClick={onNewMatch}
              className="px-4 py-1.5 bg-yellow-500 hover:bg-yellow-400 text-black font-bold rounded-lg text-sm transition"
            >
              New Match
            </button>
          )}
        </div>
      </header>

      {/* ── Timer + controls ─────────────────────────────────────────────── */}
      <div className="flex flex-col items-center py-6 gap-4 bg-gradient-to-b from-gray-900 to-gray-950">
        {/* Countdown */}
        <div
          className={`font-mono font-black tracking-widest transition-colors ${
            isTimeCritical
              ? "text-red-400 text-8xl animate-pulse"
              : isTimeLow
              ? "text-orange-400 text-8xl"
              : isFinished
              ? "text-gray-500 text-7xl"
              : "text-white text-8xl"
          }`}
          id="match-timer"
        >
          {formatTime(remaining)}
        </div>

        {/* Progress bar */}
        <div className="w-80 h-1.5 bg-gray-800 rounded-full overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-300 ${
              isTimeLow ? "bg-red-500" : "bg-yellow-500"
            }`}
            style={{
              width: `${Math.max(0, (remaining / (match.duration_seconds || 1)) * 100)}%`,
            }}
          />
        </div>

        {/* Match controls */}
        <div className="flex gap-3 flex-wrap justify-center">
          {!isFinished && isPending && (
            <button
              id="start-match-btn"
              onClick={() => matchAction("start")}
              disabled={loading}
              className="px-8 py-2.5 bg-gradient-to-r from-green-500 to-emerald-500 hover:from-green-400 hover:to-emerald-400 text-black font-bold rounded-xl shadow-lg shadow-green-500/20 text-sm transition-all disabled:opacity-50 active:scale-95"
            >
              {match.paused_elapsed_seconds > 0 ? "▶ Resume" : "▶ Start Match"}
            </button>
          )}

          {isRunning && (
            <button
              id="pause-match-btn"
              onClick={() => matchAction("pause")}
              disabled={loading}
              className="px-8 py-2.5 bg-gradient-to-r from-yellow-500 to-amber-500 hover:from-yellow-400 hover:to-amber-400 text-black font-bold rounded-xl shadow-lg shadow-yellow-500/20 text-sm transition-all disabled:opacity-50 active:scale-95"
            >
              ⏸ Pause
            </button>
          )}

          {!isFinished && (
            <button
              id="end-match-btn"
              onClick={() => matchAction("end")}
              disabled={loading}
              className="px-6 py-2.5 bg-gray-800 hover:bg-gray-700 border border-gray-600 text-white font-bold rounded-xl text-sm transition-all disabled:opacity-50 active:scale-95"
            >
              ⏹ End Match
            </button>
          )}

          {!isFinished && (
            <button
              id="undo-last-btn"
              onClick={() => matchAction("undo_last")}
              disabled={loading}
              className="px-6 py-2.5 bg-gray-800 hover:bg-gray-700 border border-gray-600 text-gray-300 font-semibold rounded-xl text-sm transition-all disabled:opacity-50 active:scale-95"
            >
              ↩ Undo
            </button>
          )}
        </div>
      </div>

      {/* ── Main scoreboard – two competitor panels ───────────────────────── */}
      <div className="flex flex-1 overflow-hidden">
        {/* RED CORNER */}
        <CompetitorPanel
          corner="red"
          player={match.red_player}
          score={red}
          events={events.filter((e) => e.competitor === "red")}
          isLeading={leader === "red"}
          isFinished={isFinished}
          onScore={(payload) => sendEvent("red", payload)}
          loading={loading}
        />

        {/* Centre divider */}
        <div className="w-px bg-gray-800" />

        {/* BLUE CORNER */}
        <CompetitorPanel
          corner="blue"
          player={match.blue_player}
          score={blue}
          events={events.filter((e) => e.competitor === "blue")}
          isLeading={leader === "blue"}
          isFinished={isFinished}
          onScore={(payload) => sendEvent("blue", payload)}
          loading={loading}
        />
      </div>

      {/* ── Winner banner ─────────────────────────────────────────────────── */}
      {isFinished && (
        <div
          id="winner-banner"
          className={`py-5 text-center font-black text-2xl tracking-wide ${
            leader === "red"
              ? "bg-gradient-to-r from-red-700 via-red-600 to-red-700 text-white"
              : leader === "blue"
              ? "bg-gradient-to-r from-blue-700 via-blue-600 to-blue-700 text-white"
              : "bg-gray-800 text-gray-300"
          }`}
        >
          {leader === "red"
            ? `🏆 ${match.red_player?.name ?? "Red"} WINS by Decision!`
            : leader === "blue"
            ? `🏆 ${match.blue_player?.name ?? "Blue"} WINS by Decision!`
            : "🤝 DRAW — Decision goes to referee"}
        </div>
      )}
    </div>
  );
}

// ─── Competitor Panel ──────────────────────────────────────────────────────

function CompetitorPanel({ corner, player, score, events, isLeading, isFinished, onScore, loading }) {
  const isRed = corner === "red";
  const activeEvents = events.filter((e) => !e.undone);

  return (
    <div className={`flex-1 flex flex-col ${isRed ? "bg-red-950/20" : "bg-blue-950/20"}`}>
      {/* Player header */}
      <div
        className={`px-5 py-4 ${
          isRed
            ? "bg-gradient-to-br from-red-700 to-red-800"
            : "bg-gradient-to-bl from-blue-700 to-blue-800"
        } ${isLeading ? "ring-4 ring-inset ring-yellow-400/60" : ""}`}
      >
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1 min-w-0">
            <div className="text-xl font-bold text-white truncate">
              {player?.name ?? (isRed ? "Red" : "Blue")}
            </div>
            {isLeading && (
              <div className="inline-flex items-center gap-1 mt-1 bg-yellow-400/20 border border-yellow-400/40 rounded-full px-2 py-0.5">
                <span className="text-yellow-300 text-xs font-bold">WINNING</span>
              </div>
            )}
          </div>
          {/* Big score */}
          <div className="text-6xl font-black font-mono text-white leading-none">
            {score.points}
          </div>
        </div>

        {/* Advantage / Penalty sub-scores */}
        <div className="flex gap-6 mt-3">
          <div className="text-center">
            <div className={`text-xs font-semibold uppercase ${isRed ? "text-red-200" : "text-blue-200"}`}>Adv</div>
            <div className="text-2xl font-bold text-white">{score.advantages}</div>
          </div>
          <div className="text-center">
            <div className={`text-xs font-semibold uppercase ${isRed ? "text-red-200" : "text-blue-200"}`}>Pen</div>
            <div className="text-2xl font-bold text-white/70">{score.penalties}</div>
          </div>
        </div>
      </div>

      {/* Scoring actions */}
      {!isFinished && (
        <div className="p-3 grid grid-cols-2 gap-2">
          {SCORING_ACTIONS.map((action) => (
            <button
              key={action.event_type}
              id={`${corner}-${action.event_type}`}
              onClick={() => onScore(action)}
              disabled={loading}
              className={`py-3 px-2 rounded-xl text-sm font-semibold border transition-all active:scale-95 disabled:opacity-50 ${
                isRed
                  ? "bg-red-900/50 hover:bg-red-800/70 border-red-700/50 text-white"
                  : "bg-blue-900/50 hover:bg-blue-800/70 border-blue-700/50 text-white"
              }`}
            >
              {action.label}{" "}
              <span className={`font-bold ${isRed ? "text-red-300" : "text-blue-300"}`}>
                +{action.points_delta}
              </span>
            </button>
          ))}

          {/* Advantage */}
          <button
            id={`${corner}-advantage`}
            onClick={() => onScore({ event_type: "advantage", advantage_delta: 1 })}
            disabled={loading}
            className="py-3 px-2 rounded-xl text-sm font-semibold border bg-emerald-900/50 hover:bg-emerald-800/70 border-emerald-700/50 text-white transition-all active:scale-95 disabled:opacity-50"
          >
            Advantage <span className="text-emerald-300 font-bold">+1</span>
          </button>

          {/* Penalty */}
          <button
            id={`${corner}-penalty`}
            onClick={() => onScore({ event_type: "penalty", penalty_delta: 1 })}
            disabled={loading}
            className="py-3 px-2 rounded-xl text-sm font-semibold border bg-orange-900/50 hover:bg-orange-800/70 border-orange-700/50 text-white transition-all active:scale-95 disabled:opacity-50"
          >
            Penalty <span className="text-orange-300 font-bold">+1</span>
          </button>
        </div>
      )}

      {/* Event log */}
      <div className="flex-1 px-3 pb-3 overflow-auto">
        <div className="text-xs font-semibold uppercase tracking-wider text-gray-600 mb-2 px-1">
          Events
        </div>
        {activeEvents.length === 0 ? (
          <div className="text-gray-600 text-xs px-1 italic">No events yet</div>
        ) : (
          <div className="space-y-1">
            {activeEvents
              .slice()
              .reverse()
              .slice(0, 8)
              .map((e) => (
                <div
                  key={e.id}
                  className="flex items-center justify-between text-xs bg-gray-800/50 rounded-lg px-2 py-1.5"
                >
                  <span className="font-mono text-gray-500 tabular-nums">
                    {formatTime(e.time_in_match)}
                  </span>
                  <span className="text-gray-300 capitalize">
                    {e.event_type.replace(/_/g, " ")}
                  </span>
                  <span className={`font-bold ${isRed ? "text-red-400" : "text-blue-400"}`}>
                    {e.points_delta
                      ? `+${e.points_delta}pts`
                      : e.advantage_delta
                      ? "+1 adv"
                      : "+1 pen"}
                  </span>
                </div>
              ))}
          </div>
        )}
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// ROOT — decides which screen to show
// ═══════════════════════════════════════════════════════════════════════════

export default function Home() {
  const [matchId, setMatchId] = useState(null);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    // Restore match from previous session
    const saved = localStorage.getItem("bjj_active_match_id");
    if (saved) setMatchId(parseInt(saved, 10));
    setHydrated(true);
  }, []);

  function handleMatchReady(id) {
    localStorage.setItem("bjj_active_match_id", id);
    setMatchId(id);
  }

  function handleNewMatch() {
    localStorage.removeItem("bjj_active_match_id");
    setMatchId(null);
  }

  if (!hydrated) return null; // avoid SSR flicker

  if (!matchId) {
    return <SetupScreen onMatchReady={handleMatchReady} />;
  }

  return <Scoreboard matchId={matchId} onNewMatch={handleNewMatch} />;
}
