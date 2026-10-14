"use client";

import Image from "next/image";
import { useRef, useState, useTransition } from "react";
import { Loader2, Pencil, Plus, Trash2, X } from "lucide-react";
import { formatINR, type Category, type MenuItem } from "@/lib/dishes";
import { deleteDish, saveDish, toggleAvailable } from "./menu-actions";

type Msg = { ok: boolean; text: string } | null;

const empty = {
  name: "",
  price: "",
  description: "",
  category_id: "",
  tags: "",
  is_veg: false,
  is_bestseller: false,
  is_available: true,
};

export default function MenuClient({
  items,
  cats,
}: {
  items: MenuItem[];
  cats: Category[];
}) {
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [f, setF] = useState(empty);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [msg, setMsg] = useState<Msg>(null);
  const [pending, startTransition] = useTransition();
  const fileRef = useRef<HTMLInputElement>(null);

  function openAdd() {
    setEditingId(null);
    setF(empty);
    setPhotoFile(null);
    setPhotoPreview(null);
    setMsg(null);
    setFormOpen(true);
  }

  function openEdit(item: MenuItem) {
    setEditingId(item.id);
    setF({
      name: item.name,
      price: String(item.price_inr),
      description: item.description,
      category_id: item.category_id ?? "",
      tags: (item.tags ?? []).join(", "),
      is_veg: item.is_veg,
      is_bestseller: item.is_bestseller,
      is_available: item.is_available,
    });
    setPhotoFile(null);
    setPhotoPreview(item.image_url);
    setMsg(null);
    setFormOpen(true);
  }

  function onPhoto(file: File | undefined) {
    if (!file) return;
    setPhotoFile(file);
    setPhotoPreview(URL.createObjectURL(file));
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    const fd = new FormData();
    if (editingId) fd.set("id", editingId);
    fd.set("name", f.name);
    fd.set("price", f.price);
    fd.set("description", f.description);
    fd.set("category_id", f.category_id);
    fd.set("tags", f.tags);
    if (f.is_veg) fd.set("is_veg", "on");
    if (f.is_bestseller) fd.set("is_bestseller", "on");
    if (!f.is_available) fd.set("is_available", "off");
    if (photoFile) fd.set("photo", photoFile);

    startTransition(async () => {
      const res = await saveDish(fd);
      if (!res.ok) {
        setMsg({ ok: false, text: res.error ?? "Save failed." });
        return;
      }
      setMsg({ ok: true, text: editingId ? "Dish updated." : "Dish added to the menu." });
      setFormOpen(false);
      setEditingId(null);
      setF(empty);
      setPhotoFile(null);
      setPhotoPreview(null);
    });
  }

  function remove(id: string, name: string) {
    if (!window.confirm(`Delete "${name}" from the menu?`)) return;
    startTransition(async () => {
      const res = await deleteDish(id);
      setMsg(res.ok ? { ok: true, text: "Dish deleted." } : { ok: false, text: res.error ?? "Delete failed." });
    });
  }

  function flip(id: string, v: boolean) {
    startTransition(async () => {
      await toggleAvailable(id, v);
    });
  }

  const inputCls =
    "w-full rounded-xl border border-cream/15 bg-night px-4 py-2.5 text-sm outline-none transition placeholder:text-sand/35 focus:border-gold/70";

  return (
    <div>
      <button
        onClick={openAdd}
        className="flex items-center gap-2 rounded-full bg-gold px-6 py-2.5 text-sm font-bold text-[#221809] transition hover:brightness-110"
      >
        <Plus className="h-4 w-4" strokeWidth={3} /> Add new dish
      </button>

      {formOpen && (
        <form
          onSubmit={submit}
          className="mt-4 rounded-2xl border border-gold/30 bg-card p-5"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-bold">
              {editingId ? "Edit dish" : "New dish"}
            </h2>
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="grid h-9 w-9 place-items-center rounded-full bg-cream/5 hover:bg-cream/10"
              aria-label="Close form"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <label className="text-xs font-bold uppercase tracking-wider text-sand/60">
              Dish name
              <input value={f.name} maxLength={80} required onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="e.g. Kolkata Fish Fry" className={`${inputCls} mt-1.5`} />
            </label>
            <label className="text-xs font-bold uppercase tracking-wider text-sand/60">
              Price (₹)
              <input value={f.price} required inputMode="numeric" onChange={(e) => setF({ ...f, price: e.target.value.replace(/\D/g, "").slice(0, 4) })} placeholder="149" className={`${inputCls} mt-1.5`} />
            </label>
            <label className="text-xs font-bold uppercase tracking-wider text-sand/60 sm:col-span-2">
              Description
              <textarea value={f.description} maxLength={500} rows={2} onChange={(e) => setF({ ...f, description: e.target.value })} placeholder="What makes it special?" className={`${inputCls} mt-1.5 resize-y`} />
            </label>
            <label className="text-xs font-bold uppercase tracking-wider text-sand/60">
              Category
              <select value={f.category_id} required onChange={(e) => setF({ ...f, category_id: e.target.value })} className={`${inputCls} mt-1.5`}>
                <option value="">— pick one —</option>
                {cats.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </label>
            <label className="text-xs font-bold uppercase tracking-wider text-sand/60">
              Custom tags (comma separated)
              <input value={f.tags} maxLength={160} onChange={(e) => setF({ ...f, tags: e.target.value })} placeholder="spicy, chef special" className={`${inputCls} mt-1.5`} />
            </label>
            <div className="flex flex-wrap gap-2 sm:col-span-2">
              {(
                [
                  ["is_veg", "Veg", f.is_veg],
                  ["is_bestseller", "Bestseller", f.is_bestseller],
                  ["is_available", "Available", f.is_available],
                ] as const
              ).map(([k, label, v]) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setF({ ...f, [k]: !v })}
                  className={`rounded-full border px-4 py-2 text-xs font-bold transition ${v ? "border-gold bg-gold/15 text-gold" : "border-cream/15 text-sand/60"}`}
                >
                  {v ? "✓ " : ""}{label}
                </button>
              ))}
            </div>
            <label className="text-xs font-bold uppercase tracking-wider text-sand/60 sm:col-span-2">
              Photo (JPG/PNG/WebP, under 2MB){editingId ? " — leave empty to keep current" : ""}
              <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => onPhoto(e.target.files?.[0])} className="mt-1.5 block w-full text-sm text-sand/70 file:mr-3 file:rounded-full file:border-0 file:bg-gold file:px-4 file:py-2 file:text-xs file:font-bold file:text-[#221809]" />
            </label>
            {photoPreview && (
              <div className="relative h-28 w-40 overflow-hidden rounded-xl border border-cream/15 sm:col-span-2">
                <Image src={photoPreview} alt="Dish preview" fill className="object-cover" unoptimized={photoPreview.startsWith("blob:")} />
              </div>
            )}
          </div>

          {msg && (
            <p className={`mt-4 rounded-xl border px-4 py-3 text-sm ${msg.ok ? "border-lime-500/50 bg-lime-500/10 text-lime-700" : "border-chili/50 bg-chili/10 text-chili"}`}>
              {msg.text}
            </p>
          )}

          <button type="submit" disabled={pending} className="mt-4 flex items-center gap-2 rounded-full bg-gold px-7 py-3 text-sm font-bold text-[#221809] transition hover:brightness-110 disabled:opacity-60">
            {pending && <Loader2 className="h-4 w-4 animate-spin" />}
            {editingId ? "Save changes" : "Add to menu"}
          </button>
        </form>
      )}

      <ul className="mt-4 space-y-2.5">
        {items.map((it) => (
          <li key={it.id} className={`flex items-center gap-3 rounded-2xl border p-3 transition ${it.is_available ? "border-cream/10 bg-card" : "border-cream/5 bg-card/50 opacity-60"}`}>
            <span className="relative grid h-12 w-12 shrink-0 place-items-center overflow-hidden rounded-xl bg-coal">
              {it.image_url ? (
                <Image src={it.image_url} alt={it.name} fill className="object-cover" sizes="48px" />
              ) : (
                <span className="font-display text-xl font-black text-gold/70">{it.name.charAt(0)}</span>
              )}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-bold">{it.name}</p>
              <p className="text-xs text-sand/55">
                {formatINR(it.price_inr)}
                {(it.tags ?? []).length > 0 && ` · ${(it.tags ?? []).join(", ")}`}
              </p>
            </div>
            <button
              onClick={() => flip(it.id, !it.is_available)}
              disabled={pending}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold transition ${it.is_available ? "bg-lime-500/15 text-lime-700" : "bg-cream/10 text-sand/50"}`}
              title="Toggle availability"
            >
              {it.is_available ? "Live" : "Hidden"}
            </button>
            <button onClick={() => openEdit(it)} className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-cream/5 transition hover:bg-cream/10" aria-label={`Edit ${it.name}`}>
              <Pencil className="h-4 w-4" />
            </button>
            <button onClick={() => remove(it.id, it.name)} className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-sand/50 transition hover:bg-chili/20 hover:text-chili" aria-label={`Delete ${it.name}`}>
              <Trash2 className="h-4 w-4" />
            </button>
          </li>
        ))}
        {items.length === 0 && (
          <li className="rounded-2xl border border-dashed border-cream/15 p-10 text-center text-sm text-sand/60">
            No dishes yet — add your first one above.
          </li>
        )}
      </ul>
    </div>
  );
}
