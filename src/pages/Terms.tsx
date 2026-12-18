import { useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

export default function Terms() {
  const navigate = useNavigate();

  return (
    <div className="h-full flex flex-col">
      <div className="flex-1 overflow-auto">
        <div className="max-w-xl mx-auto px-6 py-10">
          {/* Back button */}
          <button
            onClick={() => navigate(-1)}
            className="flex items-center gap-2 text-sm text-foreground/50 hover:text-foreground/80 transition-colors mb-6"
          >
            <ArrowLeft className="w-4 h-4" />
            Back
          </button>

          <h2
            className="text-2xl font-semibold text-foreground mb-2"
            style={{ fontFamily: '"Playfair Display", Georgia, serif' }}
          >
            Terms of Service
          </h2>
          <p className="text-xs text-foreground/40 mb-8">Last updated: December 18, 2026</p>

          <div className="space-y-6 text-sm text-foreground/70 leading-relaxed">
            <section>
              <h3 className="text-base font-medium text-foreground/90 mb-2">1. Acceptance of Terms</h3>
              <p>
                By accessing or using wholelicity ("the Service"), you agree to be bound by these Terms
                of Service. If you do not agree to these terms, please do not use the Service.
              </p>
            </section>

            <section>
              <h3 className="text-base font-medium text-foreground/90 mb-2">2. Description of Service</h3>
              <p>
                wholelicity is a Christian app for spiritual formation: to know God, know yourself,
                and live whole. It includes Bible reading and reading plans, guided study and lessons,
                a journal, daily and weekly check-ins, prayer and practices for each area of life, your
                constellation, and conversations with Sophia, an AI guide who helps you understand
                Scripture and grow in your walk with God.
              </p>
            </section>

            <section>
              <h3 className="text-base font-medium text-foreground/90 mb-2">3. No Accounts Yet</h3>
              <p>
                There are no accounts in wholelicity yet. Everything you do is kept in your browser on
                this device, and you can clear it at any time with “Erase everything on this device” in
                Settings. Because it lives only on this device, we can't restore it if it's erased or
                your browser's data is cleared. If accounts are added later, we'll update these Terms
                and our Privacy Policy first.
              </p>
            </section>

            <section>
              <h3 className="text-base font-medium text-foreground/90 mb-2">4. Acceptable Use</h3>
              <p className="mb-2">You agree not to:</p>
              <ul className="list-disc list-inside space-y-1 text-foreground/60">
                <li>Use the Service for any unlawful purpose</li>
                <li>Attempt to gain unauthorized access to any part of the Service</li>
                <li>Interfere with or disrupt the Service or its infrastructure</li>
                <li>Reproduce, duplicate, or resell any part of the Service without permission</li>
                <li>Use automated systems to access the Service in a manner that exceeds reasonable use</li>
              </ul>
            </section>

            <section>
              <h3 className="text-base font-medium text-foreground/90 mb-2">5. AI-Generated Content</h3>
              <p>
                Sophia and other AI features provide guidance and commentary intended to support
                your study of Scripture. AI-generated responses are not a substitute for professional
                theological counsel, pastoral care, or mental health services. The Service does not
                represent any specific denomination or church authority.
              </p>
            </section>

            <section>
              <h3 className="text-base font-medium text-foreground/90 mb-2">6. Intellectual Property</h3>
              <p>
                All content, design, and technology comprising the Service are the property of
                wholelicity and its licensors. Scripture texts are used under their respective
                licenses. Everything you write and save in the app remains yours.
              </p>
            </section>

            <section>
              <h3 className="text-base font-medium text-foreground/90 mb-2">7. Privacy</h3>
              <p>
                Your use of the Service is also governed by our Privacy Policy, which explains exactly
                what is sent where. What you share with Sophia is used only to answer you: it isn't
                used to train AI models, isn't used for anything else, and is never sold or shared for
                marketing.
              </p>
            </section>

            <section>
              <h3 className="text-base font-medium text-foreground/90 mb-2">8. Disclaimers</h3>
              <p>
                The Service is provided "as is" and "as available" without warranties of any kind,
                either express or implied. We do not guarantee that the Service will be uninterrupted,
                error-free, or that AI-generated content will be accurate or complete.
              </p>
            </section>

            <section>
              <h3 className="text-base font-medium text-foreground/90 mb-2">9. Limitation of Liability</h3>
              <p>
                To the fullest extent permitted by law, wholelicity shall not be liable for any
                indirect, incidental, special, consequential, or punitive damages arising from your
                use of the Service.
              </p>
            </section>

            <section>
              <h3 className="text-base font-medium text-foreground/90 mb-2">10. Changes to Terms</h3>
              <p>
                We reserve the right to modify these Terms at any time. We will notify users of
                material changes through the Service. Your continued use of the Service after
                changes constitutes acceptance of the updated Terms.
              </p>
            </section>

            <section>
              <h3 className="text-base font-medium text-foreground/90 mb-2">11. Contact</h3>
              <p>
                If you have any questions about these Terms of Service, please reach out to us
                through the app or at our support channels.
              </p>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
