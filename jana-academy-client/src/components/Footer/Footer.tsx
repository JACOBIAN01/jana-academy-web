import { useState } from "react";
import {
  Phone,
  MapPin,
  Send,
  CheckCircle,
  Home,
  Info,
  Image,
  User,
  Mail
} from "lucide-react";
import { Link } from "react-router-dom";
import { useUI } from "../../context/UIContext";
import { useAuth } from "../../Auth/AuthProvider";
import GoogleSignIn from "../Auth/GoogleSignIn";
import { api, errorMessage } from "../../utils/api";

const QUICK_LINKS = [
  { to: "/", title: "Home", Icon: Home },
  { to: "/about", title: "About Academy", Icon: Info },
  { to: "/gallery", title: "Event Gallery", Icon: Image },
  { to: "/profile", title: "My Profile", Icon: User },
];

const CONTACT_LINK_CLASS =
  "flex w-fit min-h-10 items-center gap-2 rounded-md hover:text-rose-700 transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-500";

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
    <footer className="bg-white text-gray-600 border-t border-rose-100 mt-auto">
      <div className="max-w-7xl mx-auto px-4 py-8 md:py-10 grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Column 1: Contact & Address */}
        <div className="space-y-3">
          <h3 className="text-lg font-bold text-gray-900">Jana Academy</h3>
          <p className="text-xs text-gray-500 leading-relaxed max-w-sm">
            Founded in 2019 in Purba Medinipur, Jana Academy is a non-governmental 
            academic and cultural organization dedicated to empowering creativity, 
            education, and culture.
          </p>

          {/* The phone number and email start a call or an email when tapped. */}
          <address className="not-italic text-xs font-semibold text-gray-500 pt-1">
            <div className="flex min-h-10 items-center gap-2">
              <MapPin className="w-3.5 h-3.5 text-rose-600 flex-shrink-0" />
              <span>Bhagwanpur, Purba Medinipur, West Bengal</span>
            </div>
            <a href="tel:+917001997741" className={CONTACT_LINK_CLASS}>
              <Phone className="w-3.5 h-3.5 text-rose-600 flex-shrink-0" />
              <span>+91 7001997741</span>
            </a>
            <a href="mailto:janaacademy2019@gmail.com" className={CONTACT_LINK_CLASS}>
              <Mail className="w-3.5 h-3.5 text-rose-600 flex-shrink-0" />
              <span>janaacademy2019@gmail.com</span>
            </a>
          </address>
        </div>

        {/* Column 2: Quick Links */}
        <div className="space-y-3 lg:pl-12">
          <h3 className="text-base font-bold text-gray-900">Quick Links</h3>
          <div className="flex items-center gap-2.5">
            {QUICK_LINKS.map(({ to, title, Icon }) => (
              <Link
                key={to}
                to={to}
                title={title}
                aria-label={title}
                className="grid h-11 w-11 place-items-center rounded-xl bg-rose-50/50 hover:bg-rose-600 text-rose-600 hover:text-white border border-rose-100/50 hover:border-rose-600 transition shadow-xs cursor-pointer"
              >
                <Icon className="w-5 h-5" />
              </Link>
            ))}
          </div>
        </div>

        {/* Column 3: Live Feedback Box */}
        <div className="space-y-3 bg-rose-50/20 p-4 rounded-2xl border border-rose-100/50">
          <div>
            <h3 className="text-base font-bold text-gray-900">Send Feedback</h3>
            <p className="text-xs text-gray-500 mt-0.5">
              Submit your suggestions or reviews directly to the administrators.
            </p>
          </div>

          {!user ? (
            // Feedback is tied to an account, so visitors sign in first.
            !loading && (
              <div className="flex flex-wrap items-center gap-3">
                <p className="text-sm text-gray-600">Sign in to send feedback.</p>
                <GoogleSignIn compact />
              </div>
            )
          ) : isSubmitted ? (
            <div className="flex items-center gap-2 bg-emerald-50 border border-emerald-100 text-emerald-800 rounded-xl p-3 text-xs font-semibold animate-fade-in">
              <CheckCircle className="w-3.5 h-3.5 flex-shrink-0" />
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
                className="w-full rounded-xl bg-white border border-field p-2.5 text-base sm:text-sm focus:border-rose-500 focus:ring-1 focus:ring-rose-500 focus:outline-hidden text-gray-800"
              />
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full inline-flex items-center justify-center gap-2 bg-rose-600 hover:bg-rose-700 text-white font-semibold min-h-11 py-2.5 px-3 rounded-xl text-sm transition shadow-xs cursor-pointer disabled:bg-rose-300"
              >
                <Send className="w-4 h-4" />
                {isSubmitting ? "Sending..." : "Submit Feedback"}
              </button>
            </form>
          )}
        </div>
      </div>

      {/* Copyright Bar */}
      <div className="border-t border-rose-100/50 bg-rose-50/10 py-4 text-center text-xs font-semibold text-gray-500">
        <p>© {new Date().getFullYear()} Jana Academy. All Rights Reserved.</p>
        <p className="mt-0.5 text-xs text-gray-500 uppercase tracking-wider">
          Empowering Education, Creativity & Culture since 2019
        </p>
      </div>
    </footer>
  );
}
