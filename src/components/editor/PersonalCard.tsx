"use client";
import { useRef, useState } from "react";
import { ImagePlus, Plus, Trash2 } from "lucide-react";
import { useResumeStore } from "@/lib/resume/store";
import { Button, Checkbox, IconButton, TextField } from "@/components/ui/fields";
import type { Hint } from "@/lib/checks";
import { HintList } from "./Hints";

const MAX_PHOTO_BYTES = 10 * 1024 * 1024;
const PHOTO_SIZE = 400;

/** Crops the centre square and shrinks it, all in the browser; nothing is uploaded. */
async function toSquareJpeg(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const side = Math.min(bitmap.width, bitmap.height);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = Math.min(PHOTO_SIZE, side);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("no canvas");
  ctx.drawImage(
    bitmap,
    (bitmap.width - side) / 2,
    (bitmap.height - side) / 2,
    side,
    side,
    0,
    0,
    canvas.width,
    canvas.height,
  );
  bitmap.close();
  return canvas.toDataURL("image/jpeg", 0.85);
}

export function PersonalCard({ hints }: { hints: Hint[] }) {
  const basics = useResumeStore((s) => s.resume.basics);
  const showPhoto = useResumeStore((s) => s.resume.meta.settings.showPhoto);
  const set = useResumeStore((s) => s.setBasics);
  const setLocation = useResumeStore((s) => s.setLocation);
  const setSettings = useResumeStore((s) => s.setSettings);
  const addProfile = useResumeStore((s) => s.addProfile);
  const updateProfile = useResumeStore((s) => s.updateProfile);
  const removeProfile = useResumeStore((s) => s.removeProfile);
  const fileRef = useRef<HTMLInputElement>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);

  const onPhoto = async (file: File | undefined) => {
    if (!file) return;
    setPhotoError(null);
    if (!file.type.startsWith("image/") || file.size > MAX_PHOTO_BYTES) {
      setPhotoError("Choose a JPEG or PNG image under 10 MB.");
      return;
    }
    try {
      set({ image: await toSquareJpeg(file) });
      setSettings({ showPhoto: true });
    } catch {
      setPhotoError("That image couldn't be read. Try a JPEG or PNG.");
    }
  };

  return (
    <div className="flex flex-col gap-3">
      <HintList hints={hints} />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <TextField
          label="Full name"
          value={basics.name}
          onChange={(v) => set({ name: v })}
          placeholder="Ayesha Khan"
          autoComplete="name"
        />
        <TextField
          label="Job title"
          value={basics.label}
          onChange={(v) => set({ label: v })}
          placeholder="Senior Accountant"
        />
        <TextField
          label="Email"
          type="email"
          value={basics.email}
          onChange={(v) => set({ email: v })}
          placeholder="you@example.com"
          autoComplete="email"
        />
        <TextField
          label="Phone"
          type="tel"
          value={basics.phone}
          onChange={(v) => set({ phone: v })}
          placeholder="+92 300 1234567"
          autoComplete="tel"
        />
        <TextField
          label="City"
          value={basics.location.city}
          onChange={(v) => setLocation({ city: v })}
          placeholder="Karachi"
        />
        <TextField
          label="Country"
          value={basics.location.countryCode}
          onChange={(v) => setLocation({ countryCode: v })}
          placeholder="Pakistan"
        />
        <TextField
          className="sm:col-span-2"
          label="Website"
          hint="(optional)"
          value={basics.url}
          onChange={(v) => set({ url: v })}
          placeholder="example.com"
        />
      </div>

      <div>
        <p className="mb-1 text-sm font-medium text-slate-700">Links</p>
        <div className="flex flex-col gap-2">
          {basics.profiles.map((p) => (
            <div key={p.id} className="grid grid-cols-[1fr_1.6fr_auto] items-end gap-2">
              <TextField
                label="Name"
                value={p.network}
                onChange={(v) => updateProfile(p.id, { network: v })}
                placeholder="LinkedIn"
              />
              <TextField
                label="Address"
                value={p.url}
                onChange={(v) => updateProfile(p.id, { url: v })}
                placeholder="linkedin.com/in/you"
              />
              <IconButton
                label={`Remove ${p.network || "link"}`}
                onClick={() => removeProfile(p.id)}
                className="mb-1"
              >
                <Trash2 className="h-4 w-4" aria-hidden />
              </IconButton>
            </div>
          ))}
        </div>
        <Button size="sm" className="mt-2" onClick={() => addProfile()}>
          <Plus className="h-4 w-4" aria-hidden /> Add a link
        </Button>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        {basics.image ? (
          // eslint-disable-next-line @next/next/no-img-element -- a local data URL, nothing to optimise
          <img
            src={basics.image}
            alt="Your photo"
            className="h-14 w-14 rounded-full object-cover ring-1 ring-slate-200"
          />
        ) : null}
        <input
          ref={fileRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="sr-only"
          aria-label="Choose a photo"
          onChange={(e) => {
            void onPhoto(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
        <Button size="sm" onClick={() => fileRef.current?.click()}>
          <ImagePlus className="h-4 w-4" aria-hidden />{" "}
          {basics.image ? "Change photo" : "Add a photo"}
        </Button>
        {basics.image ? (
          <>
            <Checkbox
              label="Show photo on resume"
              checked={showPhoto}
              onChange={(v) => setSettings({ showPhoto: v })}
            />
            <Button
              size="sm"
              variant="danger"
              onClick={() => {
                set({ image: "" });
                setSettings({ showPhoto: false });
              }}
            >
              Remove photo
            </Button>
          </>
        ) : (
          <span className="text-sm text-slate-500">
            Optional. Common in Pakistan, the Middle East and Europe; not expected in the US.
          </span>
        )}
        {photoError ? (
          <p role="alert" className="w-full text-sm text-red-700">
            {photoError}
          </p>
        ) : null}
      </div>
    </div>
  );
}
