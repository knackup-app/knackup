"use client";

import { motion, useReducedMotion } from "motion/react";
import { useMemo } from "react";
import { missions, type MissionId } from "@/content/missions";
import type { MissionStatus } from "@/store/progress";

/*
  The map is drawn in a 400 x 560 box. On phones it fills the screen (cropped at the edges).
  On wide screens it is shown whole, and the city keeps going past the box on every side.
*/

type District = {
  id: MissionId;
  x: number;
  y: number;
  w: number;
  h: number;
  pin: [number, number];
  seed: number;
};

const districts: District[] = [
  { id: "crash", x: 26, y: 356, w: 168, h: 150, pin: [110, 440], seed: 7 },
  { id: "bad-update", x: 214, y: 286, w: 162, h: 150, pin: [294, 370], seed: 19 },
  { id: "rush", x: 26, y: 150, w: 168, h: 160, pin: [108, 238], seed: 31 },
  { id: "server-down", x: 214, y: 66, w: 162, h: 170, pin: [296, 158], seed: 43 },
];

/** Height of the name band at the top of each district. */
const BAND = 22;
const FOG_RADIUS = 128;
const WIDE = { x: -700, y: -320, w: 1800, h: 1200 };

const ROADS = {
  river: "M-700 640 C -200 600, 60 520, 205 452 S 330 400, 1100 -120",
  avenue: "M204 -320 V 880",
  cross: "M-700 330 H 1100",
  ring: "M-700 160 C -120 160, 120 140, 260 52 S 700 20, 1100 40",
};

