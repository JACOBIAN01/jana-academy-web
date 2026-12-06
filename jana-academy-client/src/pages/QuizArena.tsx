import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { BellRing, Gauge, Layers, ListChecks, PartyPopper, Radio, Trophy } from "lucide-react";

import Navbar from "../components/Navbar/Navbar";
import AskSignIn from "../components/Auth/AskSignIn";
import ProfileLoader from "../components/Profile/ProfileLoader";
import { useAuth } from "../Auth/AuthProvider";
import { useUI } from "../context/UIContext";
import { useQuizArena } from "../components/QuizArena/useQuizArena";
import PlayerLive from "../components/QuizArena/PlayerLive";
import MyAnswers from "../components/QuizArena/MyAnswers";
import Leaderboard from "../components/QuizArena/Leaderboard";
import FinalResults from "../components/QuizArena/FinalResults";
import SessionPicker from "../components/QuizArena/SessionPicker";
import ControlRoom from "../components/QuizArena/ControlRoom";
import QuizArenaSidebar from "../components/QuizArena/QuizArenaSidebar";
import SessionCreator from "../components/QuizArena/SessionCreator";
import SessionPrintReport from "../components/QuizArena/SessionPrintReport";
import type { QuizEvent, SessionItem } from "../components/QuizArena/types";

type ArenaTab = "live" | "answers" | "quizzes" | "control" | "leaderboard";

type TabDef = { id: ArenaTab; label: string; short: string; icon: React.ReactNode };

const PLAYER_TABS: TabDef[] = [
  { id: "live", label: "Live quiz", short: "Live", icon: <Radio aria-hidden="true" className="h-4 w-4" /> },
  { id: "answers", label: "My answers", short: "Answers", icon: <ListChecks aria-hidden="true" className="h-4 w-4" /> },
  { id: "leaderboard", label: "Leaderboard", short: "Leaderboard", icon: <Trophy aria-hidden="true" className="h-4 w-4" /> },
];

const STAFF_TABS: TabDef[] = [
  { id: "quizzes", label: "Quizzes", short: "Quizzes", icon: <Layers aria-hidden="true" className="h-4 w-4" /> },
  { id: "control", label: "Control room", short: "Control", icon: <Gauge aria-hidden="true" className="h-4 w-4" /> },
  { id: "leaderboard", label: "Leaderboard", short: "Leaderboard", icon: <Trophy aria-hidden="true" className="h-4 w-4" /> },
];

function Skeleton() {
  return (
    <div aria-hidden="true" className="animate-pulse space-y-4 rounded-md border border-stone-200 bg-white p-6">
      <div className="h-5 w-1/3 rounded-sm bg-laal-50" />
      <div className="h-40 rounded-sm bg-laal-50" />
    </div>
  );
}

function LoadError({ what, onRetry }: { what: string; onRetry: () => void }) {
  return (
    <div className="rounded-md border border-stone-200 bg-white p-8 text-center">
      <h3 className="text-lg font-bold text-stone-900">Couldn't load {what}</h3>
      <p className="mx-auto mt-2 max-w-sm text-sm text-stone-600">Check your connection and try again.</p>
      <button
        type="button"
        onClick={onRetry}
        className="mt-4 min-h-11 rounded-sm bg-laal-600 px-5 font-bold text-white transition hover:bg-laal-700 cursor-pointer"
      >
        Try again
      </button>
    </div>
  );
}

