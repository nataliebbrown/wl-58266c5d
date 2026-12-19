import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

// What Wholelicity is, at its core: know God, know yourself, live whole.
// Keep it true to what the app does today; update it as the six areas of wholeness arrive.

const serif = { fontFamily: '"Playfair Display", Georgia, serif' };

function Part({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h3 className="text-lg text-foreground/90 mb-2" style={serif}>
        {title}
      </h3>
      <div className="space-y-3">{children}</div>
    </section>
  );
}

export default function About() {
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

          <p className="text-[11px] uppercase tracking-[0.3em] text-foreground/45 mb-3">About wholelicity</p>
          <h2 className="text-3xl leading-tight text-foreground mb-4" style={serif}>
            Know God. Know yourself. Live whole.
          </h2>
          <p className="text-[15px] text-foreground/70 leading-relaxed mb-10">
            Wholelicity is a spiritual formation platform that helps you grow in the knowledge of God, so you can know Him more and love Him
            well. Knowing God also means knowing yourself: how He made you and who He made you to be. Wholelicity starts with your relationship
            with Him and lets that shape every part of your life: your body, your finances, your emotions, your mind and your relationships.
            It’s a simple, daily way to live the whole Christian life, not one more set of tasks to manage.
          </p>

          <div className="space-y-9 text-sm text-foreground/70 leading-relaxed">
            <Part title="Know God">
              <p>
                Everything begins here. Your relationship with God is the root, and everything else grows from it. Wholelicity helps you meet
                Him in His word, every day:
              </p>
              <ul className="list-disc pl-5 space-y-1.5">
                <li>
                  <span className="text-foreground/85">The Bible</span>, with a daily reading plan, ways to study a passage, cross-references,
                  the original Hebrew and Greek, and the setting it was written in.
                </li>
                <li>
                  <span className="text-foreground/85">Sophia</span>, a guide who helps you understand what you read and always asks what it
                  shows about God.
                </li>
                <li>
                  <span className="text-foreground/85">Learn</span>, learning paths written like a lecture or a good textbook, carefully cited,
                  with a podcast of each lesson.
                </li>
                <li>
                  <span className="text-foreground/85">Prayer and meditation</span>, with guided prayer and Scripture meditations to slow down
                  and dwell on a verse.
                </li>
                <li>
                  <span className="text-foreground/85">Your constellation</span>, where what you learn of God’s character gathers, light by
                  light.
                </li>
              </ul>
            </Part>

            <Part title="Know yourself">
              <p>
                “Search me, O God, and know my heart” (Psalm 139:23). Knowing yourself isn’t looking inward on your own. It’s letting God show
                you who you are and how He made you. A short daily check-in brings your heart to Him, your month shows how you’ve been, and
                your journal keeps what He’s teaching you.
              </p>
            </Part>

            <Part title="Live whole">
              <p>
                Jesus said the greatest commandment is to love God with all your heart, soul, mind and strength, and your neighbor as yourself
                (Mark 12:30–31). Knowing God reaches into every part of life: your mind, your heart, your body, your money and your
                relationships. Your practices can reach each of them too, from prayer and memory verses to rest, a money moment with God and
                loving your neighbor. Each one starts with a truth about God and leads back to Him.
              </p>
            </Part>

            <Part title="An old idea">
              <p>
                This isn’t new. In 1536 John Calvin opened his <i>Institutes</i> by saying that nearly all true wisdom has two parts: the
                knowledge of God and the knowledge of ourselves. Centuries earlier, Augustine prayed, “Let me know myself, let me know Thee.”
                Wholelicity is a simple, daily way to keep that old prayer.
              </p>
            </Part>

            <Part title="Why Sophia?">
              <p>
                <i>Sophia</i> is the Greek word for wisdom. It’s the word Paul uses when he calls Christ “the power of God and the wisdom of
                God” (1 Corinthians 1:24), and the word James uses when he writes, “Now if any of you lacks wisdom, he should ask God, who
                gives generously to all without finding fault, and it will be given to him” (James 1:5). In Proverbs, wisdom is pictured
                calling out in the streets: “Does not wisdom call out, and understanding raise her voice?” (Proverbs 8:1).
              </p>
              <p>
                So the name isn’t a claim to be wise. It’s a pointer. “The fear of the LORD is the beginning of wisdom” (Proverbs 9:10), and
                in Christ “are hidden all the treasures of wisdom and knowledge” (Colossians 2:3). Sophia is an AI guide, not a person, and
                it has no wisdom of its own to give. Its work is to point you to the One who does: to open the Scriptures with you, ask what
                they show about God, and send you back to Him in prayer.
              </p>
            </Part>

            <Part title="What we believe about the way we grow">
              <ul className="list-disc pl-5 space-y-1.5">
                <li>
                  <span className="text-foreground/85">Grace, not performance.</span> There are no streaks or scores. Growth is God’s work in
                  you, and every day is a fresh start with Him.
                </li>
                <li>
                  <span className="text-foreground/85">Scripture at the center.</span> Every practice grows out of the Bible, not out of
                  self-help with a verse attached.
                </li>
                <li>
                  <span className="text-foreground/85">Your life is private.</span> What you write stays on your device, and you choose what
                  Sophia can see in Settings.
                </li>
                <li>
                  <span className="text-foreground/85">Sophia is a guide, not an authority.</span> It can make mistakes. Test what it says
                  against Scripture, and stay rooted in a local church.
                </li>
              </ul>
            </Part>
          </div>

          <div className="mt-12 flex gap-5 border-t border-foreground/10 pt-5 text-xs text-foreground/45">
            <Link to="/terms" className="hover:text-foreground/80 transition-colors">
              Terms of Service
            </Link>
            <Link to="/privacy" className="hover:text-foreground/80 transition-colors">
              Privacy Policy
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
