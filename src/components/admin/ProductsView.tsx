"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { CATEGORIES, GENDERS, SIZE_OPTIONS, categoriesFor, categoryName } from "@/lib/catalog";
import { money, onlyDigits, pct, slugify, uid } from "@/lib/format";
import { optimizeImage } from "@/lib/image";
import { margin, productImage, totalStock } from "@/lib/selectors";
import { useData } from "@/lib/store";
import type { Gender, Product, ProductColor } from "@/lib/types";
import { Button, withMinDelay } from "@/components/ui/Button";
import { confirmDialog } from "@/components/ui/Confirm";
import { Icon } from "@/components/ui/Icon";
import { Img } from "@/components/ui/Img";
import { Modal } from "@/components/ui/Overlay";
import { Select } from "@/components/ui/Select";
import { toast } from "@/components/ui/Toast";
import { Toggle } from "@/components/ui/Toggle";
import { Empty, PageHead, Panel } from "./kit";

export function ProductsView() {
  const { products, setProductFlag, deleteProduct, duplicateProduct } = useData();
  const params = useSearchParams();
  const router = useRouter();
  const [q, setQ] = useState("");
  const [gender, setGender] = useState<Gender | "todos">("todos");
  const [cat, setCat] = useState("todas");
  const [editing, setEditing] = useState<Product | null | "new">(params.get("nuevo") ? "new" : null);

  const list = products.filter((p) => (gender === "todos" || p.gender === gender) && (cat === "todas" || p.category === cat) && (!q || `${p.name} ${categoryName(p.category)}`.toLowerCase().includes(q.toLowerCase())));
  const close = () => { setEditing(null); if (params.get("nuevo")) router.replace("/admin/productos"); };

  return (
    <>
      <PageHead title="Productos" sub={`${products.length} productos · ${products.filter((p) => p.active).length} publicados`}
        actions={<button className="btn btn-sm" onClick={() => setEditing("new")}><Icon name="plus" size={16} />Nuevo producto</button>} />
      <Panel>
        <div className="grid gap-2 border-b border-line p-3 sm:grid-cols-[1fr_180px_220px] sm:p-4">
          <div className="relative"><Icon name="search" size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" /><input className="input pl-10" placeholder="Buscar producto" value={q} onChange={(e) => setQ(e.target.value)} /></div>
          <Select<Gender | "todos"> value={gender} onChange={(v) => { setGender(v); setCat("todas"); }} options={[{ value: "todos", label: "Mujer y hombre" }, ...GENDERS.map((g) => ({ value: g.id, label: g.name }))]} />
          <Select value={cat} onChange={setCat} options={[{ value: "todas", label: "Todas las categorías" }, ...categoriesFor(gender === "todos" ? undefined : gender).map((c) => ({ value: c.id, label: c.name }))]} />
        </div>
        {list.length === 0 ? <Empty icon="shirt" title="No hay productos" text="Crea tu primer producto o cambia los filtros." /> : (
          <table className="tbl tbl-stack">
            <thead><tr><th>Producto</th><th className="num">Precio</th><th className="num hide-sm">Margen</th><th className="num">Stock</th><th>Portada</th><th>Publicado</th><th /></tr></thead>
            <tbody>
              {list.map((p) => {
                const stock = totalStock(p);
                return (
                  <tr key={p.id}>
                    <td className="full">
                      <div className="flex items-center gap-3">
                        <Img src={productImage(p)} alt="" className="h-16 w-12 flex-none rounded-lg" />
                        <div className="min-w-0"><p className="truncate">{p.name}</p><p className="truncate text-[12px] text-muted">{GENDERS.find((g) => g.id === p.gender)?.name} · {categoryName(p.category)} · {p.colors.length} {p.colors.length === 1 ? "color" : "colores"}</p></div>
                      </div>
                    </td>
                    <td className="num">{money(p.price)}<span className="block text-[12px] text-muted">mayor {money(p.wholesalePrice)}</span></td>
                    <td className="num hide-sm">{pct(margin(p.price, p.cost))}</td>
                    <td className="num end"><span className={stock === 0 ? "text-warn" : stock <= 5 ? "text-bronze" : ""}>{stock === 0 ? "Agotado" : `${stock} und`}</span></td>
                    <td><label className="flex items-center gap-2 text-[13px] text-muted sm:block"><Toggle on={p.featured} label="Mostrar en portada" onChange={(v) => { setProductFlag(p.id, "featured", v); toast(v ? "Se muestra en la portada" : "Quitado de la portada"); }} /><span className="sm:hidden">Portada</span></label></td>
                    <td className="end sm:text-left"><label className="flex items-center justify-end gap-2 text-[13px] text-muted sm:block"><span className="sm:hidden">Publicado</span><Toggle on={p.active} label="Publicado en la tienda" onChange={(v) => { setProductFlag(p.id, "active", v); toast(v ? "Publicado en la tienda" : "Oculto de la tienda"); }} /></label></td>
                    <td className="full">
                      <div className="flex justify-end gap-1.5">
                        <Link href={`/producto/${p.slug}`} target="_blank" className="mini" aria-label="Ver en la tienda"><Icon name="eye" size={16} /></Link>
                        <button className="mini" onClick={() => setEditing(p)}><Icon name="edit" size={16} />Editar</button>
                        <button className="mini" aria-label="Duplicar" onClick={() => { const c = duplicateProduct(p.id); if (c) { toast("Copia creada (oculta)"); setEditing(c); } }}><Icon name="copy" size={16} /></button>
                        <button className="mini mini-danger" aria-label="Eliminar" onClick={async () => { if (await confirmDialog("Eliminar producto", `¿Eliminar "${p.name}"? Esta acción no se puede deshacer.`, "Eliminar")) { deleteProduct(p.id); toast("Producto eliminado"); } }}><Icon name="trash" size={16} /></button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </Panel>
      {editing && <ProductEditor key={editing === "new" ? "new" : editing.id} product={editing === "new" ? null : editing} onClose={close} />}
    </>
  );
}

const blank = (): Product => ({
  id: uid("p"), slug: "", name: "", gender: "mujer", category: "vestidos", description: "", cost: 0, price: 0, compareAt: 0, wholesalePrice: 0,
  sizes: ["S", "M", "L"], colors: [{ name: "Negro", hex: "#151212", images: [] }], variants: [], featured: false, isNew: true, active: true, createdAt: Date.now(),
});

function ProductEditor({ product, onClose }: { product: Product | null; onClose: () => void }) {
  const { products, upsertProduct } = useData();
  const [p, setP] = useState<Product>(() => (product ? structuredClone(product) : blank()));
  const [stock, setStock] = useState<Record<string, number>>(() => Object.fromEntries((product?.variants ?? []).map((v) => [`${v.color}__${v.size}`, v.stock])));
  const [progress, setProgress] = useState<Record<number, string>>({});
  const [errors, setErrors] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const set = <K extends keyof Product>(k: K, v: Product[K]) => setP((x) => ({ ...x, [k]: v }));
  const setColor = (i: number, patch: Partial<ProductColor>) => setP((x) => ({ ...x, colors: x.colors.map((c, k) => (k === i ? { ...c, ...patch } : c)) }));
  const m = margin(p.price, p.cost);

  const upload = async (ci: number, files: FileList | File[]) => {
    const list = [...files].filter((f) => f.type.startsWith("image/"));
    for (let i = 0; i < list.length; i++) {
      setProgress((pr) => ({ ...pr, [ci]: `Optimizando ${i + 1} de ${list.length}…` }));
      try {
        const r = await optimizeImage(list[i]);
        setP((x) => ({ ...x, colors: x.colors.map((c, k) => (k === ci ? { ...c, images: [...c.images, { src: r.src, sm: r.sm }] } : c)) }));
        setProgress((pr) => ({ ...pr, [ci]: `Listo: WebP ${r.savedPct}% más liviana` }));
      } catch {
        setProgress((pr) => ({ ...pr, [ci]: "No se pudo leer esa imagen" }));
      }
    }
  };

  const save = async () => {
    const e: string[] = [];
    if (!p.name.trim()) e.push("el nombre");
    if (!p.price) e.push("el precio de venta");
    if (!p.sizes.length) e.push("al menos una talla");
    if (p.colors.some((c) => !c.name.trim())) e.push("el nombre de cada color");
    if (!p.colors.some((c) => c.images.length)) e.push("al menos una foto");
    setErrors(e);
    if (e.length) return;
    setSaving(true);
    const base = slugify(p.name);
    let slug = base;
    let n = 2;
    while (products.some((x) => x.slug === slug && x.id !== p.id)) slug = `${base}-${n++}`;
    const variants = p.colors.flatMap((c) => p.sizes.map((s) => {
      const old = product?.variants.find((v) => v.color === c.name && v.size === s);
      return { id: old?.id ?? `${p.id}-${slugify(c.name)}-${slugify(s)}`, color: c.name, size: s, stock: stock[`${c.name}__${s}`] ?? 0 };
    }));
    await withMinDelay(() => upsertProduct({ ...p, name: p.name.trim(), slug, variants, wholesalePrice: p.wholesalePrice || p.price }), 700);
    setSaving(false);
    toast(product ? "Cambios guardados" : "Producto publicado en la tienda");
    onClose();
  };

  const money$ = (k: "cost" | "price" | "compareAt" | "wholesalePrice", label: string, req = false) => (
    <div>
      <label className="label" htmlFor={`pe-${k}`}>{label} {req && <i>*</i>}</label>
      <input id={`pe-${k}`} className="input" inputMode="numeric" placeholder="0" value={p[k] ? p[k].toLocaleString("es-CO") : ""} onChange={(e) => set(k, Number(onlyDigits(e.target.value)) || 0)} />
    </div>
  );

  return (
    <Modal open onClose={onClose} title={product ? "Editar producto" : "Nuevo producto"} size="lg"
      footer={<><Button variant="ghost" size="sm" onClick={onClose}>Cancelar</Button><Button size="sm" loading={saving} onClick={save}>{product ? "Guardar cambios" : "Publicar producto"}</Button></>}>
      <div className="grid gap-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2"><label className="label" htmlFor="pe-name">Nombre <i>*</i></label><input id="pe-name" className="input" placeholder="Ej: Vestido Aurora" value={p.name} onChange={(e) => set("name", e.target.value)} /></div>
          <div><span className="label">Línea</span><Select<Gender> value={p.gender} onChange={(g) => setP((x) => ({ ...x, gender: g, category: categoriesFor(g).find((c) => c.genders.includes(g))?.id ?? x.category }))} options={GENDERS.map((g) => ({ value: g.id, label: g.name }))} /></div>
          <div><span className="label">Categoría</span><Select value={p.category} onChange={(c) => set("category", c)} options={CATEGORIES.filter((c) => c.genders.includes(p.gender)).map((c) => ({ value: c.id, label: c.name }))} /></div>
          <div className="sm:col-span-2"><label className="label" htmlFor="pe-desc">Descripción</label><textarea id="pe-desc" className="input" placeholder="Tela, horma, ocasión de uso…" value={p.description} onChange={(e) => set("description", e.target.value)} /></div>
        </div>

        <div className="grid gap-4 rounded-2xl bg-soft/60 p-4 sm:grid-cols-4">
          {money$("cost", "Costo")}{money$("price", "Precio venta", true)}{money$("compareAt", "Precio antes")}{money$("wholesalePrice", "Precio por mayor")}
          <p className="text-[13px] text-muted sm:col-span-4">Ganancia por unidad: <b className="font-normal text-ink">{money(p.price - p.cost)}</b> · margen <b className={`font-normal ${m < 30 ? "text-warn" : "text-ok"}`}>{pct(m)}</b>{p.compareAt > p.price && <> · se muestra −{Math.round((1 - p.price / p.compareAt) * 100)}% en la tienda</>}</p>
        </div>

        <div>
          <span className="label">Tallas</span>
          <div className="flex flex-wrap gap-2">
            {SIZE_OPTIONS.map((s) => (
              <button key={s} type="button" className="chip min-w-12 justify-center" data-on={p.sizes.includes(s)}
                onClick={() => set("sizes", p.sizes.includes(s) ? p.sizes.filter((x) => x !== s) : SIZE_OPTIONS.filter((x) => x === s || p.sizes.includes(x)))}>{s}</button>
            ))}
          </div>
        </div>

        <div className="grid gap-3">
          <div className="flex items-center justify-between"><span className="label mb-0">Colores, fotos y stock</span><button type="button" className="mini" onClick={() => set("colors", [...p.colors, { name: "", hex: "#d9cfc3", images: [] }])}><Icon name="plus" size={16} />Agregar color</button></div>
          <p className="text-[13px] text-muted">Las fotos se convierten a WebP y se optimizan automáticamente al subirlas. La primera foto es la principal.</p>
          {p.colors.map((c, ci) => (
            <div key={ci} className="grid gap-3 rounded-2xl border border-line p-4">
              <div className="flex flex-wrap items-center gap-2">
                <input type="color" aria-label="Tono del color" value={c.hex} onChange={(e) => setColor(ci, { hex: e.target.value })} className="h-12 w-12 flex-none cursor-pointer rounded-xl border border-line bg-paper p-1" />
                <input className="input flex-1" placeholder="Nombre del color (ej: Menta)" value={c.name}
                  onChange={(e) => { const old = c.name; const nv = e.target.value; setColor(ci, { name: nv }); setStock((st) => Object.fromEntries(Object.entries(st).map(([k, v]) => [k.startsWith(old + "__") ? nv + k.slice(old.length) : k, v]))); }} />
                {p.colors.length > 1 && <button type="button" className="mini mini-danger" onClick={() => set("colors", p.colors.filter((_, k) => k !== ci))}><Icon name="trash" size={16} />Quitar</button>}
              </div>
              <label className="grid cursor-pointer justify-items-center gap-1 rounded-xl border-[1.5px] border-dashed border-line p-5 text-center text-[14px] text-muted transition hover:border-bronze hover:bg-soft"
                onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); upload(ci, e.dataTransfer.files); }}>
                <input type="file" accept="image/*" multiple hidden onChange={(e) => e.target.files && upload(ci, e.target.files)} />
                <Icon name="upload" className="text-bronze" />Arrastra o toca para subir fotos
                {progress[ci] && <small className="text-bronze">{progress[ci]}</small>}
              </label>
              {c.images.length > 0 && (
                <div className="grid grid-cols-[repeat(auto-fill,minmax(84px,1fr))] gap-2.5">
                  {c.images.map((im, ii) => (
                    <div key={ii} className="relative aspect-[3/4] overflow-hidden rounded-lg bg-soft">
                      <Img src={im.sm || im.src} alt="" className="absolute inset-0" />
                      <button type="button" onClick={() => setColor(ci, { images: c.images.filter((_, k) => k !== ii) })} aria-label="Quitar foto" className="absolute right-1.5 top-1.5 grid size-7 place-items-center rounded-full bg-black/60 text-white"><Icon name="close" size={14} /></button>
                      {ii === 0 ? <span className="absolute bottom-1.5 left-1.5 rounded-md bg-black/60 px-1.5 py-0.5 text-[11px] text-white">Principal</span>
                        : <button type="button" onClick={() => setColor(ci, { images: [im, ...c.images.filter((_, k) => k !== ii)] })} className="absolute bottom-1.5 left-1.5 rounded-md bg-black/60 px-1.5 py-0.5 text-[11px] text-white">Hacer principal</button>}
                    </div>
                  ))}
                </div>
              )}
              {p.sizes.length > 0 && (
                <div>
                  <p className="mb-2 text-[13px] text-muted">Unidades por talla</p>
                  <div className="grid grid-cols-[repeat(auto-fill,minmax(76px,1fr))] gap-2">
                    {p.sizes.map((s) => (
                      <label key={s} className="grid gap-1 text-center text-[12px] text-muted">{s}
                        <input className="input min-h-10 px-2 text-center" inputMode="numeric" value={stock[`${c.name}__${s}`] ?? 0}
                          onChange={(e) => setStock({ ...stock, [`${c.name}__${s}`]: Number(onlyDigits(e.target.value)) || 0 })} />
                      </label>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          {([["active", "Publicado en la tienda"], ["featured", "Mostrar en portada"], ["isNew", "Etiqueta “Nuevo”"]] as const).map(([k, l]) => (
            <label key={k} className="flex items-center justify-between gap-3 rounded-xl border border-line p-3.5 text-[14px]">{l}<Toggle on={p[k]} label={l} onChange={(v) => set(k, v)} /></label>
          ))}
        </div>
        {errors.length > 0 && <p className="rounded-xl bg-[#f6dccf] px-4 py-3 text-[14px] text-[#8a3f22]">Falta: {errors.join(", ")}.</p>}
      </div>
    </Modal>
  );
}
