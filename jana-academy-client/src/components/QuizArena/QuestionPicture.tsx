import { serverUrl } from "../../utils/api";

type Props = {
  /** The server path of the picture (QuestionItem.image). */
  image: string;
  /** What it shows; a plain fallback names the question when there's none. */
  alt: string;
  number: number;
};

/** A question's picture, mounted on a white card like a print pinned to the slate. */
export default function QuestionPicture({ image, alt, number }: Props) {
  return (
    <div className="mt-4 rounded-sm bg-white p-2">
      <img
        src={serverUrl(image)}
        alt={alt || `Picture for question ${number}`}
        loading="lazy"
        className="mx-auto max-h-[40vh] w-auto max-w-full object-contain"
      />
    </div>
  );
}
