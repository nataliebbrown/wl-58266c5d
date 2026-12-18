import { useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

// A plain account of what the app keeps and where it goes, matching how it works today.
// Review before launch (and whenever Sophia's model or storage changes).

export default function Privacy() {
  const navigate = useNavigate();

  return (
    <div className="h-full flex flex-col">
      <div className="flex-1 overflow-auto">
        <div className="max-w-xl mx-auto px-6 py-10">
          <button
            onClick={() => navigate(-1)}
            className="flex items-center gap-2 text-sm text-foreground/50 hover:text-foreground/80 transition-colors mb-6"
          >
            <ArrowLeft className="w-4 h-4" />
            Back
          </button>

          <h2 className="text-2xl font-semibold text-foreground mb-2" style={{ fontFamily: '"Playfair Display", Georgia, serif' }}>
            Privacy Policy
          </h2>
          <p className="text-xs text-foreground/40 mb-8">Last updated: December 18, 2026</p>

          <div className="space-y-6 text-sm text-foreground/70 leading-relaxed">
            <section>
              <h3 className="text-base font-medium text-foreground/90 mb-2">1. What stays on your device</h3>
              <p>
                Your highlights, journal entries, studies, reading history and settings are saved in your browser on this
                device. Clearing your browser data, or using Reset All Data in Settings, removes them.
              </p>
            </section>

            <section>
              <h3 className="text-base font-medium text-foreground/90 mb-2">2. Your account</h3>
              <p>
                If you create an account, we keep your email address and your conversations with Sophia in our database so
                they're there when you sign in. We don't sell your information or share it with anyone for marketing.
              </p>
            </section>

            <section>
              <h3 className="text-base font-medium text-foreground/90 mb-2">3. Sophia</h3>
              <p>
                When you talk with Sophia, your messages and the passage you're reading are sent to an AI service to write her
                replies: Anthropic's Claude, with Google's Gemini as a backup when Claude is unavailable. On the paid plans we use,
                neither uses what you send to train its models; each keeps requests only briefly for safety and abuse monitoring
                under its own terms. Unless you turn off “Let Sophia see what you're doing” in Settings, each message also carries a
                short summary of where you are in the app (today's reading, chapters you've read, your lesson and studies, your
                intention and your daily rhythm) so she can help without asking. Please don't share anything with Sophia you
                wouldn't want stored.
              </p>
            </section>

            <section>
              <h3 className="text-base font-medium text-foreground/90 mb-2">4. Your constellation</h3>
              <p>
                Your constellation is built on this device from what you read, study and save. If you turn on “Let Sophia notice
                what you write”, your journal entries, reflections and chats are also sent to the same AI services to find the ways of
                God they reach toward. Only that result is kept, not what you wrote. You can turn it off any time in Settings. If
                you're signed in, your constellation (which stars lit up, when, and from where) is also saved to your account so it
                follows you to other devices. Only you can see it.
              </p>
            </section>

            <section>
              <h3 className="text-base font-medium text-foreground/90 mb-2">5. Discoveries</h3>
              <p>
                Discoveries Sophia writes about a passage are saved and shared with everyone who opens that passage. They
                contain the passage notes only, never anything about you.
              </p>
            </section>

            <section>
              <h3 className="text-base font-medium text-foreground/90 mb-2">6. Changes and questions</h3>
              <p>
                We'll update this page when how we handle your information changes. If you have questions, reach out to us
                through the app.
              </p>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
