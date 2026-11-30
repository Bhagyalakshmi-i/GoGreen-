"use client";
import { useState } from "react"; import Shell, { Card } from "@/components/Shell"; import { useUI } from "@/components/ui";
import { useDB, me, CATS, Cat, RATE, submitWaste, Sub } from "@/lib/store";
export default function Upload() {
  const db = useDB(); const u = db && me(db); const { toast } = useUI();
  const [img, setImg] = useState(""); const [hint, setHint] = useState(""); const [cat, setCat] = useState<Cat>("Plastic"); const [kg, setKg] = useState(1); const [note, setNote] = useState(""); const [res, setRes] = useState<Sub | null>(null); const [busy, setBusy] = useState(false);
  const pick = (f?: File) => { if (!f) return; setHint(f.name + " " + f.size); const rd = new FileReader(); rd.onload = () => { const im = new Image(); im.onload = () => { const c = document.createElement("canvas"); const k = Math.min(1, 480 / im.width); c.width = im.width * k; c.height = im.height * k; c.getContext("2d")!.drawImage(im, 0, 0, c.width, c.height); setImg(c.toDataURL("image/jpeg", 0.7)); }; im.src = rd.result as string; }; rd.readAsDataURL(f); };
  const submit = () => { if (!u || !img || kg <= 0) return; setBusy(true); setTimeout(async () => { const s = await submitWaste(u.id, img, cat, kg, hint + " " + note, note); if (s) { setRes(s); toast("Submission verified: " + s.status); } else toast("Submission failed", "err"); setBusy(false); }, 1200); };
  return (<Shell role="citizen"><div className="mx-auto max-w-2xl space-y-4"><h1 className="text-3xl font-bold">Upload Waste</h1>
    {!res ? <Card className="space-y-3">
      <label onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); pick(e.dataTransfer.files[0]); }} className="grid h-52 cursor-pointer place-items-center rounded-2xl border-2 border-dashed border-[#A8D5B5]">
        {img ? <img src={img} className="h-48 rounded-xl" alt="preview" /> : <span>Drag & drop an image or click to choose / take photo</span>}
        <input type="file" accept="image/*" className="hidden" onChange={e => pick(e.target.files?.[0])} /></label>
      <select className="w-full rounded-xl border p-3" value={cat} onChange={e => setCat(e.target.value as Cat)}>{CATS.map(c => <option key={c}>{c}</option>)}</select>
      <input type="number" min="0.1" step="0.1" className="w-full rounded-xl border p-3" value={kg} onChange={e => setKg(+e.target.value)} placeholder="Weight (kg)" />
      <input className="w-full rounded-xl border p-3" placeholder="Description (optional)" value={note} onChange={e => setNote(e.target.value)} />
      <p className="text-sm opacity-70">Estimated reward if approved: {Math.round(kg * RATE[cat])} coins</p>
      <button disabled={!img || busy} onClick={submit} className="w-full rounded-xl bg-[#3A8D5D] p-3 font-semibold text-white disabled:opacity-50">{busy ? "Running simulated AI check…" : "Submit"}</button>
    </Card> : <Card className="space-y-2"><img src={res.image} className="h-48 rounded-xl" alt="" />
      <p className="rounded-lg bg-amber-50 p-2 text-xs">Simulated AI verification (demo service, not a real ML model)</p>
      <p>Selected: <b>{res.category}</b> · Predicted: <b>{res.predictedCategory}</b> · Confidence: <b>{Math.round(res.confidence * 100)}%</b></p>
      <p>{res.category === res.predictedCategory ? "Categories match." : "Categories differ."} Status: <b>{res.status}</b></p>
      <button onClick={() => { setRes(null); setImg(""); }} className="rounded-xl bg-[#A8D5B5] px-4 py-2">Upload another</button></Card>}
  </div></Shell>);
}
