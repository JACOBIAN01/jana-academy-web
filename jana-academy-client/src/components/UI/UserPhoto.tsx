import { useState, type ReactNode } from "react";
import Logo from "../../assets/logo.png";

type Props = {
  /** The person's photo address, if they have one. */
  src?: string | null;
  className: string;
  /** Shown when there's no photo or it fails to load. The academy logo by default. */
  fallback?: ReactNode;
};

/**
 * A person's photo. Google photo links can expire or be refused, so a photo
 * that fails to load is swapped for the fallback instead of a broken image.
 * Always decorative (alt=""): the person's name is shown or read beside it.
 */
export default function UserPhoto({ src, className, fallback }: Props) {
  // Remembers which address failed, so a new photo address gets a fresh try.
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  if (!src || src === failedSrc) {
    return fallback ?? <img src={Logo} alt="" className={className} />;
  }

  return (
    <img
      src={src}
      alt=""
      // Google's photo server can refuse requests that send the page address.
      referrerPolicy="no-referrer"
      onError={() => setFailedSrc(src)}
      className={className}
    />
  );
}
