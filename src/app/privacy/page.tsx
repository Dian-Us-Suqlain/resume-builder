import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Privacy",
  description: "What happens to your resume details: they stay in your browser.",
};

export default function Privacy() {
  return (
    <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-12 sm:px-6">
      <Link href="/" className="text-sm text-indigo-700 hover:text-indigo-900">
        ← Back to Resume Builder
      </Link>
      <h1 className="mt-6 text-3xl font-bold text-slate-900">Privacy</h1>
      <div className="mt-6 space-y-5 leading-relaxed text-slate-700">
        <p>
          <strong>Your resume never leaves your device.</strong> Everything you type is kept in your
          browser&apos;s own storage (called localStorage) on this device. The PDF is created on
          your device too. Nothing you type is sent to our servers or to anyone else.
        </p>
        <h2 className="pt-2 text-xl font-semibold text-slate-900">What this means for you</h2>
        <ul className="list-disc space-y-2 pl-6">
          <li>
            Your resume is only available in this browser, on this device. Use{" "}
            <em>Export as a file</em> in the builder&apos;s menu to keep a backup or move it to
            another device.
          </li>
          <li>
            If you clear your browser&apos;s data for this site, or use a private window, your
            resume is deleted. Keep a backup file.
          </li>
          <li>
            Anyone who uses this browser profile can open the builder and see your resume. On a
            shared computer, use <em>Start over</em> when you&apos;re done.
          </li>
        </ul>
        <h2 className="pt-2 text-xl font-semibold text-slate-900">Delete your data</h2>
        <p>
          In the builder, open the menu (⋯) and choose <em>Start over</em>, or clear this
          site&apos;s data in your browser settings. There is nothing stored anywhere else to
          delete.
        </p>
        <h2 className="pt-2 text-xl font-semibold text-slate-900">Visit statistics</h2>
        <p>
          We count page visits and PDF downloads with Vercel Web Analytics, which uses no cookies
          and doesn&apos;t identify you. It records which template was used for a download, never
          any of the text in your resume.
        </p>
        <h2 className="pt-2 text-xl font-semibold text-slate-900">Hosting</h2>
        <p>
          The site is hosted by Vercel. Like any web host, it handles normal technical request data
          (such as your IP address) to deliver the pages. Your resume content is not part of those
          requests.
        </p>
      </div>
    </main>
  );
}
