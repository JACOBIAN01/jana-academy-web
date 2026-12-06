import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { useAuthStore } from "../../store/authStore";
import { homeFirstScreenLoaded } from "../../utils/homeEarlyLoad";
import { pagePath } from "../../utils/pagePath";

// The opening, in seconds. The start (the cloth, its border drawing down, the
// knot) always plays in full. The knot then holds for as long as the home
// page is still loading, but no longer than MAX_WAIT, and the cloth parts.
const INTRO = 1.7;
const MAX_WAIT = 4;
const OUTRO = 2.2;

const SEEN_KEY = "laal-paar-opening-seen";

/**
 * The cloth's border, like the site's paar band: from the edge in, a wide red
 * stripe, a gap, a thin red stripe, a gap and the gold thread. Each is a
 * stroke along the cloth's edge, painted widest first; half of each falls
 * outside the cloth, so what shows is half these widths.
 */
const BORDER = [
  { className: "stroke-zari-400", width: 44 },
  { className: "stroke-white", width: 40 },
  { className: "stroke-laal-600", width: 34 },
  { className: "stroke-white", width: 28 },
  { className: "stroke-laal-600", width: 22 },
];

/** Where the pleats sit, from the cloth's edge (0) to the screen's side (1). */
const PLEATS = [0.24, 0.5, 0.76];

type Point = [number, number];

const easeInOut = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const easeOut = (x: number) => 1 - Math.pow(1 - x, 3);
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
/** How far along (0 to 1) a step is at time `t`, if it starts at `start` and lasts `length`. */
const step = (t: number, start: number, length: number, ease = easeInOut) => ease(clamp01((t - start) / length));

const pt = ([x, y]: Point) => `${x.toFixed(1)},${y.toFixed(1)}`;
const curve = (p: Point[]) => `M${pt(p[0])} C${pt(p[1])} ${pt(p[2])} ${pt(p[3])}`;
/** One half of the cloth: from its edge curve out to `outerX`, past the screen's side. */
const half = (p: Point[], outerX: number, h: number) =>
  `M${outerX},-40 L${pt(p[0])} C${pt(p[1])} ${pt(p[2])} ${pt(p[3])} L${outerX},${h + 40} Z`;

/** Plays once per visit, only for a visit that opens on the home page. */
function shouldPlay(): boolean {
  if (pagePath(window.location.pathname) !== "/" || document.hidden) return false;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
  try {
    return !sessionStorage.getItem(SEEN_KEY);
  } catch {
    return true; // storage blocked: play it
  }
}

type Parts = {
  svg: SVGSVGElement;
  paths: Map<string, Element[]>;
  border: SVGElement[];
  buti: SVGElement[];
  pleats: SVGElement[];
  scallops: SVGElement[];
  knot: SVGElement;
  ring: SVGElement;
  coverLeft: SVGElement;
  coverRight: SVGElement;
};

function findParts(root: HTMLElement): Parts {
  const all = (selector: string) => [...root.querySelectorAll<SVGElement>(selector)];
  const paths = new Map<string, Element[]>();
  for (const el of all("[data-k]")) {
    const key = el.dataset.k!;
    paths.set(key, [...(paths.get(key) ?? []), el]);
  }
  return {
    svg: root.querySelector("svg")!,
    paths,
    border: all("[data-border]"),
    buti: all("[data-buti]"),
    pleats: all("[data-pleats]"),
    scallops: all("[data-scallops]"),
    knot: root.querySelector("[data-knot]")!,
    ring: root.querySelector("[data-ring]")!,
    coverLeft: root.querySelector("[data-cover='left']")!,
    coverRight: root.querySelector("[data-cover='right']")!,
  };
}

/**
 * Draws the opening at `t` seconds, on a screen `w` by `h`. `opensAt` is when
 * the cloth starts to part (Infinity while still waiting). `band` is where the
 * menu bar's paar band is, so it can spread out from the middle as the cloth
 * leaves.
 */
