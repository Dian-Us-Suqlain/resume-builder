import type { Metadata } from "next";
import { Builder } from "@/components/builder/Builder";

export const metadata: Metadata = {
  title: "Build your resume",
  description:
    "Fill in your details and download a polished, ATS-friendly PDF. Saved only in your browser.",
};

export default function BuilderPage() {
  return <Builder />;
}
