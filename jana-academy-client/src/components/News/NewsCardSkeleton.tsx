import Skeleton from "react-loading-skeleton";
import "react-loading-skeleton/dist/skeleton.css";

export default function NewsCardSkeleton() {
  return (
    <div className="min-w-70 max-w-70 bg-white rounded-lg shadow border border-gray-200 overflow-hidden flex-shrink-0">
      {/* Image */}
      <Skeleton height={144} />

      <div className="p-3">
        {/* Source */}
        <Skeleton width={80} height={12} />

        {/* Title */}
        <div className="mt-2">
          <Skeleton height={18} />
          <Skeleton height={18} width="80%" />
        </div>

        {/* Description */}
        <div className="mt-2">
          <Skeleton height={12} />
          <Skeleton height={12} />
        </div>

        {/* Button */}
        <div className="mt-3">
          <Skeleton width={90} height={14} />
        </div>
      </div>
    </div>
  );
}
