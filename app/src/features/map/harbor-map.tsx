"use client";

import {
  animate,
  AnimatePresence,
  motion,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
} from "motion/react";
import { useEffect, useRef, useState } from "react";
import { play } from "@/lib/sound";
import { missions, type MissionId } from "@/content/missions";
import type { MissionStatus } from "@/store/progress";

/*
  The roadmap: Season 1 is one island in the harbor. A winding dock path visits the 4 missions
  and ends at the lighthouse. Ships carry containers (pods) around it. Season 2 waits in the fog.
  Drawn in a 400 x 600 box. Colours come from CSS variables, so light and dark mode both work.
*/

const PATH =
  "M60 575 C 66 535 82 505 104 486 C 140 458 270 448 286 408 C 300 372 160 350 140 292 C 126 252 250 240 278 196 C 296 166 310 130 330 100";
const NODES: { id: MissionId; x: number; y: number; at: number }[] = [
  { id: "crash", x: 104, y: 486, at: 0.13 },
  { id: "bad-update", x: 286, y: 408, at: 0.39 },
  { id: "rush", x: 140, y: 292, at: 0.64 },
  { id: "server-down", x: 278, y: 196, at: 0.86 },
];

const CONTAINER_COLORS = ["#e8395a", "#ffb31a", "#1f6bff", "#0fa47a", "#8b5cf6"];

function Containers({
  x,
  y,
  rows = 2,
  cols = 3,
}: {
  x: number;
  y: number;
  rows?: number;
  cols?: number;
}) {
  return (
    <g>
      {Array.from({ length: rows * cols }).map((_, i) => {
        const c = i % cols;
        const r = Math.floor(i / cols);
        return (
          <g key={i}>
            <rect
              x={x + c * 15}
              y={y - r * 8}
              width="14"
              height="7.5"
              rx="1"
              fill={CONTAINER_COLORS[(i * 3 + rows) % CONTAINER_COLORS.length]}
            />
            <path
              d={`M${x + c * 15 + 4} ${y - r * 8 + 1.5} v4.5 M${x + c * 15 + 7} ${y - r * 8 + 1.5} v4.5 M${x + c * 15 + 10} ${y - r * 8 + 1.5} v4.5`}
              stroke="rgba(0,0,0,0.18)"
              strokeWidth="0.8"
            />
          </g>
        );
      })}
    </g>
  );
}

function Palm({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path
        d="M0 0 q2 -12 -1 -24"
        stroke="#9a6b3f"
        strokeWidth="3"
        fill="none"
        strokeLinecap="round"
      />
      <g fill="var(--leaf)" stroke="rgba(0,0,0,0.08)" strokeWidth="0.6">
        <path d="M-1 -24 q-12 -4 -18 4 q10 -2 18 -4z" />
        <path d="M-1 -24 q12 -5 18 3 q-10 -2 -18 -3z" />
        <path d="M-1 -24 q-4 -12 -14 -12 q8 4 14 12z" />
        <path d="M-1 -24 q6 -12 16 -10 q-9 3 -16 10z" />
      </g>
    </g>
  );
}

function Crane({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path
        d="M0 0 v-46 M10 0 v-46 M0 -46 h44 M-12 -46 h12 M0 -30 l10 -16 M10 -30 l-10 -16"
        stroke="#e8395a"
        strokeWidth="2.4"
        fill="none"
        strokeLinecap="round"
      />
      <path d="M34 -46 v14" stroke="#56657f" strokeWidth="1.2" />
      <rect x="28" y="-32" width="12" height="6" rx="1" fill="#ffb31a" />
    </g>
  );
}

function Ship({ cargo = 3 }: { cargo?: number }) {
  return (
    <g className="bob">
      <path d="M-30 0 h60 l-8 12 h-44 z" fill="#14213d" />
      <path d="M-30 0 h60 l-2 3 h-56 z" fill="#e8395a" />
      <rect x="14" y="-14" width="10" height="14" rx="1.5" fill="#ffffff" />
      <rect x="16" y="-11" width="2.5" height="2.5" fill="#4cb8f5" />
      <rect x="20" y="-11" width="2.5" height="2.5" fill="#4cb8f5" />
      {Array.from({ length: cargo }).map((_, i) => (
        <rect
          key={i}
          x={-26 + i * 12.5}
          y="-8"
          width="12"
          height="8"
          rx="1"
          fill={CONTAINER_COLORS[(i + cargo) % 5]}
        />
      ))}
    </g>
  );
}

