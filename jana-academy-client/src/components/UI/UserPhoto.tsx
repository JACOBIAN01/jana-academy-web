import { useState, type ReactNode } from "react";
import Logo from "../../assets/logo.png";

type Props = {
  /** The person's photo address, if they have one. A list is tried in order,
      moving on when one fails to load. */
  src?: string | null | (string | null | undefined)[];
  className: string;
  /** Shown when there's no photo or it fails to load. The academy logo by default. */
  fallback?: ReactNode;
};

// Photo addresses that failed to load, kept until the page reloads. Each page
// draws its own menu bar, so without this a broken photo would be fetched
// again, and show as an empty circle, on every page change.
const failedPhotos = new Set<string>();

/**
 * A person's photo. Google photo links can expire or be refused, so a photo
 * that fails to load is swapped for the fallback instead of a broken image.
 * Always decorative (alt=""): the person's name is shown or read beside it.
 */
export default function UserPhoto({ src, className, fallback }: Props) {
  // Re-renders once a photo fails, to show the next one or the fallback.
  const [, setFailures] = useState(0);

  const sources = Array.isArray(src) ? src : [src];
  const photo = sources.find((s): s is string => !!s && !failedPhotos.has(s));

  if (!photo) {
    return fallback ?? <img src={Logo} alt="" className={className} />;
  }

  return (
    <img
      // A fresh image for each address, so one's error can't land on the next.
      key={photo}
      src={photo}
      alt=""
      // Google's photo server can refuse requests that send the page address.
      referrerPolicy="no-referrer"
      onError={() => {
        failedPhotos.add(photo);
        setFailures((n) => n + 1);
      }}
      className={className}
    />
  );
}