function drawFrame(parts: Parts, t: number, opensAt: number, w: number, h: number, band: DOMRect | null) {
  const set = (key: string, d: string) => parts.paths.get(key)?.forEach((el) => el.setAttribute("d", d));
  const cx = w / 2;
  const u = t - opensAt; // time since the cloth began to part

  parts.svg.setAttribute("viewBox", `0 0 ${w} ${h}`);

  // The seam where the two halves meet: a gentle S that sways while waiting.
  const sway = Math.sin(t * 2) * w * 0.008 * (1 - step(u, -0.1, 0.5));
  const seam: Point[] = [
    [cx, -24],
    [cx + w * 0.035 + sway, h * 0.32],
    [cx - w * 0.035 - sway, h * 0.68],
    [cx, h + 24],
  ];
  // Each point of an edge moves on its own: the middle lets go first and the
  // top last, so the edges curve as the cloth parts.
  const moved = [step(u, 0.5, 1.5), step(u, 0.2, 1.4), step(u, 0.28, 1.42), step(u, 0.36, 1.46)];
  const offLeft = -w * 0.12 - 30;
  const offRight = w - offLeft;
  const left = seam.map(([x, y], i): Point => [x + (offLeft - x) * moved[i], y]);
  const right = seam.map(([x, y], i): Point => [x + (offRight - x) * moved[i], y]);

  set("Lhalf", half(left, -w, h));
  set("Rhalf", half(right, 2 * w, h));
  set("Ledge", curve(left));
  set("Redge", curve(right));
  // Pleats sit between the edge and the side, so they bunch up as it parts.
  PLEATS.forEach((k, i) => {
    set(`Lpleat${i}`, curve(left.map(([x, y]): Point => [x + (-12 - x) * k, y])));
    set(`Rpleat${i}`, curve(right.map(([x, y]): Point => [x + (w + 12 - x) * k, y])));
  });

  const drawn = 1 - step(t, 0.1, 1.3);
  for (const el of parts.border) el.style.strokeDashoffset = String(drawn);
  const woven = step(t, 0, 0.8, easeOut);
  for (const el of parts.buti) el.style.opacity = String(0.55 * woven);
  for (const el of parts.pleats) el.style.opacity = String(woven);
  for (const el of parts.scallops) el.style.opacity = String(step(t, 1.2, 0.35));

  // The knot comes in, holds (its gold ring turning) and loosens as it parts.
  const tied = step(t, 0.8, 0.6, easeOut);
  const loosened = step(u, 0, 0.4);
  parts.knot.style.opacity = String(tied * (1 - loosened));
  parts.knot.setAttribute("transform", `translate(${cx} ${h / 2}) scale(${0.92 + 0.08 * tied + 0.06 * loosened})`);
  parts.ring.setAttribute("transform", `rotate(${(t * 28).toFixed(1)})`);

  // Covers the menu bar's paar band, then opens from the middle, so the band
  // spreads outward as the cloth leaves.
  const spread = (step(u, 0.9, 1.2) * w) / 2;
  if (band && u >= 0) {
    for (const el of [parts.coverLeft, parts.coverRight]) {
      el.setAttribute("y", String(band.top));
      el.setAttribute("height", String(band.height));
    }
    parts.coverLeft.setAttribute("x", String(band.left));
    parts.coverLeft.setAttribute("width", String(Math.max(0, cx - spread - band.left)));
    parts.coverRight.setAttribute("x", String(cx + spread));
    parts.coverRight.setAttribute("width", String(Math.max(0, band.right - cx - spread)));
  }
}

/**
 * The Laal Paar opening: white sari cloth with a red border down the middle,
 * held by a round knot saying স্বাগতম (welcome). Once the home page's first
 * screen has loaded, the knot loosens and the cloth parts like a curtain.
 *
 * It plays once per visit, only when the visit opens on the home page, and
 * not at all with "reduce motion" on. Any tap, key or scroll ends it at once.
 * It is hidden from screen readers; the page behind it is there to read.
 */
