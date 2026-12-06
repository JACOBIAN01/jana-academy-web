import { useState } from "react";
import { Phone, MapPin, Send, CheckCircle, Mail } from "lucide-react";
import { Link } from "react-router-dom";
import { useUI } from "../../context/UIContext";
import { useAuth } from "../../Auth/AuthProvider";
import GoogleSignIn from "../Auth/GoogleSignIn";
import Paar from "../UI/Paar";
import BengaliDate from "./BengaliDate";
import { api, errorMessage } from "../../utils/api";

const QUICK_LINKS = [
  { to: "/", title: "Home" },
  { to: "/about", title: "About the academy" },
  { to: "/gallery", title: "Event gallery" },
  { to: "/quiz-arena", title: "Quiz Arena" },
  { to: "/profile", title: "My profile" },
];

const CONTACT_LINK_CLASS =
  "flex w-fit min-h-10 items-center gap-2 rounded-sm hover:text-laal-700 hover:underline underline-offset-4 transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-laal-500";

export default function Footer() {
  const [feedbackText, setFeedbackText] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const { addToast } = useUI();
  const { user, loading } = useAuth();
  const handleSubmitFeedback = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!feedbackText.trim()) return;

    setIsSubmitting(true);
    try {
      await api("/feedback", {
        method: "POST",
        body: { feedbackText: feedbackText.trim() },
      });

      setIsSubmitted(true);
      setFeedbackText("");
      setTimeout(() => setIsSubmitted(false), 5000);
      addToast("Feedback submitted successfully!", "success");
    } catch (err) {
      addToast(errorMessage(err, "Failed to submit feedback"), "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <footer className="mt-auto bg-white text-stone-600">
      <Paar edge="top" />
      <div className="max-w-7xl mx-auto px-4 md:px-6 py-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-[1.2fr_0.8fr_1.2fr] gap-8 items-start">
        <div className="space-y-3">
          <h3 className="text-2xl text-laal-700">Jana Academy</h3>
          <p className="text-sm text-stone-600 leading-relaxed max-w-sm">
            Founded in 2019 in Purba Medinipur, Jana Academy is a non-governmental
            academic and cultural organization dedicated to empowering creativity,
            education, and culture.
          </p>

          {/* The phone number and email start a call or an email when tapped. */}
          <address className="not-italic text-sm text-stone-600">
            <div className="flex min-h-10 items-center gap-2">
              <MapPin className="w-4 h-4 text-laal-600 flex-shrink-0" />
              <span>Bhagwanpur, Purba Medinipur, West Bengal</span>
            </div>
            <a href="tel:+917001997741" className={CONTACT_LINK_CLASS}>
              <Phone className="w-4 h-4 text-laal-600 flex-shrink-0" />
              <span>+91 7001997741</span>
            </a>
            <a href="mailto:janaacademy2019@gmail.com" className={CONTACT_LINK_CLASS}>
              <Mail className="w-4 h-4 text-laal-600 flex-shrink-0" />
              <span>janaacademy2019@gmail.com</span>
            </a>
          </address>
        </div>

        <nav aria-label="Footer" className="space-y-3 lg:pl-8">
          <h3 className="text-xl text-stone-900">Quick links</h3>
          <ul className="text-sm">
            {QUICK_LINKS.map(({ to, title }) => (
              <li key={to}>
                <Link to={to} className={CONTACT_LINK_CLASS}>
                  {title}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="space-y-3 sm:col-span-2 lg:col-span-1 rounded-md border border-stone-200 p-4 md:p-5">
          <div>
            <h3 className="text-xl text-stone-900">Send feedback</h3>
            <p className="text-sm text-stone-600 mt-0.5">
              Submit your suggestions or reviews directly to the administrators.
            </p>
          </div>

          {!user ? (
            // Feedback is tied to an account, so visitors sign in first.
            !loading && (
              <div className="flex flex-wrap items-center gap-3">
                <p className="text-sm text-stone-600">Sign in to send feedback.</p>
                <GoogleSignIn compact />
              </div>
            )
          ) : isSubmitted ? (
            <div className="flex items-center gap-2 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-sm p-3 text-sm font-semibold">
              <CheckCircle className="w-4 h-4 flex-shrink-0" />
              <span>Feedback submitted successfully. Thank you!</span>
            </div>
          ) : (
            <form onSubmit={handleSubmitFeedback} className="space-y-2">
              <textarea
                aria-label="Your feedback"
                required
                rows={2}
                value={feedbackText}
                maxLength={2000}
                onChange={(e) => setFeedbackText(e.target.value)}
                placeholder="Write your feedback..."
                className="w-full rounded-sm bg-white border border-field p-2.5 text-base sm:text-sm focus:border-laal-500 focus:ring-1 focus:ring-laal-500 focus:outline-hidden text-stone-800"
              />
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full inline-flex items-center justify-center gap-2 bg-laal-600 hover:bg-laal-700 text-white font-semibold min-h-11 py-2.5 px-3 rounded-sm text-sm transition cursor-pointer disabled:bg-laal-300"
              >
                <Send className="w-4 h-4" />
                {isSubmitting ? "Sending..." : "Submit Feedback"}
              </button>
            </form>
          )}
        </div>
      </div>

      <div className="border-t border-stone-200 py-4 px-4 text-center text-sm text-stone-600">
        <BengaliDate />
        <p className="font-display italic text-base text-laal-700">
          Empowering Education, Creativity & Culture since 2019
        </p>
        <p className="mt-1">© {new Date().getFullYear()} Jana Academy. All Rights Reserved.</p>
      </div>

      {/* The sari's end piece closes the page. */}
      <div aria-hidden="true" className="anchal h-14" />
    </footer>
  );
}
