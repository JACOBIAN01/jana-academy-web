import Logo from "../../assets/logo.png";

type FeedbackItem = {
  _id: string;
  feedbackText: string;
  createdAt: string;
  userId: {
    name: string;
    email: string;
    photoURL?: string;
  };
};

type FeedbackTabProps = {
  feedbacks: FeedbackItem[];
};

export default function FeedbackTab({ feedbacks }: FeedbackTabProps) {
  return (
    <div className="bg-white border border-rose-100 rounded-3xl p-6 md:p-8 shadow-xs space-y-6 animate-fade-in text-left">
      <h3 className="text-lg font-bold text-gray-900 border-b border-gray-50 pb-3">
        Student Suggestion & Feedback Box
      </h3>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {feedbacks.map((f) => (
          <div
            key={f._id}
            className="border border-rose-100/50 rounded-2xl p-5 hover:bg-rose-50/5 hover:shadow-xs transition space-y-3"
          >
            <p className="text-sm text-gray-700 italic leading-relaxed">
              "{f.feedbackText}"
            </p>

            <div className="flex items-center gap-3 border-t border-gray-50 pt-3">
              <img
                src={f.userId?.photoURL || Logo}
                alt={f.userId?.name}
                className="w-8 h-8 rounded-full border border-rose-50 object-cover"
              />
              <div>
                <p className="text-xs font-bold text-gray-900">
                  {f.userId?.name || "Deleted User"}
                </p>
                <p className="text-[9px] text-gray-400 uppercase font-semibold tracking-wider mt-0.5">
                  {new Date(f.createdAt).toLocaleDateString()}
                </p>
              </div>
            </div>
          </div>
        ))}

        {feedbacks.length === 0 && (
          <div className="col-span-2 py-8 text-center text-gray-500 font-medium">
            No user feedback reports available yet.
          </div>
        )}
      </div>
    </div>
  );
}