/** The player: a small Kubo in a captain's cap who walks the dock road. */
function Captain() {
  return (
    <g>
      <ellipse cx="0" cy="1" rx="10" ry="3" fill="rgba(0,0,0,0.22)" />
      <g className="bob">
        <rect
          x="-11"
          y="-24"
          width="22"
          height="22"
          rx="9"
          fill="#3b82ff"
          stroke="#ffffff"
          strokeWidth="2"
        />
        <path d="M-8 -22 Q0 -33 8 -22 Z" fill="#ffffff" />
        <rect x="-9.5" y="-24" width="19" height="3.4" rx="1.7" fill="#14213d" />
        <circle cx="0" cy="-28" r="1.6" fill="#ffb31a" />
        <circle cx="-4" cy="-14" r="1.7" fill="#14213d" />
        <circle cx="4" cy="-14" r="1.7" fill="#14213d" />
        <path
          d="M-3 -9.5 q3 2.6 6 0"
          stroke="#14213d"
          strokeWidth="1.4"
          fill="none"
          strokeLinecap="round"
        />
      </g>
    </g>
  );
}

/** The stop the captain walks to, as a share of the road (1 = the lighthouse). */
const standAt = (id: MissionId | null) => NODES.find((x) => x.id === id)?.at ?? 1;
/** The captain waits this many map units past a stop, so it never covers the node. */
const STAND_GAP = 80;

function NodeGlyph({ id, color }: { id: MissionId; color: string }) {
  switch (id) {
    case "crash":
      return (
        <path
          d="M-7 1a7 7 0 1 1 7 7M0 8l-3-4M0 8l4-3"
          stroke={color}
          strokeWidth="2.6"
          fill="none"
          strokeLinecap="round"
        />
      );
    case "bad-update":
      return (
        <path
          d="M8 -3H-6l4-4M-6 -3l4 4M-8 6h16"
          stroke={color}
          strokeWidth="2.6"
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      );
    case "rush":
      return (
        <g fill={color}>
          <rect x="-9" y="1" width="4.5" height="7" rx="1" />
          <rect x="-2.2" y="-4" width="4.5" height="12" rx="1" />
          <rect x="4.6" y="-9" width="4.5" height="17" rx="1" />
        </g>
      );
    case "server-down":
      return (
        <g stroke={color} strokeWidth="2.4" fill="none" strokeLinecap="round">
          <rect x="-9" y="-8" width="18" height="7" rx="2" />
          <rect x="-9" y="2" width="18" height="7" rx="2" />
        </g>
      );
  }
}