export default function LaalPaarOpening() {
  const [playing, setPlaying] = useState(shouldPlay);
  const [leaving, setLeaving] = useState(false);
  const [small] = useState(() => window.innerWidth < 640);
  const [dataLoaded, setDataLoaded] = useState(false);
  const authLoading = useAuthStore((s) => s.loading);
  const root = useRef<HTMLDivElement>(null);
  const ready = useRef(false);
  const id = `opening${useId().replace(/[^a-zA-Z0-9]/g, "")}`;

  useEffect(() => {
    ready.current = dataLoaded && !authLoading;
  }, [dataLoaded, authLoading]);

  // Ready when the home page's code, both banners and the news have loaded
  // (or failed: the page shows those errors itself) and sign-in is settled.
  useEffect(() => {
    if (!playing) return;
    let live = true;
    (homeFirstScreenLoaded() ?? Promise.resolve()).then(() => {
      if (live) setDataLoaded(true);
    });
    return () => {
      live = false;
    };
  }, [playing]);

  // A layout effect, so the first frame is drawn before the page is shown.
  useLayoutEffect(() => {
    if (!playing || !root.current) return;
    try {
      sessionStorage.setItem(SEEN_KEY, "1");
    } catch {
      // storage blocked: nothing to remember it in
    }
    const parts = findParts(root.current);
    const skipButton = root.current.querySelector<HTMLElement>("[data-skip]");
    const start = performance.now();
    let opensAt = Infinity;
    let band: DOMRect | null = null;
    let frame = 0;

    const beginParting = (t: number) => {
      opensAt = t;
      band = document.querySelector("nav .paar")?.getBoundingClientRect() ?? null;
      // Not needed once it parts (a tap still ends it), and it would sit over
      // the menu bar's buttons as they show through.
      if (skipButton) {
        skipButton.style.opacity = "0";
        skipButton.style.pointerEvents = "none";
      }
      // The page settles into place as the cloth leaves.
      document.getElementById("main")?.animate(
        [
          { transform: "translateY(8px) scale(1.015)", transformOrigin: "50% 0" },
          { transform: "none", transformOrigin: "50% 0" },
        ],
        { duration: 1700, delay: 400, easing: "cubic-bezier(0.2, 0.8, 0.2, 1)", fill: "backwards" },
      );
    };

    const tick = (now: number) => {
      const t = (now - start) / 1000;
      if (opensAt === Infinity) {
        if (ready.current) beginParting(Math.max(INTRO, t));
        else if (t >= INTRO + MAX_WAIT) beginParting(INTRO + MAX_WAIT);
      }
      drawFrame(parts, t, opensAt, window.innerWidth, window.innerHeight, band);
      if (t >= opensAt + OUTRO) {
        setPlaying(false);
        return;
      }
      frame = requestAnimationFrame(tick);
    };
    tick(start);
    return () => cancelAnimationFrame(frame);
  }, [playing]);

  // Any key or scroll ends it (taps are handled on the cloth itself).
  useEffect(() => {
    if (!playing) return;
    const skip = () => setLeaving(true);
    window.addEventListener("keydown", skip);
    window.addEventListener("wheel", skip, { passive: true });
    return () => {
      window.removeEventListener("keydown", skip);
      window.removeEventListener("wheel", skip);
    };
  }, [playing]);

  // Skipping fades the cloth away instead of playing the rest.
  useEffect(() => {
    if (!leaving) return;
    const timer = setTimeout(() => setPlaying(false), 300);
    return () => clearTimeout(timer);
  }, [leaving]);

  if (!playing) return null;

  const scale = small ? 0.75 : 1;
  const knotRadius = small ? 62 : 78;

  return (
    <div
      ref={root}
      onPointerDown={() => setLeaving(true)}
      className={`fixed inset-0 z-[90] overflow-hidden transition-opacity duration-300 ${leaving ? "opacity-0" : ""}`}
    >
      <svg aria-hidden="true" className="absolute inset-0 h-full w-full">
        <defs>
          {/* Small gold buti woven over the cloth. */}
          <pattern id={`${id}-buti`} width="28" height="28" patternUnits="userSpaceOnUse" className="fill-zari-400">
            <circle cx="14" cy="14" r="1.8" />
            <circle cx="14" cy="9.5" r="0.9" />
            <circle cx="14" cy="18.5" r="0.9" />
            <circle cx="9.5" cy="14" r="0.9" />
            <circle cx="18.5" cy="14" r="0.9" />
          </pattern>
          <clipPath id={`${id}-L`}>
            <path data-k="Lhalf" />
          </clipPath>
          <clipPath id={`${id}-R`}>
            <path data-k="Rhalf" />
          </clipPath>
        </defs>

        {/* Under the cloth, over the menu bar's band until it spreads out. */}
        <rect data-cover="left" className="fill-white" />
        <rect data-cover="right" className="fill-white" />

        {(["L", "R"] as const).map((side) => (
          <g key={side} clipPath={`url(#${id}-${side})`}>
            <path data-k={`${side}half`} className="fill-white" />
            <path data-k={`${side}half`} data-buti="" fill={`url(#${id}-buti)`} />
            <g data-pleats="" fill="none" strokeWidth={1.3} className="stroke-stone-200">
              {PLEATS.map((_, i) => (
                <path key={i} data-k={`${side}pleat${i}`} />
              ))}
            </g>
            <g fill="none">
              {BORDER.map(({ className, width }) => (
                <path
                  key={width}
                  data-k={`${side}edge`}
                  data-border=""
                  className={className}
                  strokeWidth={width * scale}
                  pathLength={1}
                  strokeDasharray="1 1"
                />
              ))}
            </g>
            {/* A scalloped gold edge along the border. */}
            <path
              data-k={`${side}edge`}
              data-scallops=""
              fill="none"
              className="stroke-zari-400"
              strokeWidth={5 * scale}
              strokeLinecap="round"
              strokeDasharray={`0 ${11 * scale}`}
            />
          </g>
        ))}

        <g data-knot="">
          <circle r={knotRadius} strokeWidth={2.5} className="fill-white stroke-laal-600" />
          <g data-ring="">
            <circle r={knotRadius - 7} fill="none" strokeWidth={1.4} strokeDasharray="3 4" className="stroke-zari-400" />
          </g>
          <text lang="bn" y={small ? 6 : 8} textAnchor="middle" fontSize={small ? 30 : 36} className="fill-laal-700 font-display">
            স্বাগতম
          </text>
          <text y={small ? 28 : 34} textAnchor="middle" fontSize={small ? 11 : 13} className="fill-zari-600 font-sans">
            Jana Academy
          </text>
        </g>
      </svg>

      <button
        type="button"
        data-skip=""
        onClick={() => setLeaving(true)}
        aria-label="Skip the opening"
        className="absolute right-3 top-3 min-h-11 min-w-11 rounded-sm px-3 text-sm font-semibold text-laal-700 transition-opacity duration-300 hover:bg-laal-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-laal-500 sm:right-5 sm:top-5"
      >
        Skip
      </button>
    </div>
  );
}
