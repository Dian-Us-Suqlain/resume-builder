import Link from "next/link";
import {
  CheckCircle2,
  FileText,
  Lock,
  MousePointerClick,
  ScanSearch,
  Sparkles,
} from "lucide-react";
import { LandingActions } from "@/components/landing/LandingActions";
import { TEMPLATES } from "@/lib/resume/schema";
import { TEMPLATE_INFO } from "@/lib/resume/templates-info";

const steps = [
  {
    icon: MousePointerClick,
    title: "Type your details",
    text: "Fill in simple forms, or write any section as free text. Bullets, bold and links just work.",
  },
  {
    icon: Sparkles,
    title: "The layout is done for you",
    text: "Spacing, dates, ordering and typography are automatic. It even fits your resume onto one page.",
  },
  {
    icon: FileText,
    title: "Download a PDF",
    text: "A crisp A4 or Letter PDF with real, selectable text, ready to send.",
  },
];

const ats = [
  "Real text, never an image, so applicant tracking systems can read every word",
  "Standard section headings and a clean single-column layout by default",
  "Contact details in the page body, not hidden in headers or footers",
  "Fonts that cover accented names, such as José, Zoë and Łukasz",
];

export default function Home() {
  return (
    <div className="flex flex-1 flex-col">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2 font-semibold">
          <span
            className="inline-flex h-8 w-8 items-center justify-center rounded-md bg-indigo-600 font-bold text-white"
            aria-hidden
          >
            R
          </span>
          Resume Builder
        </Link>
        <nav className="flex items-center gap-4 text-sm text-slate-600">
          <Link href="/privacy" className="hover:text-slate-900">
            Privacy
          </Link>
          <Link href="/builder" className="font-medium text-indigo-700 hover:text-indigo-900">
            Open the builder
          </Link>
        </nav>
      </header>

      <main className="flex-1">
        <section className="mx-auto grid max-w-6xl items-center gap-10 px-4 pb-16 pt-8 sm:px-6 lg:grid-cols-[1.1fr_1fr] lg:pt-16">
          <div className="text-center sm:text-left">
            <h1 className="text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl">
              A polished resume in minutes.
              <span className="block text-indigo-600">Free and private.</span>
            </h1>
            <p className="mt-5 text-lg leading-relaxed text-slate-600">
              Type your details and the builder does the rest: layout, spacing and typography, with
              a live preview of the exact PDF you&apos;ll download. No account, no paywall, and
              nothing leaves your browser.
            </p>
            <div className="mt-8">
              <LandingActions />
            </div>
          </div>
          <div className="relative mx-auto w-full max-w-md">
            <div
              className="absolute -inset-6 -z-10 rounded-3xl bg-gradient-to-br from-indigo-100 to-sky-50"
              aria-hidden
            />
            {/* eslint-disable-next-line @next/next/no-img-element -- static preview image */}
            <img
              src="/templates/modern.png"
              alt="A sample resume made with the Modern template"
              width={600}
              height={849}
              className="w-full rounded-md shadow-2xl ring-1 ring-slate-900/10"
            />
          </div>
        </section>

        <section className="bg-slate-50 py-16" aria-labelledby="how">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <h2 id="how" className="text-2xl font-bold text-slate-900">
              How it works
            </h2>
            <ol className="mt-8 grid gap-6 md:grid-cols-3">
              {steps.map((s, i) => (
                <li
                  key={s.title}
                  className="rounded-xl bg-white p-6 shadow-sm ring-1 ring-slate-200"
                >
                  <s.icon className="h-6 w-6 text-indigo-600" aria-hidden />
                  <h3 className="mt-3 font-semibold text-slate-900">
                    {i + 1}. {s.title}
                  </h3>
                  <p className="mt-2 text-slate-600">{s.text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="py-16" aria-labelledby="templates">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <h2 id="templates" className="text-2xl font-bold text-slate-900">
              Four templates, one click to switch
            </h2>
            <p className="mt-2 text-slate-600">
              Change the template, colour, font and size at any time. Your content stays the same.
            </p>
            <ul className="mt-8 grid grid-cols-2 gap-6 lg:grid-cols-4">
              {TEMPLATES.map((t) => (
                <li key={t}>
                  {/* eslint-disable-next-line @next/next/no-img-element -- static thumbnails */}
                  <img
                    src={`/templates/${t}.png`}
                    alt={`The ${TEMPLATE_INFO[t].name} template`}
                    width={600}
                    height={849}
                    loading="lazy"
                    className="w-full rounded-md shadow-md ring-1 ring-slate-900/10"
                  />
                  <p className="mt-3 font-semibold text-slate-900">{TEMPLATE_INFO[t].name}</p>
                  <p className="text-sm text-slate-600">{TEMPLATE_INFO[t].blurb}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="bg-slate-50 py-16" aria-labelledby="ats">
          <div className="mx-auto grid max-w-6xl gap-10 px-4 sm:px-6 md:grid-cols-2">
            <div>
              <ScanSearch className="h-7 w-7 text-indigo-600" aria-hidden />
              <h2 id="ats" className="mt-3 text-2xl font-bold text-slate-900">
                Made to be read by people and by software
              </h2>
              <ul className="mt-6 space-y-3">
                {ats.map((a) => (
                  <li key={a} className="flex gap-3 text-slate-700">
                    <CheckCircle2
                      className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600"
                      aria-hidden
                    />{" "}
                    {a}
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <Lock className="h-7 w-7 text-indigo-600" aria-hidden />
              <h2 className="mt-3 text-2xl font-bold text-slate-900">Your data stays with you</h2>
              <p className="mt-6 leading-relaxed text-slate-700">
                Everything you type is saved only in this browser on this device. The PDF is made on
                your device too, so your details are never uploaded to us or to anyone else. Export
                a backup file whenever you like, and import it on another computer.
              </p>
              <Link
                href="/privacy"
                className="mt-4 inline-block font-medium text-indigo-700 hover:text-indigo-900"
              >
                Read the privacy notice
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 py-6 text-center text-sm text-slate-500">
        Free and open source ·{" "}
        <Link href="/privacy" className="hover:text-slate-800">
          Privacy
        </Link>
      </footer>
    </div>
  );
}
