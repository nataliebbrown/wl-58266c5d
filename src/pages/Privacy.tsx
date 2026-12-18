import type { ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

// A plain account of what the app keeps and where it goes, matching how it works today.
// Keep it in step with the code whenever Sophia's model, voice, storage or the services the app
// uses change (supabase/functions/_shared/sophiaModel.ts, voice.ts, src/lib/sophia/appContext.ts).

function Section({ n, title, children }: { n: number; title: string; children: ReactNode }) {
  return (
    <section>
      <h3 className="text-base font-medium text-foreground/90 mb-2">
        {n}. {title}
      </h3>
      <div className="space-y-2">{children}</div>
    </section>
  );
}

function List({ children }: { children: ReactNode }) {
  return <ul className="list-disc pl-5 space-y-1 text-foreground/65">{children}</ul>;
}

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
            <Section n={1} title="Everything is kept on this device">
              <p>
                There are no accounts in wholelicity yet, so there's nothing to sign in to and we don't ask for your name, email or
                password. Everything you do here is saved in your browser on this device: your journal, check-ins, highlights,
                notes, studies, reading history, practices, your conversations with Sophia, your constellation and your settings.
                We don't have a copy of it.
              </p>
              <p>
                “Erase everything on this device” in Settings clears all of it, and so does clearing your browser's data for this
                site. If we add accounts later, we'll update this page first and explain what would be kept and where.
              </p>
            </Section>

            <Section n={2} title="Talking with Sophia">
              <p>
                Sophia's words are written by Claude, an AI model made by Anthropic. When you send her a message, our server
                passes it to Anthropic to write her reply. It's the only AI service that writes for Sophia. Anthropic doesn't use
                what we send to train its models, and keeps requests only for a limited time for safety and abuse monitoring, under
                its own terms. Each message carries:
              </p>
              <List>
                <li>your message and the conversation so far</li>
                <li>
                  the answers you gave when you started (your faith background, how you like to learn, community and season), and
                  short notes on how to speak with you that come from those answers
                </li>
                <li>the passage, lesson or page you have open, when you ask from there</li>
              </List>
              <p>
                The first time you talk with her, Sophia asks: “Let Sophia see what you're doing?” Until you say yes, nothing else
                from the app is sent. If you say yes, each message also carries short notes about:
              </p>
              <List>
                <li>today's reading, the chapters you've read or opened lately, and whether you've read today</li>
                <li>the lesson you're on, a study in progress, and the verses you're memorizing</li>
                <li>your intention for this season, your practices and journeys, and this week's focus</li>
                <li>today's check-in (your heart and God words, and the note you add), and your weekly check-in</li>
                <li>the names of your church and small group</li>
                <li>
                  how many people are on your prayer list (never their names), and what your constellation suggests about the ways
                  God has been meeting you
                </li>
                <li>
                  if you've also turned on “Let Sophia notice patterns” for check-ins, a short pattern from your recent check-ins
                </li>
                <li>
                  if you've also turned on “Let Sophia notice what you write”, the first 300 characters or so of today's journal page
                </li>
              </List>
              <p>
                You can change this any time in Settings. Your conversations themselves are saved only on this device. Please don't
                share anything with Sophia you wouldn't want sent to an AI service.
              </p>
            </Section>

            <Section n={3} title="Other things Sophia writes">
              <p>
                Sophia also writes teachings, discoveries, scholar notes, scenes, outlines and threads about Bible passages, and
                responds to the lesson exercises you work through. These requests go to Anthropic too. When you answer an exercise
                step or ask her to trace a theme, what you wrote is sent to get her response and isn't kept by us.
              </p>
              <p>
                What she writes about a passage or a lesson is saved on our server and shared with everyone who opens it. It's written
                from the passage alone and never contains anything about you.
              </p>
            </Section>

            <Section n={4} title="Your constellation">
              <p>
                Your constellation is built on this device from what you read, study and save. If you turn on “Let Sophia notice
                what you write”, your journal entries, reflections, study write-ups and chats are sent to Anthropic to find the ways
                of God they reach toward. Only that result is kept, on this device, not what you wrote. You can turn it off any time
                in Settings.
              </p>
            </Section>

            <Section n={5} title="Sophia's voice">
              <p>
                Sophia's spoken voice is made with OpenAI's voice service. When she reads something aloud (a teaching, a lesson
                podcast, a TimeWalk scene, her opening words, or one of her replies on “Talk with Sophia”), the words she says are
                sent to OpenAI to be spoken. Only her own words are ever sent, never yours. OpenAI doesn't use what we send to train
                its models, and keeps requests only for a limited time for safety and abuse monitoring, under its own terms.
              </p>
              <p>
                Recordings of teachings, lessons, scenes and her fixed lines are saved and shared with everyone. A recording of one
                of her replies to you is saved privately on our server, named by a scramble of the words rather than anything about
                you, and the app plays it through a private link that stops working after an hour.
              </p>
            </Section>

            <Section n={6} title="Speaking instead of typing">
              <p>
                When you tap the microphone to speak a message, your browser's own speech recognition turns your voice into text.
                In Chrome and some other browsers, your voice is sent to Google to do this; in Safari, Apple handles it. This is
                covered by your browser maker's privacy terms. We never receive the recording, only the words that appear in the
                box.
              </p>
              <p>
                Meditations and study readings are read aloud by your device's built-in voice. Some browsers use an online voice
                for this, which sends the words being read to the browser maker.
              </p>
            </Section>

            <Section n={7} title="Reading the Bible">
              <p>
                The Berean Standard Bible is loaded from bible.helloao.org, which sees which chapters are requested. When you read
                or search the English Standard Version, the passage or search words go through our server to Crossway, the ESV's
                publisher (api.esv.org). Nothing else about you is sent with them.
              </p>
            </Section>

            <Section n={8} title="Keeping the app safe">
              <p>
                Our server runs on Supabase. To keep anyone from misusing Sophia, each request is counted against a one-way scramble
                of your internet address (never the address itself), and those counts are cleared out after about two days.
              </p>
            </Section>

            <Section n={9} title="Other services the app loads">
              <p>
                Like most websites, the app loads a few things from other services, which see your internet address when they're
                loaded: fonts from Google Fonts, map terrain for TimeWalk from Amazon Web Services, and 3D models of ancient objects
                from Sketchfab when you open one.
              </p>
            </Section>

            <Section n={10} title="What we never do">
              <p>
                We don't sell your information, show ads, or share anything with anyone for marketing. Nothing you send is used to
                train AI models, and it isn't used for anything beyond answering you.
              </p>
            </Section>

            <Section n={11} title="Changes and questions">
              <p>
                We'll update this page before how we handle your information changes. If you have questions, reach out to us through
                the app.
              </p>
            </Section>
          </div>
        </div>
      </div>
    </div>
  );
}