export default function QuizArena() {
  const { user, appUser, role, loading: authLoading, setPoints } = useAuth();
  const { addToast, confirm } = useUI();
  const isStaff = role === "Admin" || role === "Super_Admin" || role === "Quiz_Master";
  // Only admins can change Home's results, so only they can publish winners there.
  const canPublish = role === "Admin" || role === "Super_Admin";
  // Requests made before the user is synced with the server would fail.
  const ready = !!user && !authLoading;

  // The tab picked by hand; until then, see activeTab below.
  const [pickedTab, setPickedTab] = useState<ArenaTab | null>(null);
  const tabRef = useRef<ArenaTab>("live");
  // Switching tabs from inside a panel removes the button just pressed, so
  // focus moves to the new panel's heading.
  const panelHeadingRef = useRef<HTMLHeadingElement>(null);
  const focusPanelRef = useRef(false);
  // The quiz whose PDF report should print once its details have loaded.
  const pendingExportRef = useRef<string | null>(null);

  const handleEvent = (event: QuizEvent) => {
    if (isStaff) return;
    const onLive = tabRef.current === "live";
    if (event.type === "question-updated" && event.question.status === "open" && !onLive) {
      addToast("A new question is open on the Live quiz tab.", "info", BellRing);
    }
    // On the Live quiz tab the reveal itself shows the result.
    if (event.type === "my-answer-graded" && !onLive) {
      if (event.isCorrect) {
        addToast(`Your answer was correct! +${event.pointsAwarded} points`, "success", PartyPopper);
      } else {
        addToast("Your answer was marked wrong.", "info");
      }
    }
  };

  const arena = useQuizArena({ user, ready, onPointsChange: setPoints, onEvent: handleEvent });
  const { sessions, details } = arena;
  const liveSession = sessions.find((s) => s.isActive) ?? null;

  const tabs = isStaff ? STAFF_TABS : PLAYER_TABS;
  const defaultTab: ArenaTab = isStaff
    ? liveSession && liveSession.status !== "Ended"
      ? "control"
      : "quizzes"
    : "live";
  // Settle on the default once the quizzes load, so ending the quiz doesn't
  // move the quiz master off the control room while they still need it.
  if (pickedTab === null && arena.sessionsLoaded) setPickedTab(defaultTab);
  const activeTab: ArenaTab = pickedTab && tabs.some((t) => t.id === pickedTab) ? pickedTab : defaultTab;

  useEffect(() => {
    tabRef.current = activeTab;
    if (!focusPanelRef.current) return;
    focusPanelRef.current = false;
    panelHeadingRef.current?.focus();
  }, [activeTab]);

  // Print once the exported quiz's details are on screen.
  useEffect(() => {
    const target = pendingExportRef.current;
    if (!target || details?.session._id !== target) return;
    pendingExportRef.current = null;
    window.print();
  }, [details]);

  const pickTab = (tab: ArenaTab) => {
    // The live tab always shows the current quiz.
    if (tab === "live") arena.followLive();
    setPickedTab(tab);
  };

  const goToTab = (tab: ArenaTab) => {
    focusPanelRef.current = true;
    pickTab(tab);
  };

  const openQuiz = (id: string) => {
    arena.pickSession(id);
    goToTab("control");
  };

  const handleCreate = async (name: string) => {
    const created = await arena.createSession(name);
    if (created) goToTab("control");
    return created;
  };

  const handleDelete = async (id: string) => {
    const session = sessions.find((s) => s._id === id);
    const ok = await confirm({
      title: `Delete ${session?.name ?? "this quiz"}?`,
      message:
        "This permanently deletes the quiz with all its questions and answers, and takes the points players earned in it off their totals. This can't be undone.",
      variant: "danger",
      confirmLabel: "Delete quiz",
    });
    if (ok && (await arena.deleteSession(id))) addToast("Quiz deleted.", "success");
  };

  const handleExport = (session: SessionItem) => {
    if (details?.session._id === session._id) {
      window.print();
      return;
    }
    pendingExportRef.current = session._id;
    arena.pickSession(session._id);
  };

  if (authLoading) return <ProfileLoader />;
  if (!user) return <AskSignIn />;

  const selectedDetails = details && details.session._id === arena.selectedSessionId ? details : null;
  const detailsView = (render: (d: NonNullable<typeof details>) => React.ReactNode) =>
    selectedDetails ? (
      render(selectedDetails)
    ) : arena.detailsError ? (
      <LoadError what="this quiz" onRetry={arena.retryDetails} />
    ) : (
      <Skeleton />
    );

  const picker = !isStaff && (
    <SessionPicker
      sessions={sessions}
      selectedSessionId={arena.selectedSessionId}
      onPick={arena.pickSession}
    />
  );

  let panel: React.ReactNode;
  if (arena.sessionsError && sessions.length === 0) {
    panel = <LoadError what="quizzes" onRetry={arena.retrySessions} />;
  } else if (!arena.sessionsLoaded) {
    panel = <Skeleton />;
  } else if (activeTab === "live") {
    panel =
      !liveSession ? (
        <PlayerLive
          session={null}
          questions={[]}
          myAnswers={[]}
          leaderboardVersion={arena.leaderboardVersion}
          onSubmitAnswer={arena.submitAnswer}
          onShowMyAnswers={() => goToTab("answers")}
        />
      ) : selectedDetails && selectedDetails.session._id === liveSession._id ? (
        <PlayerLive
          session={selectedDetails.session}
          questions={selectedDetails.questions}
          myAnswers={selectedDetails.myAnswers}
          leaderboardVersion={arena.leaderboardVersion}
          currentUserId={appUser?._id}
          onSubmitAnswer={arena.submitAnswer}
          onShowMyAnswers={() => goToTab("answers")}
        />
      ) : arena.detailsError ? (
        <LoadError what="the quiz" onRetry={arena.retryDetails} />
      ) : (
        <Skeleton />
      );
  } else if (activeTab === "answers") {
    panel =
      sessions.length === 0 ? (
        <p className="rounded-md border border-stone-200 bg-white px-6 py-10 text-center text-sm text-stone-600">
          No quizzes yet. Your answers will appear here after you play one.
        </p>
      ) : (
        <div className="space-y-4">
          {picker}
          {detailsView((d) => (
            <MyAnswers session={d.session} questions={d.questions} myAnswers={d.myAnswers} />
          ))}
        </div>
      );
  } else if (activeTab === "leaderboard") {
    const selected = sessions.find((s) => s._id === arena.selectedSessionId);
    panel = selected ? (
      <div className="space-y-4">
        {isStaff ? (
          <p className="text-sm text-stone-600">
            Showing {selected.name}. Choose another quiz on the Quizzes tab.
          </p>
        ) : (
          picker
        )}
        {selected.status === "Ended" ? (
          <FinalResults
            key={selected._id}
            session={selected}
            version={arena.leaderboardVersion}
            currentUserId={appUser?._id}
            canPublish={canPublish}
            title={`Final standings: ${selected.name}`}
          />
        ) : (
          <Leaderboard
            sessionId={selected._id}
            version={arena.leaderboardVersion}
            currentUserId={appUser?._id}
            title={`Standings: ${selected.name}`}
          />
        )}
      </div>
    ) : (
      <p className="rounded-md border border-stone-200 bg-white px-6 py-10 text-center text-sm text-stone-600">
        No quizzes yet.
      </p>
    );
  } else if (activeTab === "quizzes") {
    panel = (
      <div className="mx-auto grid max-w-4xl grid-cols-1 gap-6 md:grid-cols-2">
        <QuizArenaSidebar
          sessions={sessions}
          selectedSessionId={arena.selectedSessionId}
          onSelectSession={openQuiz}
          onDeleteSession={handleDelete}
          onExportSession={handleExport}
          role={role}
        />
        <SessionCreator liveSession={liveSession} onCreateSession={handleCreate} />
      </div>
    );
  } else {
    panel =
      sessions.length === 0 ? (
        <div className="rounded-md border border-stone-200 bg-white px-6 py-10 text-center">
          <p className="text-stone-700">No quizzes yet. Create one to start adding questions.</p>
          <button
            type="button"
            onClick={() => goToTab("quizzes")}
            className="mt-4 min-h-11 rounded-sm bg-laal-600 px-5 font-bold text-white transition hover:bg-laal-700 cursor-pointer"
          >
            Create a quiz
          </button>
        </div>
      ) : (
        detailsView((d) => (
          <ControlRoom
            details={d}
            arena={arena}
            leaderboardVersion={arena.leaderboardVersion}
            canPublish={canPublish}
          />
        ))
      );
  }

  const activeLabel = tabs.find((t) => t.id === activeTab)?.label ?? "";

  return (
    <div className="min-h-screen flex flex-col bg-white">
      {/* Hidden when printing the PDF report. The wrapper is what sticks:
          the bar inside can only stick within its parent. */}
      <div className="print:hidden sticky top-0 z-50">
        <Navbar user={user} />
      </div>

      <main id="main" className="flex-1 max-w-7xl w-full mx-auto px-4 py-8 flex flex-col gap-6 print:py-0 print:px-0">
        <h1 className="sr-only">Quiz Arena</h1>

        <div className="border-b border-stone-200 print:hidden">
          <div className="flex items-stretch">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => pickTab(tab.id)}
                aria-current={activeTab === tab.id ? "true" : undefined}
                // Icon above the label on phones, so all three fit at 320px.
                className={`relative flex-1 sm:flex-none flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-2 min-h-12 -mb-px border-b-[3px] border-transparent py-2 px-2 sm:px-5 text-sm font-semibold transition cursor-pointer focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-laal-500 ${
                  activeTab === tab.id ? "text-laal-700" : "text-stone-600 hover:text-laal-700"
                }`}
              >
                {tab.icon}
                <span className="hidden sm:inline">{tab.label}</span>
                <span className="sm:hidden">{tab.short}</span>
                {/* The red underline slides over to the tab that was picked. */}
                {activeTab === tab.id && (
                  <motion.span
                    layoutId="arena-tab-underline"
                    transition={{ duration: 0.28, ease: [0.2, 0.8, 0.2, 1] }}
                    className="absolute inset-x-0 -bottom-[3px] h-[3px] bg-laal-600"
                  />
                )}
              </button>
            ))}
          </div>
        </div>

        <div className={`print:hidden ${activeTab === "control" || activeTab === "quizzes" ? "" : "mx-auto w-full max-w-3xl"}`}>
          <h2 ref={panelHeadingRef} tabIndex={-1} className="sr-only">
            {activeLabel}
          </h2>
          {panel}
        </div>

        {/* The quiz report, only visible when printing ("Export PDF report"). */}
        {isStaff && selectedDetails && (
          <div className="hidden print:block">
            <SessionPrintReport
              session={selectedDetails.session}
              questions={selectedDetails.questions}
              answers={selectedDetails.answers}
            />
          </div>
        )}
      </main>
    </div>
  );
}
