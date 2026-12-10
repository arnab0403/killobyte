import type { Metadata } from "next";
import { LEGAL_DETAILS } from "@/components/legal/legal-details";
import { LegalPageLayout } from "@/components/legal/legal-page-layout";
import { LegalSection, LegalTextLink } from "@/components/legal/legal-section";

export const metadata: Metadata = {
  title: "Terms of Service — Killobyte",
  description: "The terms that apply when you use Killobyte to compress images on your device or in Google Drive.",
};

const { serviceName, contactEmail, driveOutputFolder } = LEGAL_DETAILS;
const contactHref = `mailto:${contactEmail}`;

// States the rules for using Killobyte, linked from the Google OAuth consent screen.
export default function TermsOfServicePage() {
  return (
    <LegalPageLayout
      eyebrow="Legal"
      title="Terms of Service"
      summary={`These terms apply when you use ${serviceName}. By using the service, you agree to them.`}
    >
      <LegalSection title="1. The service">
        <p>
          {serviceName} creates smaller copies of images. You can compress images from your device without an account, or sign in with Google and connect Google Drive to compress images stored there. Compressed Drive copies are saved in a folder named “{driveOutputFolder}” in your Drive. Your original files are never changed or deleted.
        </p>
      </LegalSection>

      <LegalSection title="2. Your account">
        <ul>
          <li>You sign in with your Google account and are responsible for activity that happens under it.</li>
          <li>You must be at least 13 years old, or the minimum age required in your country, to use {serviceName}.</li>
          <li>You can stop using the service and revoke Google access at any time.</li>
        </ul>
      </LegalSection>

      <LegalSection title="3. Your content">
        <ul>
          <li>You keep all rights to the images you compress and to the copies we create.</li>
          <li>You give us permission to access, process, and save your images only as needed to provide the service you request.</li>
          <li>You confirm that you have the right to use and process the images you select.</li>
        </ul>
      </LegalSection>

      <LegalSection title="4. Acceptable use">
        <p>You agree not to:</p>
        <ul>
          <li>Use {serviceName} for unlawful content or to infringe anyone’s rights.</li>
          <li>Try to access other users’ data or interfere with the service’s security.</li>
          <li>Overload the service, for example with automated bulk requests, or try to get around usage limits.</li>
          <li>Reverse engineer, resell, or misrepresent the service.</li>
        </ul>
        <p>We may suspend access that breaks these rules or puts the service or other users at risk.</p>
      </LegalSection>

      <LegalSection title="5. Plans and limits">
        <p>
          Visitors without a premium plan can successfully compress up to 10 locally uploaded images per IP address across signed-out and free-account use. After that, local compression is blocked for that IP address. Google Drive image compression does not use this local allowance. People sharing an IP address share the local allowance. Current plans are described on the <LegalTextLink href="/payments">Payments page</LegalTextLink>. Any price, quota, validity, and refund terms shown when you buy a plan apply to that purchase.
        </p>
      </LegalSection>

      <LegalSection title="6. Google services">
        <p>
          {serviceName} uses Google sign-in and the Google Drive API. Your use of Google services is also subject to Google’s own terms. How we handle data received from Google is described in our <LegalTextLink href="/privacy">Privacy Policy</LegalTextLink>.
        </p>
      </LegalSection>

      <LegalSection title="7. Availability and changes">
        <p>We work to keep {serviceName} reliable, but it may sometimes be unavailable or change. We may add, change, or remove features, and we will try to give notice of significant changes.</p>
      </LegalSection>

      <LegalSection title="8. Disclaimer">
        <p>
          {serviceName} is provided “as is” and “as available”. Compression reduces image quality to save space, and results vary between images. Keep your originals until you have checked the copies. To the extent the law allows, we make no warranties about the service, including fitness for a particular purpose.
        </p>
      </LegalSection>

      <LegalSection title="9. Limitation of liability">
        <p>
          To the extent the law allows, {serviceName} is not liable for indirect, incidental, or consequential losses, or for loss of data, profits, or goodwill. Our total liability for any claim about the service is limited to the amount you paid us in the 12 months before the claim.
        </p>
      </LegalSection>

      <LegalSection title="10. Ending your use">
        <p>
          You can stop using {serviceName} at any time and ask us to delete your account as described in the <LegalTextLink href="/privacy">Privacy Policy</LegalTextLink>. We may end or suspend access if you break these terms. Compressed copies already saved in your Drive remain yours.
        </p>
      </LegalSection>

      <LegalSection title="11. Changes to these terms">
        <p>We may update these terms. If we do, we will change the effective date above. Continuing to use the service after an update means you accept the new terms.</p>
      </LegalSection>

      <LegalSection title="12. Governing law">
        <p>These terms are governed by the laws of India, and disputes are subject to the courts of India, unless the law where you live requires otherwise.</p>
      </LegalSection>

      <LegalSection title="13. Contact">
        <p>Questions about these terms can be sent to <LegalTextLink href={contactHref}>{contactEmail}</LegalTextLink>.</p>
      </LegalSection>
    </LegalPageLayout>
  );
}