export function HarborMap({
  statuses,
  selected,
  justCleared,
  onSelect,
}: {
  statuses: Record<MissionId, MissionStatus>;
  selected: MissionId;
  justCleared: MissionId | null;
  onSelect: (id: MissionId) => void;
}) {
  const reduce = useReducedMotion();
  const liveIndex = NODES.findIndex((n) => statuses[n.id] === "live");
  const clearedCount = NODES.filter((n) => statuses[n.id] === "cleared").length;
  const progress = liveIndex >= 0 ? NODES[liveIndex].at : 1;
  const prevProgress = justCleared ? (NODES[Math.max(clearedCount - 1, 0)]?.at ?? 0) : progress;

  // The captain walks the road to the picked stop (locked stops stay closed).
  const roadRef = useRef<SVGPathElement>(null);
  const captainRef = useRef<SVGGElement>(null);
  const target =
    statuses[selected] === "locked" ? (liveIndex >= 0 ? NODES[liveIndex].id : null) : selected;
  const t = useMotionValue(standAt(justCleared ?? target));
  const placeCaptain = (v: number) => {
    const road = roadRef.current;
    const el = captainRef.current;
    if (!road || !el) return;
    const len = road.getTotalLength();
    const at = Math.min(len, v * len + STAND_GAP);
    const p = road.getPointAtLength(at);
    const ahead = road.getPointAtLength(Math.min(len, at + 2));
    const dir = t.getVelocity() < 0 ? -1 : 1;
    const flip = (ahead.x - p.x) * dir < 0 ? -1 : 1;
    el.setAttribute("transform", `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) scale(${flip} 1)`);
  };
  useMotionValueEvent(t, "change", placeCaptain);
  useEffect(() => {
    placeCaptain(t.get());
    const to = standAt(target);
    const dist = Math.abs(to - t.get());
    if (dist < 0.001) return;
    if (reduce) {
      t.set(to);
      return;
    }
    const controls = animate(t, to, {
      duration: 0.5 + dist * 2.4,
      ease: [0.45, 0, 0.2, 1],
      delay: justCleared ? 0.9 : 0,
      onComplete: () => play("tick"),
    });
    return () => controls.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target, reduce]);

  // Taps on the sea make ripples; the lighthouse flashes when tapped.
  const svgRef = useRef<SVGSVGElement>(null);
  const [ripples, setRipples] = useState<{ id: number; x: number; y: number }[]>([]);
  const [flash, setFlash] = useState(0);
  const splash = (e: React.PointerEvent) => {
    const svg = svgRef.current;
    const m = svg?.getScreenCTM();
    if (!svg || !m) return;
    const pt = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
    const id = Date.now() + Math.random();
    play("tap");
    setRipples((r) => [...r.slice(-4), { id, x: pt.x, y: pt.y }]);
    setTimeout(() => setRipples((r) => r.filter((x) => x.id !== id)), 1000);
  };

  return (
    <svg
      ref={svgRef}
      viewBox="0 0 400 600"
      className="block h-auto w-full select-none"
      role="group"
      aria-label="Season 1 roadmap: 4 missions on Harbor Island"
    >
      {/* Sea and waves */}
      <rect width="400" height="600" fill="var(--sea)" onPointerDown={splash} />
      <g
        opacity="0.35"
        stroke="#ffffff"
        strokeWidth="2"
        fill="none"
        strokeLinecap="round"
        pointerEvents="none"
      >
        {[40, 130, 250, 360, 470, 585].map((y, i) => (
          <path
            key={y}
            className={reduce ? undefined : "wave"}
            style={{ animationDelay: `${i * -1.1}s` }}
            d={`M${-40 + (i % 2) * 20} ${y} q10 -6 20 0 t20 0 M${120 + (i % 3) * 30} ${y + 14} q10 -6 20 0 t20 0 M${300 - (i % 2) * 40} ${y - 6} q10 -6 20 0 t20 0`}
          />
        ))}
      </g>

      {/* Ripples where the sea was tapped */}
      <g pointerEvents="none">
        <AnimatePresence>
          {ripples.map((r) => (
            <g key={r.id}>
              {[0, 0.15].map((d) => (
                <motion.circle
                  key={d}
                  cx={r.x}
                  cy={r.y}
                  fill="none"
                  stroke="#ffffff"
                  strokeWidth="2.5"
                  initial={{ r: 2, opacity: 0.85 }}
                  animate={{ r: 26, opacity: 0 }}
                  transition={{ duration: 0.9, delay: d, ease: [0.16, 1, 0.3, 1] }}
                />
              ))}
            </g>
          ))}
        </AnimatePresence>
      </g>

      {/* Season 2 island in the fog */}
      <g opacity="0.85">
        <path
          d="M18 120 C 6 80 40 40 90 44 C 130 46 150 80 140 112 C 128 146 40 150 18 120 Z"
          fill="var(--sand)"
        />
        <path
          d="M30 116 C 22 86 48 58 88 60 C 118 62 132 86 124 108 C 114 134 50 136 30 116 Z"
          fill="var(--leaf)"
          opacity="0.9"
        />
        <ellipse cx="80" cy="92" rx="78" ry="58" fill="var(--night)" opacity="0.72" />
        <g transform="translate(80 84)">
          <rect x="-7" y="-1" width="14" height="11" rx="2.5" fill="var(--haze)" />
          <path
            d="M-4.5 -1 v-3.5 a4.5 4.5 0 0 1 9 0 v3.5"
            stroke="var(--haze)"
            strokeWidth="2.2"
            fill="none"
          />
        </g>
        <text
          x="80"
          y="118"
          textAnchor="middle"
          className="display"
          fontSize="13"
          fontWeight="600"
          fill="var(--paper)"
        >
          Season 2
        </text>
      </g>

      {/* Harbor Island */}
      <path
        d="M36 590 C 6 500 34 420 54 360 C 26 300 50 216 128 178 C 196 146 270 150 330 168 C 384 186 392 250 370 300 C 352 344 384 400 386 456 C 390 530 356 580 320 596 Z"
        fill="var(--sand)"
      />
      <path
        d="M52 578 C 26 500 50 424 70 364 C 46 306 68 228 136 194 C 198 164 266 168 324 184 C 368 200 374 254 356 296 C 338 342 370 398 370 454 C 372 522 344 566 314 580 Z"
        fill="var(--leaf)"
      />

      {/* Lighthouse rock at the end of the path */}
      <ellipse cx="330" cy="104" rx="34" ry="16" fill="var(--sand)" />
      <g
        transform="translate(330 92)"
        className="cursor-pointer"
        role="button"
        tabIndex={-1}
        aria-label="Flash the lighthouse"
        onClick={() => {
          play("coin");
          setFlash((f) => f + 1);
        }}
      >
        <path
          className={reduce ? undefined : "beam"}
          d="M0 -52 L-90 -80 L-90 -24 Z M0 -52 L 80 -84 L 80 -26 Z"
          fill="#ffffff"
          opacity="0.3"
        />
        {flash > 0 && (
          <motion.g
            key={flash}
            initial={{ opacity: 0 }}
            animate={{ opacity: [0, 1, 1, 0] }}
            transition={{ duration: 1.1, times: [0, 0.08, 0.35, 1], ease: "easeOut" }}
            pointerEvents="none"
          >
            <path d="M0 -52 L-140 -100 L-140 -4 Z M0 -52 L 130 -104 L 130 -2 Z" fill="#fff4b8" />
            <circle cy="-52" r="18" fill="#fffbe0" />
          </motion.g>
        )}
        <path d="M-9 0 L-6 -46 h12 L9 0 Z" fill="#ffffff" stroke="rgba(0,0,0,0.12)" />
        <path d="M-8 -12 h16 M-7 -26 h14" stroke="#e8395a" strokeWidth="5" />
        <rect x="-8" y="-58" width="16" height="12" rx="2" fill="#ffd86b" />
        <path d="M-10 -58 h20 l-10 -8 z" fill="#e8395a" />
      </g>

      {/* Docks, cranes, containers and palms */}
      <Crane x={312} y={470} />
      <Containers x={300} y={500} rows={2} cols={4} />
      <Containers x={70} y={384} rows={2} cols={3} />
      <Crane x={176} y={236} />
      <Containers x={196} y={292} rows={1} cols={3} />
      <Palm x={62} y={548} s={1.1} />
      <Palm x={210} y={540} s={0.9} />
      <Palm x={350} y={282} />
      <Palm x={84} y={236} s={0.9} />
      <Palm x={220} y={350} s={0.8} />

      {/* The road: full route faint, travelled part bold */}
      <path
        ref={roadRef}
        d={PATH}
        fill="none"
        stroke="rgba(255,255,255,0.75)"
        strokeWidth="14"
        strokeLinecap="round"
      />
      <path
        d={PATH}
        fill="none"
        stroke="var(--sand)"
        strokeWidth="9"
        strokeLinecap="round"
        strokeDasharray="1 10"
      />
      <motion.path
        d={PATH}
        fill="none"
        stroke="var(--brand)"
        strokeWidth="7"
        strokeLinecap="round"
        initial={{ pathLength: reduce ? progress : prevProgress }}
        animate={{ pathLength: progress }}
        transition={{ duration: 1.4, ease: [0.16, 1, 0.3, 1], delay: justCleared ? 0.4 : 0 }}
      />

      {/* Ships */}
      {!reduce ? (
        <>
          <g>
            <Ship cargo={3} />
            <animateMotion
              dur="26s"
              repeatCount="indefinite"
              path="M-60 30 C 120 10, 240 40, 470 22"
            />
          </g>
          <g transform="scale(-1 1)">
            <g>
              <Ship cargo={2} />
              <animateMotion
                dur="34s"
                repeatCount="indefinite"
                path="M-470 590 C -300 580, -150 596, 60 588"
              />
            </g>
          </g>
        </>
      ) : (
        <g transform="translate(200 28)">
          <Ship cargo={3} />
        </g>
      )}

      {/* The captain walks under the stops and their flags. */}
      <g ref={captainRef} pointerEvents="none">
        <Captain />
      </g>

      {/* Mission stops */}
      {NODES.map((n) => {
        const st = statuses[n.id];
        const m = missions.find((x) => x.id === n.id)!;
        const isSel = selected === n.id;
        const ring = st === "cleared" ? "var(--heal)" : st === "live" ? "var(--brand)" : "#a9b5c8";
        const fill = st === "locked" ? "#e6ebf2" : "#ffffff";
        const glyph = st === "locked" ? "#8a97ad" : st === "cleared" ? "#0fa47a" : "#1f6bff";
        return (
          <g
            key={n.id}
            role="button"
            tabIndex={0}
            aria-label={`Mission ${m.number}: ${m.title}, ${st}`}
            aria-pressed={isSel}
            onClick={() => onSelect(n.id)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onSelect(n.id);
              }
            }}
            className="map-node cursor-pointer outline-none"
          >
            {st === "live" && (
              <circle
                cx={n.x}
                cy={n.y}
                r="26"
                fill="var(--brand)"
                className={reduce ? undefined : "node-pulse"}
              />
            )}
            <ellipse cx={n.x} cy={n.y + 26} rx="20" ry="5" fill="rgba(0,0,0,0.16)" />
            <motion.g
              initial={justCleared === n.id && !reduce ? { scale: 0.6 } : false}
              animate={{ scale: isSel ? 1.08 : 1 }}
              transition={{ type: "spring", stiffness: 380, damping: 18 }}
              style={{ transformOrigin: `${n.x}px ${n.y}px`, transformBox: "view-box" }}
            >
              <circle cx={n.x} cy={n.y + 4} r="25" fill="rgba(0,0,0,0.18)" />
              <circle cx={n.x} cy={n.y} r="25" fill={fill} stroke={ring} strokeWidth="5" />
              <g transform={`translate(${n.x} ${n.y - 3})`}>
                {st === "locked" ? (
                  <g>
                    <rect x="-7" y="-2" width="14" height="11" rx="2.5" fill={glyph} />
                    <path
                      d="M-4.5 -2 v-3.5 a4.5 4.5 0 0 1 9 0 v3.5"
                      stroke={glyph}
                      strokeWidth="2.2"
                      fill="none"
                    />
                  </g>
                ) : (
                  <NodeGlyph id={n.id} color={glyph} />
                )}
              </g>
              <text
                x={n.x}
                y={n.y + 17}
                textAnchor="middle"
                fontSize="7.5"
                fontWeight="700"
                fill={st === "locked" ? "#8a97ad" : "#14213d"}
                className="display"
              >
                {st === "cleared" ? "DONE" : `NO. ${m.number}`}
              </text>
              {st === "cleared" && (
                <g transform={`translate(${n.x + 18} ${n.y - 18})`}>
                  <circle r="9" fill="var(--heal)" stroke="#ffffff" strokeWidth="2.5" />
                  <path
                    d="M-4 0 l3 3 l5 -6"
                    stroke="#ffffff"
                    strokeWidth="2.4"
                    fill="none"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </g>
              )}
            </motion.g>
            {/* Name flag */}
            <g transform={`translate(${n.x} ${n.y - 40})`}>
              {(() => {
                const label = st === "live" ? `Start: ${m.district}` : m.district;
                return (
                  <>
                    <rect
                      x={-label.length * 3.3 - 10}
                      y="-13"
                      width={label.length * 6.6 + 20}
                      height="20"
                      rx="10"
                      fill={st === "live" ? "var(--brand)" : "rgba(255,255,255,0.94)"}
                    />
                    <text
                      y="1.5"
                      textAnchor="middle"
                      fontSize="11"
                      fontWeight="600"
                      className="display"
                      fill={st === "live" ? "#ffffff" : "#14213d"}
                    >
                      {label}
                    </text>
                  </>
                );
              })()}
            </g>
          </g>
        );
      })}
    </svg>
  );
}
