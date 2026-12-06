import { useEffect, useState } from "react";
import { Download, MessageCircle, Share2 } from "lucide-react";
import { useUI } from "../../context/UIContext";
import ArenaDialog from "./ArenaDialog";
import { drawShareCard, type ShareCardInfo } from "./shareCard";
import { ordinal } from "./quizOrder";

type Props = {
  info: Omit<ShareCardInfo, "site">;
  onClose: () => void;
};

const FILE_NAME = "quiz-arena-result.png";

const primary =
  "inline-flex min-h-12 items-center justify-center gap-2 rounded-sm bg-laal-600 px-5 font-bold text-white transition hover:bg-laal-700 cursor-pointer";
const secondary =
  "inline-flex min-h-12 items-center justify-center gap-2 rounded-sm border border-stone-300 bg-white px-5 font-semibold text-stone-800 transition hover:border-laal-300 hover:text-laal-700 cursor-pointer";

/** A player's result as a picture, with ways to send it on. */
export default function ShareResult({ info, onClose }: Props) {
  const { addToast } = useUI();
  const [card, setCard] = useState<{ file: File; url: string } | null>(null);
  const [failed, setFailed] = useState(false);
  // Drawn once per dialog: the result doesn't change while it's open.
  const [drawn] = useState(info);

  const place = `${info.tied ? "joint " : ""}${ordinal(info.rank)}`;
  const players = `${info.players} ${info.players === 1 ? "player" : "players"}`;
  const link = `${window.location.origin}/quiz-arena`;
  const message = `I came ${place} of ${players} in ${info.quizName} at Jana Academy's Quiz Arena, with ${info.points} points. ${link}`;

  useEffect(() => {
    let url: string | null = null;
    let ignore = false;
    drawShareCard({ ...drawn, site: window.location.host })
      .then((blob) => {
        if (ignore) return;
        url = URL.createObjectURL(blob);
        setCard({ file: new File([blob], FILE_NAME, { type: "image/png" }), url });
      })
      .catch((err) => {
        console.error("Failed to draw the result card:", err);
        if (!ignore) setFailed(true);
      });
    return () => {
      ignore = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [drawn]);

  const canShareFiles = !!card && typeof navigator.canShare === "function" && navigator.canShare({ files: [card.file] });

  const share = async () => {
    if (!card) return;
    try {
      await navigator.share({ files: [card.file], text: message });
    } catch (err) {
      // Closing the share sheet isn't an error.
      if (err instanceof DOMException && err.name === "AbortError") return;
      console.error("Sharing failed:", err);
      addToast("Couldn't open sharing. Save the picture and send it instead.", "error");
    }
  };

  return (
    <ArenaDialog title="Share your result" onClose={onClose}>
      <div className="mx-auto aspect-[4/5] w-full max-w-64 overflow-hidden rounded-sm border border-stone-200 bg-zari-50">
        {card ? (
          <img
            src={card.url}
            alt={`Your result card: ${place} of ${players} in ${info.quizName}, ${info.points} points, ${info.correct} of ${info.questions} correct.`}
            className="h-full w-full object-contain"
          />
        ) : failed ? (
          <p role="alert" className="grid h-full place-items-center p-4 text-center text-sm text-stone-700">
            Couldn't make the picture. You can still send your result as a message.
          </p>
        ) : (
          <p className="grid h-full animate-pulse place-items-center text-sm text-stone-600">Making your picture…</p>
        )}
      </div>

      <div className="mt-5 flex flex-col gap-2.5">
        {canShareFiles && (
          <button type="button" onClick={share} className={primary}>
            <Share2 aria-hidden="true" className="h-4 w-4" />
            Share picture
          </button>
        )}
        {card && (
          <a href={card.url} download={FILE_NAME} className={canShareFiles ? secondary : primary}>
            <Download aria-hidden="true" className="h-4 w-4" />
            Save picture
          </a>
        )}
        <a
          href={`https://wa.me/?text=${encodeURIComponent(message)}`}
          target="_blank"
          rel="noopener noreferrer"
          className={secondary}
        >
          <MessageCircle aria-hidden="true" className="h-4 w-4" />
          Send on WhatsApp
          <span className="sr-only"> (opens in a new tab)</span>
        </a>
      </div>
      {!canShareFiles && card && (
        <p className="mt-3 text-sm text-stone-600">
          WhatsApp gets your result as a message. To send the picture too, save it and attach it.
        </p>
      )}
    </ArenaDialog>
  );
}
