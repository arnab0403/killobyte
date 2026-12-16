import type { Metadata } from "next";
import {
  GOOGLE_ACCOUNT_PERMISSIONS_URL,
  GOOGLE_LIMITED_USE_URL,
  GOOGLE_USER_DATA_POLICY_URL,
  LEGAL_DETAILS,
} from "@/components/legal/legal-details";
import { LegalPageLayout } from "@/components/legal/legal-page-layout";
import { LegalSection, LegalTextLink } from "@/components/legal/legal-section";

export const metadata: Metadata = {
  title: "Privacy Policy — Killobyte",
  description: "How Killobyte collects, uses, stores, and deletes your Google account and Google Drive data.",
};

const { serviceName, contactEmail, driveOutputFolder, sessionLifetime, deletionWindow } = LEGAL_DETAILS;
const contactHref = `mailto:${contactEmail}`;

// Explains every kind of user and Google data Killobyte handles, as Google's OAuth review requires.
export default function PrivacyPolicyPage() {
  return (
    <LegalPageLayout
      eyebrow="Legal"
      title="Privacy Policy"
      summary={`This policy explains what information ${serviceName} collects when you use the service, why we need it, how we protect it, and how you can delete it.`}
    >
      <LegalSection title="1. Who we are">
        <p>
          {serviceName} ({LEGAL_DETAILS.websiteUrl}) is an image compression service. You can compress images from your device without an account, or sign in with Google and connect Google Drive to create smaller copies of the images you choose. Your original files are never changed or deleted.
        </p>
        <p>Questions about this policy can be sent to <LegalTextLink href={contactHref}>{contactEmail}</LegalTextLink>.</p>
      </LegalSection>

      <LegalSection title="2. Information we collect">
        <p><strong className="text-foreground">From your Google account</strong>, when you sign in with Google:</p>
        <ul>
          <li>Your name, email address, and profile picture.</li>
          <li>Your Google account identifier, used to recognise you when you return.</li>
        </ul>
        <p><strong className="text-foreground">From Google Drive</strong>, only after you choose to connect it:</p>
        <ul>
          <li>The names, types, sizes, and thumbnails of image files in your Drive, so you can browse and select them.</li>
          <li>The contents of the images you select for compression, so we can create smaller copies.</li>
          <li>An encrypted refresh token, so compression jobs can keep running after you leave the page.</li>
        </ul>
        <p><strong className="text-foreground">From using the service</strong>:</p>
        <ul>
          <li>Compression job records: the Drive file IDs and names of the images you selected, their sizes before and after compression, the IDs of the copies we created, and the job status.</li>
          <li>Account totals, such as how many images you have optimised and how much space you have saved.</li>
          <li>Sign-in and account timestamps.</li>
          <li>Your IP address and the number of successful local image compressions from that address, so we can enforce the shared 10-image local limit.</li>
          <li>Your IP address and first and latest visit dates, so we can count distinct website visitors.</li>
          <li>Your IP address and number of visits for each day, so we can see how many people use the website daily.</li>
          <li>If you are signed in, the IP address of your latest visit, saved with your account.</li>
          <li>The number of images you compress from your device each day and their total sizes before and after compression, saved with your account if you are signed in, or with your IP address if you are not.</li>
        </ul>
        <p><strong className="text-foreground">Images compressed without an account</strong> are processed in memory and sent straight back to your browser. We do not store the image contents. We record the request&apos;s IP address and the image sizes separately to enforce the free image limit, count visitors, and measure how the service is used, as described above.</p>
      </LegalSection>

      <LegalSection title="3. Google permissions we request and why">
        <ul>
          <li><strong className="text-foreground">Basic profile and email (openid, email, profile)</strong>: to create your account and sign you in.</li>
          <li><strong className="text-foreground">See and download your Google Drive files (drive.readonly)</strong>: to list your images, show their thumbnails, and read the images you select so we can compress them. We never modify, move, share, or delete your original files.</li>
          <li><strong className="text-foreground">Create files in your Google Drive (drive.file)</strong>: to create a folder named “{driveOutputFolder}” in your Drive and save the compressed copies there. This permission only lets us access files that {serviceName} created.</li>
        </ul>
      </LegalSection>

      <LegalSection title="4. How we use your information">
        <p>We use your information only to provide and improve the features you can see in {serviceName}:</p>
        <ul>
          <li>Signing you in and keeping your session secure.</li>
          <li>Showing your Drive images and compressing the ones you select.</li>
          <li>Saving compressed copies to your Drive and showing your job history and savings.</li>
          <li>Measuring how many people use the service and how much they compress.</li>
          <li>Preventing abuse, fixing problems, and meeting legal obligations.</li>
        </ul>
        <p>We do not use your data for advertising, we do not sell it, and we do not use Google user data to develop, improve, or train generalised artificial intelligence or machine learning models.</p>
      </LegalSection>

      <LegalSection title="5. Google API Services User Data Policy">
        <p>
          {serviceName}’s use and transfer to any other app of information received from Google APIs will adhere to the{" "}
          <LegalTextLink href={GOOGLE_USER_DATA_POLICY_URL}>Google API Services User Data Policy</LegalTextLink>, including the{" "}
          <LegalTextLink href={GOOGLE_LIMITED_USE_URL}>Limited Use requirements</LegalTextLink>.
        </p>
        <p>In particular:</p>
        <ul>
          <li>We only use Google user data to provide and improve the user-facing features described in this policy.</li>
          <li>We do not transfer Google user data to others except as needed to provide those features, to comply with the law, or as part of a merger or acquisition with notice to you.</li>
          <li>We do not use or transfer Google user data for advertising, and we do not sell it.</li>
          <li>No person reads your Google user data unless you give us permission, it is needed for security or to investigate abuse, it is required by law, or it has been aggregated and anonymised for internal operations.</li>
        </ul>
      </LegalSection>

      <LegalSection title="6. How we store and protect your data">
        <ul>
          <li>All traffic between your browser, our servers, and Google uses HTTPS.</li>
          <li>Your Google Drive refresh token is encrypted before it is saved in our database.</li>
          <li>Session data is stored encrypted on our servers. Your browser holds only a secure, HTTP-only session cookie, which expires after {sessionLifetime}.</li>
          <li>Image contents from Drive are processed in memory only long enough to create and upload the compressed copy. We do not keep copies of your images.</li>
          <li>Access to production systems is limited to the people who operate the service.</li>
        </ul>
      </LegalSection>

      <LegalSection title="7. Sharing">
        <p>We do not sell, rent, or share your personal information with third parties for their own purposes. We share data only with:</p>
        <ul>
          <li>Google, to sign you in and to read and write your Drive files on your behalf.</li>
          <li>The hosting and database providers that run {serviceName}, which process data only on our instructions.</li>
          <li>Authorities, when the law requires it.</li>
        </ul>
      </LegalSection>

      <LegalSection title="8. Cookies">
        <p>We use one essential cookie to keep you signed in. We do not use advertising or third-party tracking cookies.</p>
      </LegalSection>

      <LegalSection title="9. How long we keep data">
        <ul>
          <li>Account details, job history, and totals are kept while your account exists.</li>
          <li>Your Drive refresh token is kept until you disconnect Drive, revoke access, or delete your account.</li>
          <li>Sessions expire after {sessionLifetime} and are then removed.</li>
          <li>Daily visit records, and daily compression sizes saved with an IP address instead of an account, are deleted after 90 days.</li>
          <li>Unique-visitor and free-compression records have no automatic expiry because they support the unique visitor count and lifetime free limit.</li>
          <li>Compressed copies saved in your Drive belong to you and stay there until you delete them.</li>
        </ul>
      </LegalSection>

      <LegalSection title="10. Your choices and deleting your data">
        <ul>
          <li>
            <strong className="text-foreground">Revoke Drive access</strong> at any time from your{" "}
            <LegalTextLink href={GOOGLE_ACCOUNT_PERMISSIONS_URL}>Google Account permissions page</LegalTextLink>. {serviceName} then stops accessing your Drive immediately.
          </li>
          <li>
            <strong className="text-foreground">Delete your account and data</strong> by emailing <LegalTextLink href={contactHref}>{contactEmail}</LegalTextLink> from the address you sign in with. We delete your account, job history, and stored tokens within {deletionWindow}.
          </li>
          <li><strong className="text-foreground">Access or correct your data</strong> by contacting us at the same address.</li>
        </ul>
      </LegalSection>

      <LegalSection title="11. Children">
        <p>{serviceName} is not directed at children under 13, and we do not knowingly collect their personal information. If you believe a child has given us data, contact us and we will delete it.</p>
      </LegalSection>

      <LegalSection title="12. Changes to this policy">
        <p>If we change this policy, we will update the effective date above. If a change affects how we use Google user data, we will ask for your consent before applying it to data we already hold.</p>
      </LegalSection>

      <LegalSection title="13. Contact">
        <p>For privacy questions or requests, email <LegalTextLink href={contactHref}>{contactEmail}</LegalTextLink>.</p>
      </LegalSection>
    </LegalPageLayout>
  );
}
