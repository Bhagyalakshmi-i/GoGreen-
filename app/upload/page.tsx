
"use client";

import { useState, useRef } from "react";

import {
  RefreshCw,
  Trash2,
  ScanSearch,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Loader2,
} from "lucide-react";

import Shell, { Card } from "@/components/Shell";
import { useUI } from "@/components/ui";

import {
  useDB,
  me,
  CATS,
  Cat,
  RATE,
  submitWaste,
  Sub,
} from "@/lib/store";

export default function Upload() {
  const db = useDB();
  const u = db && me(db);
  const { toast } = useUI();

  const [img, setImg] = useState("");
  const [cat, setCat] = useState<Cat>("Plastic");
  const [kg, setKg] = useState(1);
  const [note, setNote] = useState("");
  const [res, setRes] = useState<Sub | null>(null);
  const [busy, setBusy] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const imageRequest = useRef(0);
  const submitting = useRef(false);

  const [imageLoading, setImageLoading] = useState(false);

  // Select and process waste image
  const pick = (f?: File) => {
    if (!f || busy || submitting.current) return;

    if (!f.type.startsWith("image/")) {
      toast("Please select a valid image", "err");
      return;
    }

    const request = ++imageRequest.current;

    setImageLoading(true);
    setRes(null);

    const fail = () => {
      if (request !== imageRequest.current) return;

      setImageLoading(false);

      toast("Unable to load image", "err");
    };

    const rd = new FileReader();

    rd.onerror = fail;

    rd.onload = () => {
      const im = new Image();

      im.onerror = fail;

      im.onload = () => {
        if (request !== imageRequest.current) return;

        try {
          const c = document.createElement("canvas");

          const k = Math.min(
            1,
            480 / Math.max(im.width, im.height)
          );

          c.width = Math.max(
            1,
            Math.round(im.width * k)
          );

          c.height = Math.max(
            1,
            Math.round(im.height * k)
          );

          const ctx = c.getContext("2d");

          if (!ctx) {
            fail();
            return;
          }

          ctx.drawImage(
            im,
            0,
            0,
            c.width,
            c.height
          );

          setImg(c.toDataURL("image/jpeg", 0.7));

          setImageLoading(false);
        } catch {
          fail();
        }
      };

      im.src = rd.result as string;
    };

    rd.readAsDataURL(f);
  };

  // Remove the selected image
  const removePhoto = () => {
    if (busy || submitting.current) return;

    imageRequest.current++;

    setImg("");
    setRes(null);
    setImageLoading(false);

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  // Submit image for real AI classification
  const submit = async () => {
    if (
      !u ||
      !img ||
      !Number.isFinite(kg) ||
      kg <= 0 ||
      kg >= 1000 ||
      busy ||
      imageLoading ||
      submitting.current
    ) {
      return;
    }

    submitting.current = true;
    setBusy(true);

    try {
      const s = await submitWaste(
        u.id,
        img,
        cat,
        kg,
        note
      );

      setRes(s);

      toast(
        "AI classification completed. Pending admin review."
      );
    } catch (error) {
      toast(
        error instanceof Error
          ? error.message
          : "Submission failed. Please try again.",
        "err"
      );
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  };

  return (
    <Shell role="citizen">
      <div className="mx-auto max-w-2xl space-y-4">

        {/* Page heading */}
        <div>
          <h1 className="text-3xl font-bold">
            Upload Waste
          </h1>

          <p className="mt-2 text-sm opacity-70">
            Upload your segregated waste and let GoGreen AI
            identify its category.
          </p>
        </div>

        {!res ? (
          <Card className="space-y-4">

            {/* Image upload section */}
            <div className="space-y-3">
              <label
                onDragOver={e => e.preventDefault()}
                onDrop={e => {
                  e.preventDefault();

                  if (!busy) {
                    pick(e.dataTransfer.files[0]);
                  }
                }}
                className={`grid h-52 place-items-center
                  rounded-2xl border-2 border-dashed
                  border-[#A8D5B5] bg-[#F8FAF5]
                  transition-colors
                  ${
                    busy
                      ? "cursor-not-allowed"
                      : "cursor-pointer hover:bg-[#EAF3E9]"
                  }`}
              >
                {imageLoading ? (
                  <div className="flex items-center gap-2 text-sm text-[#3A8D5D]">
                    <Loader2
                      size={18}
                      className="animate-spin"
                    />

                    Processing image...
                  </div>
                ) : img ? (
                  <img
                    src={img}
                    className="h-48 max-w-full rounded-xl object-contain"
                    alt="Selected waste image"
                  />
                ) : (
                  <div className="space-y-2 px-4 text-center">
                    <ScanSearch
                      size={32}
                      className="mx-auto text-[#3A8D5D]"
                    />

                    <p className="text-sm font-medium">
                      Drag & drop an image
                    </p>

                    <p className="text-xs opacity-60">
                      Or click to choose / take photo
                    </p>
                  </div>
                )}

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  disabled={busy}
                  onChange={e => {
                    pick(e.target.files?.[0]);
                    e.target.value = "";
                  }}
                />
              </label>

              {/* Change and remove photo buttons */}
              {img && (
                <>
                  <p className="flex items-center gap-2 text-sm font-medium text-[#3A8D5D]">
                    <CheckCircle2 size={16} />

                    Image selected successfully
                  </p>

                  <div className="flex flex-wrap gap-3">
                    <button
                      type="button"
                      disabled={busy || imageLoading}
                      onClick={() =>
                        fileInputRef.current?.click()
                      }
                      className="flex flex-1 items-center
                        justify-center gap-2 rounded-xl
                        border border-[#3A8D5D] px-4 py-2.5
                        text-sm font-medium text-[#3A8D5D]
                        transition-colors hover:bg-[#EAF3E9]
                        disabled:opacity-50"
                    >
                      <RefreshCw size={16} />

                      Change Photo
                    </button>

                    <button
                      type="button"
                      disabled={busy}
                      onClick={removePhoto}
                      className="flex flex-1 items-center
                        justify-center gap-2 rounded-xl
                        border border-red-200 px-4 py-2.5
                        text-sm font-medium text-red-600
                        transition-colors hover:bg-red-50
                        disabled:opacity-50"
                    >
                      <Trash2 size={16} />

                      Remove Photo
                    </button>
                  </div>
                </>
              )}
            </div>

            {/* Waste category */}
            <div className="space-y-1">
              <label
                htmlFor="waste-category"
                className="text-sm font-medium"
              >
                Waste Category
              </label>

              <select
                id="waste-category"
                className="w-full rounded-xl border p-3"
                value={cat}
                disabled={busy}
                onChange={e =>
                  setCat(e.target.value as Cat)
                }
              >
                {CATS.map(c => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            {/* Waste weight */}
            <div className="space-y-1">
              <label
                htmlFor="waste-weight"
                className="text-sm font-medium"
              >
                Weight (kg)
              </label>

              <input
                id="waste-weight"
                type="number"
                min="0.1"
                max="999.9"
                step="0.1"
                className="w-full rounded-xl border p-3"
                value={kg}
                disabled={busy}
                onChange={e => setKg(+e.target.value)}
                placeholder="Weight (kg)"
              />
            </div>

            {/* Optional description */}
            <div className="space-y-1">
              <label
                htmlFor="waste-description"
                className="text-sm font-medium"
              >
                Description (Optional)
              </label>

              <input
                id="waste-description"
                className="w-full rounded-xl border p-3"
                placeholder="Describe your waste"
                value={note}
                maxLength={300}
                disabled={busy}
                onChange={e => setNote(e.target.value)}
              />
            </div>

            {/* Estimated reward */}
            <div className="rounded-xl bg-[#F8FAF5] p-4">
              <p className="text-sm opacity-70">
                Estimated reward if approved
              </p>

              <p className="mt-1 text-2xl font-bold text-[#3A8D5D]">
                {Number.isFinite(kg) && kg > 0
                  ? Math.round(kg * RATE[cat])
                  : 0}{" "}
                Green Coins
              </p>

              <p className="mt-1 text-xs opacity-60">
                {RATE[cat]} coins per kg
              </p>
            </div>

            {/* AI information */}
            <div className="flex items-start gap-3 rounded-xl border border-[#A8D5B5] bg-[#F8FAF5] p-3">
              <ScanSearch
                size={20}
                className="shrink-0 text-[#3A8D5D]"
              />

              <div>
                <p className="text-sm font-semibold text-[#3A8D5D]">
                  GoGreen Vision AI
                </p>

                <p className="mt-1 text-xs opacity-70">
                  Our trained AI model analyses your waste
                  image and suggests its category.
                  All contributions require admin approval.
                </p>
              </div>
            </div>

            {/* Submit button */}
            <button
              type="button"
              disabled={
                !img ||
                busy ||
                imageLoading ||
                !Number.isFinite(kg) ||
                kg <= 0 ||
                kg >= 1000
              }
              onClick={submit}
              className="flex w-full items-center
                justify-center gap-2 rounded-xl
                bg-[#3A8D5D] p-3 font-semibold
                text-white transition-colors
                hover:bg-[#30774F] disabled:opacity-50"
            >
              {busy ? (
                <>
                  <Loader2
                    size={20}
                    className="animate-spin"
                  />

                  AI is analysing your waste...
                </>
              ) : (
                <>
                  <ScanSearch size={20} />

                  Submit for AI Classification
                </>
              )}
            </button>

            {busy && (
              <p
                role="status"
                className="text-center text-xs opacity-60"
              >
                Please wait while your image is analysed
                and your contribution is saved.
              </p>
            )}
          </Card>
        ) : (
          <Card className="space-y-4">

            {/* Submission success */}
            <div className="flex items-center gap-3">
              <CheckCircle2
                size={28}
                className="text-[#3A8D5D]"
              />

              <div>
                <h2 className="text-xl font-bold">
                  Submission Successful
                </h2>

                <p className="text-xs opacity-70">
                  Your contribution has been recorded.
                </p>
              </div>
            </div>

            {/* Uploaded image */}
            <div className="flex justify-center rounded-2xl bg-[#F8FAF5] p-3">
              <img
                src={res.image}
                className="h-48 max-w-full rounded-xl object-contain"
                alt="Submitted waste"
              />
            </div>

            {/* Real AI classification result */}
            <div className="space-y-4 rounded-2xl border border-[#A8D5B5] bg-[#F8FAF5] p-4">

              <div className="flex items-center gap-3">
                <div className="rounded-xl bg-[#A8D5B5]/40 p-3">
                  <ScanSearch
                    size={24}
                    className="text-[#3A8D5D]"
                  />
                </div>

                <div>
                  <p className="font-semibold text-[#3A8D5D]">
                    AI Waste Classification
                  </p>

                  <p className="text-xs opacity-60">
                    Powered by GoGreen MobileNetV2
                  </p>
                </div>
              </div>

              <div className="border-t border-[#A8D5B5]/50" />

              {/* Predicted category */}
              <div className="flex items-center justify-between">
                <span className="text-sm opacity-70">
                  Predicted category
                </span>

                <span className="rounded-full bg-[#A8D5B5]/40 px-3 py-1 text-sm font-semibold text-[#253B2C]">
                  {res.predictedCategory}
                </span>
              </div>

              {/* Confidence progress bar */}
              <div>
                <div className="flex justify-between text-sm">
                  <span>AI Confidence</span>

                  <b
                    className={
                      res.confidence >= 0.85
                        ? "text-[#3A8D5D]"
                        : "text-amber-600"
                    }
                  >
                    {(res.confidence * 100).toFixed(2)}%
                  </b>
                </div>

                <div
                  role="progressbar"
                  aria-label="AI confidence"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={res.confidence * 100}
                  className="mt-2 h-3 overflow-hidden rounded-full bg-gray-200"
                >
                  <div
                    className={`h-full rounded-full
                      transition-all duration-700
                      ${
                        res.confidence >= 0.85
                          ? "bg-[#3A8D5D]"
                          : "bg-amber-500"
                      }`}
                    style={{
                      width: `${res.confidence * 100}%`,
                    }}
                  />
                </div>
              </div>

              {/* Low confidence warning */}
              {res.confidence < 0.85 && (
                <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-amber-800">
                  <AlertTriangle
                    size={18}
                    className="shrink-0"
                  />

                  <div>
                    <p className="text-sm font-semibold">
                      Low AI Confidence
                    </p>

                    <p className="mt-1 text-xs">
                      The AI is uncertain about this image.
                      An admin will manually verify your
                      contribution.
                    </p>
                  </div>
                </div>
              )}

              {/* Category mismatch warning */}
              {res.category !== res.predictedCategory && (
                <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-amber-800">
                  <AlertTriangle
                    size={18}
                    className="shrink-0"
                  />

                  <div>
                    <p className="text-sm font-semibold">
                      Category Mismatch
                    </p>

                    <p className="mt-1 text-xs">
                      You selected {res.category}, but the
                      AI predicted {res.predictedCategory}.
                      An admin will review your contribution.
                    </p>
                  </div>
                </div>
              )}

              {/* High confidence matching category */}
              {res.category === res.predictedCategory &&
                res.confidence >= 0.85 && (
                  <div className="flex items-center gap-2 rounded-xl bg-[#A8D5B5]/30 p-3 text-sm text-[#3A8D5D]">
                    <CheckCircle2 size={18} />

                    AI prediction matches your selected
                    category.
                  </div>
                )}
            </div>

            {/* Contribution details */}
            <div className="space-y-3 rounded-xl border p-4">
              <h3 className="font-semibold">
                Contribution Details
              </h3>

              <div className="flex justify-between text-sm">
                <span className="opacity-70">
                  Selected category
                </span>

                <b>{res.category}</b>
              </div>

              <div className="flex justify-between text-sm">
                <span className="opacity-70">
                  Weight
                </span>

                <b>{res.weight} kg</b>
              </div>

              <div className="flex justify-between text-sm">
                <span className="opacity-70">
                  Estimated reward
                </span>

                <b className="text-[#3A8D5D]">
                  {Math.round(
                    res.weight * RATE[res.category]
                  )}{" "}
                  coins
                </b>
              </div>

              <div className="flex items-center justify-between text-sm">
                <span className="opacity-70">
                  Submission status
                </span>

                <span className="flex items-center gap-1 rounded-full bg-amber-100 px-3 py-1 text-xs font-medium text-amber-800">
                  <Clock size={14} />

                  {res.status}
                </span>
              </div>
            </div>

            {/* Admin approval information */}
            <div className="flex items-start gap-3 rounded-xl border border-[#A8D5B5] bg-[#F8FAF5] p-4">
              <Clock
                size={20}
                className="shrink-0 text-[#3A8D5D]"
              />

              <div>
                <p className="text-sm font-semibold">
                  Awaiting Admin Approval
                </p>

                <p className="mt-1 text-xs opacity-70">
                  Your contribution will be reviewed by an
                  admin. Green Coins, challenge progress
                  and eligible achievements will be updated
                  only after approval.
                </p>
              </div>
            </div>

            {/* Upload another contribution */}
            <button
              type="button"
              onClick={removePhoto}
              className="flex w-full items-center
                justify-center gap-2 rounded-xl
                bg-[#A8D5B5] px-4 py-3
                font-semibold text-[#253B2C]
                transition-colors hover:bg-[#95C8A4]"
            >
              <RefreshCw size={18} />

              Upload Another
            </button>
          </Card>
        )}
      </div>
    </Shell>
  );
}
