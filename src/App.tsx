import { CrisisHost } from '@/components/safety/CrisisHost';
import { RhythmReminders } from '@/components/rhythm/useRhythmReminders';
import { Component, Suspense, lazy, type ReactNode } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AppShell } from "@/components/layout/AppShell";
import { AuthProvider } from "@/contexts/AuthContext";
import Index from "./pages/Index";
import Dashboard from "./pages/Dashboard";
import Chat from "./pages/Chat";
import Bible from "./pages/Bible";
import RhythmClock, { OldRhythmAddress } from "./pages/RhythmClock";
import ReadingStart from "./pages/ReadingStart";
import FirstConversation from "./pages/FirstConversation";
import StartAnywhere from "./pages/StartAnywhere";
import StudyStart from "./pages/StudyStart";
import DeeperStart from "./pages/DeeperStart";
import Learn from "./pages/Learn";
import Constellation from "./pages/Constellation";
import Search from "./pages/Search";
import Settings from "./pages/Settings";
import Journal from "./pages/Journal";
import Meditate from "./pages/Meditate";
import Practices from "./pages/Practices";
import Journey from "./pages/Journey";
import MemoryVerses from "./pages/MemoryVerses";
import ReadingPlan from "./pages/ReadingPlan";
import TranslationBridge from "./pages/TranslationBridge";
import TimeWalk from "./pages/TimeWalk";
import Patterns from "./pages/Patterns";
import Terms from "./pages/Terms";
import Privacy from "./pages/Privacy";
import About from "./pages/About";
import NotFound from "./pages/NotFound";

// Loaded only in development so the test page is left out of the published build
const OrbTest = import.meta.env.DEV ? lazy(() => import("./pages/OrbTest")) : null;

// Diagnostic error boundary — shows runtime errors on screen
class AppErrorBoundary extends Component<
  { children: ReactNode },
  { error: Error | null }
> {
  constructor(props: { children: ReactNode }) {
    super(props);
    this.state = { error: null };
  }
  static getDerivedStateFromError(error: Error) {
    return { error };
  }
  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('[App Error]', error, info);
  }
  render() {
    if (this.state.error) {
      return (
        <div style={{ padding: 40, fontFamily: 'monospace' }}>
          <h2 style={{ color: '#900' }}>App Error</h2>
          <pre style={{ whiteSpace: 'pre-wrap', color: '#900' }}>
            {this.state.error.message}
          </pre>
          <pre style={{ whiteSpace: 'pre-wrap', fontSize: 12, opacity: 0.7 }}>
            {this.state.error.stack}
          </pre>
        </div>
      );
    }
    return this.props.children;
  }
}

const queryClient = new QueryClient();

function AppContent() {
  return (
    <Routes>
      <Route path="/" element={<Index />} />

      {/* All authenticated pages share AppShell (header + drawer) */}
      <Route element={<AppShell />}>
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/chat" element={<Chat />} />
        <Route path="/bible" element={<Bible />} />
        <Route path="/learn" element={<Learn />} />
        <Route path="/journey" element={<Navigate to="/constellation" replace state={{ tab: 'journey' }} />} />
        {/* The old Horizon page was retired */}
        <Route path="/horizon" element={<Navigate to="/dashboard" replace />} />
        <Route path="/constellation" element={<Constellation />} />
        {/* Saved insights live in the constellation now */}
        <Route path="/insights" element={<Navigate to="/constellation" replace />} />
        <Route path="/journal" element={<Journal />} />
        <Route path="/meditate" element={<Meditate />} />
        <Route path="/practices" element={<Practices />} />
        <Route path="/practices/meditate" element={<Meditate />} />
        <Route path="/practices/journey/:id" element={<Journey />} />
        <Route path="/practices/memory" element={<MemoryVerses />} />
        {/* Guided study lives in the Bible's study pane now */}
        <Route path="/study" element={<Navigate to="/bible" replace state={{ guided: {} }} />} />
        <Route path="/reading" element={<ReadingPlan />} />
        {/* Today now lives on Home */}
        <Route path="/today" element={<Navigate to="/dashboard" replace />} />
        <Route path="/translation" element={<TranslationBridge />} />
        <Route path="/timewalk" element={<TimeWalk />} />
        <Route path="/patterns" element={<Patterns />} />
        <Route path="/search" element={<Search />} />
        <Route path="/settings" element={<Settings />} />
        <Route path="/terms" element={<Terms />} />
        <Route path="/privacy" element={<Privacy />} />
        <Route path="/about" element={<About />} />
        {/* Any address the app doesn't have: a gentle page inside the shell */}
        <Route path="*" element={<NotFound />} />
      </Route>

      {/* Full-screen: "Build a daily rhythm" from the welcome */}
      <Route path="/practices/times" element={<RhythmClock />} />
      {/* Its old address, so old links still work */}
      <Route path="/rhythm" element={<OldRhythmAddress />} />
      {/* Full-screen: "Read through the Bible" from the welcome */}
      <Route path="/story" element={<ReadingStart />} />
      {/* Full-screen: "Talk with Sophia" from the welcome */}
      <Route path="/talk" element={<FirstConversation />} />
      {/* Full-screen: "Start wherever you want" from the welcome */}
      <Route path="/start" element={<StartAnywhere />} />
      {/* Full-screen: "Follow a guided study" from the welcome */}
      <Route path="/study-start" element={<StudyStart />} />
      {/* Full-screen: "Go deeper in a familiar passage" from the welcome */}
      <Route path="/deeper" element={<DeeperStart />} />
      {/* Developer-only orb test page; never part of the published app */}
      {import.meta.env.DEV && OrbTest && (
        <Route
          path="/orb-test"
          element={
            <Suspense fallback={null}>
              <OrbTest />
            </Suspense>
          }
        />
      )}
    </Routes>
  );
}

const App = () => (
  <AppErrorBoundary>
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <AuthProvider>
            <AppContent />
            {/* Reminders at their practices' times, on every page (src/components/rhythm/useRhythmReminders.ts) */}
            <RhythmReminders />
            {/* Crisis help for every conversation with Sophia, on every page */}
            <CrisisHost />
          </AuthProvider>
        </BrowserRouter>
      </TooltipProvider>
    </QueryClientProvider>
  </AppErrorBoundary>
);

export default App;
