import Logo from "../../assets/logo.png";
import { ordinalSuffix } from "./quizOrder";

export type ShareCardInfo = {
  quizName: string;
  playerName: string;
  rank: number;
  /** Shares the rank with someone else. */
  tied: boolean;
  players: number;
  points: number;
  correct: number;
  questions: number;
  date: Date;
  /** The site's address, written at the foot of the card. */
  site: string;
};

// 4:5, the tallest shape WhatsApp and Instagram show without cropping.
const WIDTH = 1080;
const HEIGHT = 1350;

// The site's theme colours (index.css).
const PAPER = "#fbf7ec"; // zari-50
const LAAL = "#b3121f"; // laal-600
const LAAL_DARK = "#8a0a16"; // laal-700
const ZARI = "#c9962b"; // zari-400
const INK = "#1c1917"; // stone-900
const MUTED = "#57534e"; // stone-600

const DISPLAY = '"Tiro Bangla", "Hind Siliguri", Georgia, serif';
const SANS = '"Hind Siliguri", system-ui, sans-serif';

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("The logo didn't load"));
    img.src = src;
  });
}

/** The largest font size up to `size` at which `text` fits in `maxWidth`. */
function fitFont(ctx: CanvasRenderingContext2D, text: string, font: (size: number) => string, size: number, maxWidth: number) {
  let s = size;
  ctx.font = font(s);
  while (s > 12 && ctx.measureText(text).width > maxWidth) {
    s -= 2;
    ctx.font = font(s);
  }
  return s;
}

/** Splits text into at most `maxLines` lines that fit `maxWidth`, ending in "…" if cut short. */
function wrap(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, maxLines: number) {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (ctx.measureText(next).width <= maxWidth || !line) {
      line = next;
    } else {
      lines.push(line);
      line = word;
    }
  }
  if (line) lines.push(line);
  if (lines.length <= maxLines) return lines;
  const kept = lines.slice(0, maxLines);
  let last = kept[maxLines - 1];
  while (last && ctx.measureText(`${last}…`).width > maxWidth) last = last.slice(0, -1);
  kept[maxLines - 1] = `${last.trimEnd()}…`;
  return kept;
}

/** The laal paar border on all four sides: wide red, thin red, gold thread. */
function drawBorder(ctx: CanvasRenderingContext2D) {
  const bands: [number, string][] = [
    [0, LAAL],
    [20, PAPER],
    [28, LAAL],
    [36, PAPER],
    [44, ZARI],
    [48, PAPER],
  ];
  for (const [inset, colour] of bands) {
    ctx.fillStyle = colour;
    ctx.fillRect(inset, inset, WIDTH - inset * 2, HEIGHT - inset * 2);
  }
}

/** Draws a player's quiz result as a PNG for sharing. */
export async function drawShareCard(info: ShareCardInfo): Promise<Blob> {
  const suffix = ordinalSuffix(info.rank);
  const dateText = info.date.toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" });

  // Canvas draws with whatever fonts are loaded, so fetch the ones the card
  // uses (with the characters it needs, Bengali names included) first.
  const text = [info.quizName, info.playerName, dateText, info.site, "Jana Academy Quiz Arena Joint of players points correct", suffix].join(" ");
  await Promise.allSettled([
    document.fonts.load(`64px ${DISPLAY}`, text),
    document.fonts.load(`500 40px ${SANS}`, text),
    document.fonts.load(`600 40px ${SANS}`, text),
  ]);
  const logo = await loadImage(Logo).catch(() => null);

  const canvas = document.createElement("canvas");
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("This browser can't draw pictures");

  drawBorder(ctx);
  const cx = WIDTH / 2;
  const maxWidth = WIDTH - 220;
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";

  // Who it's from.
  if (logo) {
    // The logo's corners are dark; the site always shows it in a circle.
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, 169, 65, 0, Math.PI * 2);
    ctx.clip();
    ctx.drawImage(logo, cx - 65, 104, 130, 130);
    ctx.restore();
  }
  ctx.fillStyle = LAAL_DARK;
  ctx.font = `60px ${DISPLAY}`;
  ctx.fillText("Jana Academy", cx, 304);
  ctx.fillStyle = MUTED;
  ctx.font = `500 32px ${SANS}`;
  ctx.fillText("Quiz Arena", cx, 352);

  // The quiz.
  ctx.fillStyle = INK;
  ctx.font = `50px ${DISPLAY}`;
  const nameLines = wrap(ctx, info.quizName, maxWidth, 2);
  nameLines.forEach((line, i) => ctx.fillText(line, cx, 442 + i * 60));

  // The place: the one big thing on the card.
  const rankTop = nameLines.length > 1 ? 534 : 520;
  if (info.tied) {
    ctx.fillStyle = LAAL;
    ctx.font = `600 40px ${SANS}`;
    ctx.fillText("Joint", cx, rankTop + 60);
  }
  const numberText = String(info.rank);
  const numberSize = fitFont(ctx, numberText, (s) => `${s}px ${DISPLAY}`, 300, maxWidth - 160);
  const numberWidth = ctx.measureText(numberText).width;
  const suffixSize = Math.round(numberSize * 0.36);
  ctx.font = `${suffixSize}px ${DISPLAY}`;
  const suffixWidth = ctx.measureText(suffix).width;
  const rankBaseline = rankTop + 300;
  const left = cx - (numberWidth + suffixWidth) / 2;
  ctx.textAlign = "left";
  ctx.fillStyle = LAAL;
  ctx.font = `${numberSize}px ${DISPLAY}`;
  ctx.fillText(numberText, left, rankBaseline);
  ctx.font = `${suffixSize}px ${DISPLAY}`;
  ctx.fillText(suffix, left + numberWidth + 4, rankBaseline - numberSize * 0.42);
  ctx.textAlign = "center";
  ctx.fillStyle = MUTED;
  ctx.font = `500 42px ${SANS}`;
  ctx.fillText(`of ${info.players} ${info.players === 1 ? "player" : "players"}`, cx, rankBaseline + 70);

  // Points and correct answers, either side of a gold thread.
  const statsTop = rankBaseline + 130;
  ctx.fillStyle = ZARI;
  ctx.fillRect(cx - 1.5, statsTop, 3, 130);
  const stat = (x: number, value: string, label: string) => {
    ctx.fillStyle = INK;
    fitFont(ctx, value, (s) => `${s}px ${DISPLAY}`, 88, 360);
    ctx.fillText(value, x, statsTop + 82);
    ctx.fillStyle = MUTED;
    ctx.font = `500 32px ${SANS}`;
    ctx.fillText(label, x, statsTop + 126);
  };
  stat(cx - 220, String(info.points), info.points === 1 ? "point" : "points");
  stat(cx + 220, `${info.correct} of ${info.questions}`, "correct");

  // Who played, when, and where.
  const footTop = statsTop + 210;
  ctx.fillStyle = INK;
  fitFont(ctx, info.playerName, (s) => `600 ${s}px ${SANS}`, 46, maxWidth);
  ctx.fillText(info.playerName, cx, footTop);
  ctx.fillStyle = MUTED;
  ctx.font = `500 30px ${SANS}`;
  ctx.fillText(dateText, cx, footTop + 46);
  ctx.fillStyle = LAAL_DARK;
  ctx.font = `600 30px ${SANS}`;
  ctx.fillText(info.site, cx, HEIGHT - 76);

  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("The picture couldn't be made"))), "image/png")
  );
}
