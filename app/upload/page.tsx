"use client";
import { useState, useRef } from "react";
import { RefreshCw, Trash2 } from "lucide-react";
import Shell, { Card } from "@/components/Shell"; import { useUI } from "@/components/ui";
import { useDB, me, CATS, Cat, RATE, submitWaste, Sub } from "@/lib/store";
export default function Upload() {
  const db = useDB(); const u = db && me(db); const { toast } = useUI();
  const [img, setImg] = useState(""); const [hint, setHint] = useState(""); const [cat, setCat] = useState<Cat>("Plastic"); const [kg, setKg] = useState(1); const [note, setNote] = useState(""); const [res, setRes] = useState<Sub | null>(null); const [busy, setBusy] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
const imageRequest = useRef(0);
const [imageLoading, setImageLoading] = useState(false);

const pick = (f?: File) => {
  if (!f || busy) return;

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

      const c = document.createElement("canvas");

      const k = Math.min(
        1,
        480 / Math.max(im.width, im.height)
      );

      c.width = Math.max(1, Math.round(im.width * k));
      c.height = Math.max(1, Math.round(im.height * k));

      const ctx = c.getContext("2d");

      if (!ctx) {
        fail();
        return;
      }

      ctx.drawImage(im, 0, 0, c.width, c.height);

      setImg(c.toDataURL("image/jpeg", 0.7));
      setHint(f.name + " " + f.size);
      setImageLoading(false);
    };

    im.src = rd.result as string;
  };

  rd.readAsDataURL(f);
};

const removePhoto = () => {
  if (busy) return;

  imageRequest.current++;

  setImg("");
  setHint("");
  setRes(null);
  setImageLoading(false);

  if (fileInputRef.current) {
    fileInputRef.current.value = "";
  }
};
  const submit = () => { if (!u || !img || kg <= 0 || busy || imageLoading) return; setBusy(true); setTimeout(async () => { const s = await submitWaste(u.id, img, cat, kg, hint + " " + note, note); if (s) { setRes(s); toast("Submission verified: " + s.status); } else toast("Submission failed", "err"); setBusy(false); }, 1200); };
  return (<Shell role="citizen"><div className="mx-auto max-w-2xl space-y-4"><h1 className="text-3xl font-bold">Upload Waste</h1>
    {!res ? <Card className="space-y-3">

<div className="space-y-3">
  <label
    onDragOver={e => e.preventDefault()}
    onDrop={e => {
      e.preventDefault();
      if (!busy) pick(e.dataTransfer.files[0]);
    }}
    className={`grid h-52 place-items-center rounded-2xl
      border-2 border-dashed border-[#A8D5B5]
      bg-[#F8FAF5] transition-colors
      ${busy ? "cursor-not-allowed" : "cursor-pointer hover:bg-[#EAF3E9]"}`}
  >
    {imageLoading ? (
      <span className="text-sm text-[#3A8D5D]">
        Processing image...
      </span>
    ) : img ? (
      <img
        src={img}
        className="h-48 max-w-full rounded-xl object-contain"
        alt="Selected waste image"
      />
    ) : (
      <span className="px-4 text-center text-sm">
        Drag & drop an image or click to choose / take photo
      </span>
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

  {img && (
    <>
      <p className="text-sm font-medium text-[#3A8D5D]">
        ✓ Image selected successfully
      </p>

      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          disabled={busy || imageLoading}
          onClick={() => fileInputRef.current?.click()}
          className="flex flex-1 items-center justify-center
            gap-2 rounded-xl border border-[#3A8D5D]
            px-4 py-2.5 text-sm font-medium text-[#3A8D5D]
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
          className="flex flex-1 items-center justify-center
            gap-2 rounded-xl border border-red-200
            px-4 py-2.5 text-sm font-medium text-red-600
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

      <select className="w-full rounded-xl border p-3" value={cat} onChange={e => setCat(e.target.value as Cat)}>{CATS.map(c => <option key={c}>{c}</option>)}</select>
      <input type="number" min="0.1" step="0.1" className="w-full rounded-xl border p-3" value={kg} onChange={e => setKg(+e.target.value)} placeholder="Weight (kg)" />
      <input className="w-full rounded-xl border p-3" placeholder="Description (optional)" value={note} onChange={e => setNote(e.target.value)} />
      <p className="text-sm opacity-70">Estimated reward if approved: {Math.round(kg * RATE[cat])} coins</p>
      <button disabled={!img || busy || imageLoading || kg <= 0} onClick={submit} className="w-full rounded-xl bg-[#3A8D5D] p-3 font-semibold text-white disabled:opacity-50">{busy ? "Running simulated AI check…" : "Submit"}</button>
    </Card> : <Card className="space-y-2"><img src={res.image} className="h-48 rounded-xl" alt="" />
      <p className="rounded-lg bg-amber-50 p-2 text-xs">Simulated AI verification (demo service, not a real ML model)</p>
      <p>Selected: <b>{res.category}</b> · Predicted: <b>{res.predictedCategory}</b> · Confidence: <b>{Math.round(res.confidence * 100)}%</b></p>
      <p>{res.category === res.predictedCategory ? "Categories match." : "Categories differ."} Status: <b>{res.status}</b></p>
      <button onClick={removePhoto} className="rounded-xl bg-[#A8D5B5] px-4 py-2">Upload another</button></Card>}
  </div></Shell>);
}