/** Small seeded random, so every visit draws the same city. */
function rng(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

type Win = { x: number; y: number; on: boolean; flick: boolean; dist: number };
type Building = { x: number; y: number; w: number; h: number; windows: Win[] };

function buildDistrict(d: District): Building[] {
  const r = rng(d.seed);
  const out: Building[] = [];
  const cols = 4;
  const rows = 3;
  const top = d.y + BAND;
  const cw = d.w / cols;
  const rh = (d.h - BAND) / rows;
  for (let c = 0; c < cols; c++) {
    for (let rr = 0; rr < rows; rr++) {
      if (r() < 0.12) continue;
      const w = cw * (0.55 + r() * 0.35);
      const h = rh * (0.55 + r() * 0.35);
      const x = d.x + c * cw + (cw - w) / 2;
      const y = top + rr * rh + (rh - h) / 2;
      const windows: Win[] = [];
      for (let wx = x + 4; wx < x + w - 5; wx += 7) {
        for (let wy = y + 4; wy < y + h - 5; wy += 8) {
          windows.push({
            x: wx,
            y: wy,
            on: r() < 0.55,
            flick: r() < 0.18,
            dist: Math.hypot(wx - d.pin[0], wy - d.pin[1]),
          });
        }
      }
      out.push({ x, y, w, h, windows });
    }
  }
  return out;
}

/** Background blocks outside the four districts, so the city feels full on any screen. */
const filler = (() => {
  const r = rng(101);
  const out: { x: number; y: number; w: number; h: number }[] = [];
  for (let x = WIDE.x; x < WIDE.x + WIDE.w; x += 22) {
    for (let y = WIDE.y; y < WIDE.y + WIDE.h; y += 22) {
      const inDistrict = districts.some(
        (d) => x > d.x - 30 && x < d.x + d.w + 12 && y > d.y - 30 && y < d.y + d.h + 12,
      );
      const onRoad = Math.abs(x + 8 - 204) < 14 || Math.abs(y + 8 - 330) < 12;
      if (inDistrict || onRoad || r() < 0.32) continue;
      out.push({ x: x + r() * 3, y: y + r() * 3, w: 12 + r() * 6, h: 12 + r() * 6 });
    }
  }
  return out;
})();

const REVEAL_SECONDS = 1.3;

export function CityMap({
  statuses,
  selected,
  revealing,
  onSelect,
}: {
  statuses: Record<MissionId, MissionStatus>;
  selected: MissionId;
  revealing: MissionId | null;
  onSelect: (id: MissionId) => void;
}) {
  const reduce = useReducedMotion();
  const city = useMemo(() => districts.map((d) => ({ d, buildings: buildDistrict(d) })), []);

  return (
    <svg
      viewBox="0 0 400 560"
      preserveAspectRatio="xMidYMid slice"
      className="city-map absolute inset-0 size-full touch-manipulation overflow-visible select-none"
      role="group"
      aria-label="City map with four districts"
    >
      <defs>
        <pattern id="street-grid" width="20" height="20" patternUnits="userSpaceOnUse">
          <path d="M20 0H0V20" fill="none" stroke="#18213a" strokeWidth="1" />
        </pattern>
        {/* Night fog: two layers of cool blue-grey veil, one wide and soft, one fine */}
        <filter
          id="fog-noise"
          x={WIDE.x}
          y={WIDE.y}
          width={WIDE.w}
          height={WIDE.h}
          filterUnits="userSpaceOnUse"
        >
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.006"
            numOctaves="2"
            seed="4"
            result="wide"
          />
          <feColorMatrix
            in="wide"
            result="wideTint"
            values="0 0 0 0 0.16  0 0 0 0 0.21  0 0 0 0 0.31  0 0 0 1.5 -0.45"
          />
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.02"
            numOctaves="2"
            seed="9"
            result="fine"
          />
          <feColorMatrix
            in="fine"
            result="fineTint"
            values="0 0 0 0 0.2  0 0 0 0 0.26  0 0 0 0 0.37  0 0 0 1.1 -0.5"
          />
          <feMerge>
            <feMergeNode in="wideTint" />
            <feMergeNode in="fineTint" />
          </feMerge>
        </filter>
        <filter id="soft-glow" x="-100%" y="-100%" width="300%" height="300%">
          <feGaussianBlur stdDeviation="8" />
        </filter>
        <radialGradient id="live-glow">
          <stop offset="0%" stopColor="#ff3b6b" stopOpacity="0.32" />
          <stop offset="70%" stopColor="#ff3b6b" stopOpacity="0.06" />
          <stop offset="100%" stopColor="#ff3b6b" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="fog-hole">
          <stop offset="55%" stopColor="#000" />
          <stop offset="100%" stopColor="#fff" />
        </radialGradient>
        <mask
          id="fog-mask"
          maskUnits="userSpaceOnUse"
          x={WIDE.x}
          y={WIDE.y}
          width={WIDE.w}
          height={WIDE.h}
        >
          <rect x={WIDE.x} y={WIDE.y} width={WIDE.w} height={WIDE.h} fill="#fff" />
          {city.map(({ d }) => {
            const st = statuses[d.id];
            if (st === "locked") return null;
            const isRevealing = revealing === d.id && !reduce;
            const r = st === "live" ? FOG_RADIUS * 0.82 : FOG_RADIUS;
            return (
              <motion.circle
                key={isRevealing ? `${d.id}-reveal` : d.id}
                cx={d.pin[0]}
                cy={d.pin[1] - 10}
                fill="url(#fog-hole)"
                initial={isRevealing ? { r: FOG_RADIUS * 0.82 } : false}
                animate={{ r: isRevealing ? FOG_RADIUS * 1.3 : r }}
                transition={{ duration: 2.2, ease: [0.16, 1, 0.3, 1] }}
              />
            );
          })}
        </mask>
      </defs>

      {/* Ground, river and main roads */}
      <rect x={WIDE.x} y={WIDE.y} width={WIDE.w} height={WIDE.h} fill="#0f1420" />
      <rect x={WIDE.x} y={WIDE.y} width={WIDE.w} height={WIDE.h} fill="url(#street-grid)" />
      <path d={ROADS.river} fill="none" stroke="#16233f" strokeWidth="26" strokeLinecap="round" />
      <path d={ROADS.avenue} stroke="#23304a" strokeWidth="9" />
      <path d={ROADS.cross} stroke="#23304a" strokeWidth="7" />
      <path d={ROADS.ring} fill="none" stroke="#23304a" strokeWidth="6" />

      {/* The rest of the city, quiet background blocks */}
      {filler.map((b, i) => (
        <rect key={i} x={b.x} y={b.y} width={b.w} height={b.h} rx="2" fill="#151d30" />
      ))}

      {/* Districts */}
      {city.map(({ d, buildings }) => {
        const st = statuses[d.id];
        const isSel = selected === d.id;
        const isRevealing = revealing === d.id && !reduce;
        const mission = missions.find((m) => m.id === d.id)!;
        const lit = st === "cleared" ? "#ffd98a" : st === "live" ? "#ff3b6b" : "#2b3652";
        const maxDist = Math.hypot(d.w, d.h);
        return (
          <g
            key={isRevealing ? `${d.id}-reveal` : d.id}
            role="button"
            tabIndex={0}
            aria-label={`${mission.district}: ${mission.title}, ${st}`}
            aria-pressed={isSel}
            onClick={() => onSelect(d.id)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onSelect(d.id);
              }
            }}
            className="district cursor-pointer"
          >
            {st === "live" && (
              <ellipse
                cx={d.x + d.w / 2}
                cy={d.y + d.h / 2}
                rx={d.w * 0.95}
                ry={d.h * 0.95}
                fill="url(#live-glow)"
                pointerEvents="none"
              />
            )}
            <motion.rect
              className="district-plate"
              x={d.x - 8}
              y={d.y - 8}
              width={d.w + 16}
              height={d.h + 16}
              rx="10"
              initial={isRevealing ? { fill: "#141c2e" } : false}
              animate={{ fill: st === "cleared" ? "#13302e" : "#141c2e" }}
              transition={{ duration: REVEAL_SECONDS, ease: [0.16, 1, 0.3, 1] }}
              stroke={
                isSel
                  ? st === "live"
                    ? "#ff3b6b"
                    : st === "cleared"
                      ? "#20e3b2"
                      : "#a3adc2"
                  : "#1f2a42"
              }
              strokeWidth={isSel ? 2 : 1}
              strokeDasharray={st === "locked" && isSel ? "5 5" : undefined}
              style={{ transition: "stroke 300ms" }}
            />
            {buildings.map((b, i) => (
              <g key={i}>
                <motion.rect
                  x={b.x}
                  y={b.y}
                  width={b.w}
                  height={b.h}
                  rx="2"
                  initial={isRevealing ? { fill: "#1c2740" } : false}
                  animate={{ fill: st === "cleared" ? "#1d3d44" : "#1c2740" }}
                  transition={{ duration: REVEAL_SECONDS }}
                />
                {b.windows.map((w, j) => {
                  if (!w.on) return null;
                  if (isRevealing) {
                    return (
                      <motion.rect
                        key={j}
                        x={w.x}
                        y={w.y}
                        width="3"
                        height="4"
                        initial={{ fill: "#2b3652", opacity: 0.4 }}
                        animate={{ fill: lit, opacity: 1 }}
                        transition={{
                          delay: 0.25 + (w.dist / maxDist) * REVEAL_SECONDS,
                          duration: 0.25,
                          ease: [0.16, 1, 0.3, 1],
                        }}
                      />
                    );
                  }
                  return (
                    <rect
                      key={j}
                      x={w.x}
                      y={w.y}
                      width="3"
                      height="4"
                      fill={st === "live" && !w.flick ? "#3a4767" : lit}
                      className={st === "live" && w.flick ? "flicker" : undefined}
                      style={
                        st === "live" && w.flick
                          ? { animationDelay: `${(j % 7) * 0.3}s` }
                          : undefined
                      }
                    />
                  );
                })}
              </g>
            ))}
          </g>
        );
      })}

      {/* Moving car lights on the main roads */}
      {!reduce && (
        <g pointerEvents="none">
          {[
            { path: "M204 880 V -320", dur: "16s", color: "#ffd98a" },
            { path: "M1100 330 H -700", dur: "22s", color: "#ff8a8a" },
            { path: ROADS.ring, dur: "24s", color: "#ffd98a" },
            { path: ROADS.avenue, dur: "18s", color: "#ff8a8a" },
          ].map((c, i) => (
            <circle key={i} r="2.2" fill={c.color} opacity="0.85">
              <animateMotion
                dur={c.dur}
                repeatCount="indefinite"
                path={c.path}
                begin={`${i * 1.7}s`}
              />
            </circle>
          ))}
        </g>
      )}

      {/* Fog over everything not yet reached: a light wash plus drifting veils */}
      <g mask="url(#fog-mask)" pointerEvents="none">
        <rect x={WIDE.x} y={WIDE.y} width={WIDE.w} height={WIDE.h} fill="#0a0e17" opacity="0.35" />
        <rect
          className="fog-drift"
          x={WIDE.x}
          y={WIDE.y}
          width={WIDE.w}
          height={WIDE.h}
          filter="url(#fog-noise)"
          opacity="0.55"
        />
      </g>

      {/* District name bands, above the fog so every district stays findable */}
      {city.map(({ d }) => {
        const st = statuses[d.id];
        const mission = missions.find((m) => m.id === d.id)!;
        return (
          <g
            key={`label-${d.id}`}
            pointerEvents="none"
            style={{
              opacity: revealing && revealing !== d.id ? 0.12 : 1,
              transition: "opacity 400ms",
            }}
          >
            <text
              x={d.x}
              y={d.y + 9}
              className="display"
              fontSize="15"
              fontWeight="800"
              letterSpacing="1.5"
              fill={st === "locked" ? "#8a95b0" : st === "cleared" ? "#20e3b2" : "#f7f3e8"}
            >
              {mission.district.toUpperCase()}
            </text>
          </g>
        );
      })}

      {/* Pins sit above the fog so locked missions are still visible */}
      {city.map(({ d }) => {
        const st = statuses[d.id];
        const [px, py] = d.pin;
        return (
          <g
            key={`pin-${d.id}`}
            pointerEvents="none"
            style={{
              opacity: revealing && revealing !== d.id ? 0.12 : 1,
              transition: "opacity 400ms",
            }}
          >
            {st === "live" && (
              <>
                <circle
                  cx={px}
                  cy={py + 3}
                  r="18"
                  fill="#ff3b6b"
                  opacity="0.55"
                  filter="url(#soft-glow)"
                />
                <circle cx={px} cy={py} r="14" fill="#ff3b6b" className="pin-pulse" />
                <circle cx={px} cy={py} r="14" fill="#ff3b6b" />
                <path
                  d={`M${px} ${py - 6} v7`}
                  stroke="#0f1420"
                  strokeWidth="3"
                  strokeLinecap="round"
                />
                <circle cx={px} cy={py + 6} r="1.8" fill="#0f1420" />
              </>
            )}
            {st === "cleared" && (
              <>
                <circle
                  cx={px}
                  cy={py + 3}
                  r="14"
                  fill="#20e3b2"
                  opacity="0.35"
                  filter="url(#soft-glow)"
                />
                <circle cx={px} cy={py} r="13" fill="#20e3b2" />
                <path
                  d={`M${px - 5} ${py} l3.5 3.5 l6.5 -7`}
                  fill="none"
                  stroke="#0f1420"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </>
            )}
            {st === "locked" && (
              <>
                <circle cx={px} cy={py} r="12" fill="#1a2335" stroke="#3a4767" strokeWidth="1.5" />
                <rect x={px - 4.5} y={py - 1} width="9" height="7" rx="1.5" fill="#6b7795" />
                <path
                  d={`M${px - 3} ${py - 1} v-2.5 a3 3 0 0 1 6 0 v2.5`}
                  fill="none"
                  stroke="#6b7795"
                  strokeWidth="1.6"
                />
              </>
            )}
          </g>
        );
      })}
    </svg>
  );
}

export { REVEAL_SECONDS };
