import React, { useMemo, useState } from "react";
import { AppWindow, Boxes, FileCode2, LayoutGrid, Package, PanelLeftClose, PanelLeftOpen, Settings2, Plus, Save, Trash2, Download, Upload, Search, Box, Link2, CheckCircle2, Circle, Clock3, ShieldCheck } from "lucide-react";
import { motion } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

type ViewKey = "dashboard" | "symbol" | "footprint" | "step" | "settings";
type PartStatus = "NEW" | "IN PROGRESS" | "CHECKED" | "LINKED" | "VERIFIED" | "APPROVED" | "EXPORTED";
type PinSide = "left" | "right" | "top" | "bottom";
type ElectricalType = "input" | "output" | "bidirectional" | "passive" | "power_in" | "power_out" | "open_collector" | "open_emitter" | "no_connect";

type PartRecord = {
  id: string;
  name: string;
  mpn: string;
  category: string;
  symbol: boolean;
  footprint: boolean;
  step: boolean;
  linked: boolean;
  status: PartStatus;
  notes: string;
  lastUpdated: string;
  symbolFile?: string;
  footprintFile?: string;
  stepFile?: string;
};

type SymbolPin = {
  id: string;
  number: string;
  name: string;
  side: PinSide;
  type: ElectricalType;
};

const STORAGE_KEY = "PART_PLATFORM_RECORDS_V1";
const statusOrder: PartStatus[] = ["NEW", "IN PROGRESS", "CHECKED", "LINKED", "VERIFIED", "APPROVED", "EXPORTED"];
const typeOptions: ElectricalType[] = ["input", "output", "bidirectional", "passive", "power_in", "power_out", "open_collector", "open_emitter", "no_connect"];
const statusStyles: Record<PartStatus, string> = {
  NEW: "bg-slate-700 text-slate-100",
  "IN PROGRESS": "bg-amber-600 text-white",
  CHECKED: "bg-sky-600 text-white",
  LINKED: "bg-violet-600 text-white",
  VERIFIED: "bg-emerald-600 text-white",
  APPROVED: "bg-green-700 text-white",
  EXPORTED: "bg-zinc-800 text-white",
};

const initialParts: PartRecord[] = [
  { id: "P-001", name: "USBLC6-2SC6", mpn: "USBLC6-2SC6", category: "ESD", symbol: true, footprint: true, step: true, linked: true, status: "VERIFIED", notes: "PINOUT MATCHED. 3D ORIENTATION CHECKED.", lastUpdated: "TODAY", symbolFile: "USBLC6-2SC6.kicad_sym", footprintFile: "SOT23-6_ESD.kicad_mod", stepFile: "USBLC6-2SC6.step" },
  { id: "P-002", name: "W25Q32 FLASH", mpn: "AT25SF321B-SSHB-T", category: "MEMORY", symbol: false, footprint: true, step: false, linked: false, status: "IN PROGRESS", notes: "STOCKED REPLACEMENT PART. SYMBOL NOT BUILT YET.", lastUpdated: "YESTERDAY", footprintFile: "SOIC8_FLASH.kicad_mod" },
  { id: "P-003", name: "ARDUINO PRO MINI HEADER", mpn: "CUSTOM-HEADER-34P", category: "MODULE", symbol: false, footprint: true, step: true, linked: false, status: "NEW", notes: "FOOTPRINT IMPORTED. NEED SYMBOL DECISION.", lastUpdated: "TODAY", footprintFile: "Arduino_Pro_Mini_All_Pins.kicad_mod", stepFile: "Arduino_Pro_Mini.step" },
];

const defaultPins: SymbolPin[] = [
  { id: "1", number: "1", name: "VCC", side: "left", type: "power_in" },
  { id: "2", number: "2", name: "GND", side: "left", type: "power_in" },
  { id: "3", number: "3", name: "IN", side: "right", type: "input" },
  { id: "4", number: "4", name: "OUT", side: "right", type: "output" },
];

function loadStoredParts(): PartRecord[] {
  if (typeof window === "undefined") return initialParts;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return initialParts;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length ? parsed : initialParts;
  } catch {
    return initialParts;
  }
}
function saveStoredParts(parts: PartRecord[]) {
  if (typeof window !== "undefined") window.localStorage.setItem(STORAGE_KEY, JSON.stringify(parts));
}
function stampUpdated() { return new Date().toLocaleString(); }
function nextPartId(parts: PartRecord[]) {
  const nums = parts.map((p) => Number(p.id.replace(/[^0-9]/g, ""))).filter((n) => Number.isFinite(n));
  return `P-${String((nums.length ? Math.max(...nums) : 0) + 1).padStart(3, "0")}`;
}
function metricCompletion(part: PartRecord) { return Math.round(([part.symbol, part.footprint, part.step, part.linked].filter(Boolean).length / 4) * 100); }
function groupPins(pins: SymbolPin[]) { return { left: pins.filter((p) => p.side === "left"), right: pins.filter((p) => p.side === "right"), top: pins.filter((p) => p.side === "top"), bottom: pins.filter((p) => p.side === "bottom") }; }
function buildKiCadSymbolText(symbolName: string, reference: string, value: string, description: string, pins: SymbolPin[]) {
  const grouped = groupPins(pins);
  const lines: string[] = [];
  lines.push(`(kicad_symbol_lib (version 20211014) (generator ChatGPT)`);
  lines.push(`  (symbol "${symbolName}"`);
  lines.push(`    (property "Reference" "${reference}" (id 0) (at 0 8 0) (effects (font (size 1.27 1.27))))`);
  lines.push(`    (property "Value" "${value}" (id 1) (at 0 -8 0) (effects (font (size 1.27 1.27))))`);
  lines.push(`    (property "Description" "${description}" (id 4) (at 0 0 0) (effects (font (size 1.27 1.27)) hide))`);
  lines.push(`    (symbol "${symbolName}_0_1"`);
  lines.push(`      (rectangle (start -5 5) (end 5 -5) (stroke (width 0.254) (type default)) (fill (type none)))`);
  grouped.left.forEach((pin, i) => { const y = 3.81 - i * 2.54; lines.push(`      (pin ${pin.type} line (at -7.54 ${y} 0) (length 2.54) (name "${pin.name}" (effects (font (size 1.27 1.27)))) (number "${pin.number}" (effects (font (size 1.27 1.27)))))`); });
  grouped.right.forEach((pin, i) => { const y = 3.81 - i * 2.54; lines.push(`      (pin ${pin.type} line (at 7.54 ${y} 180) (length 2.54) (name "${pin.name}" (effects (font (size 1.27 1.27)))) (number "${pin.number}" (effects (font (size 1.27 1.27)))))`); });
  grouped.top.forEach((pin, i) => { const x = -2.54 + i * 2.54; lines.push(`      (pin ${pin.type} line (at ${x} 7.54 270) (length 2.54) (name "${pin.name}" (effects (font (size 1.27 1.27)))) (number "${pin.number}" (effects (font (size 1.27 1.27)))))`); });
  grouped.bottom.forEach((pin, i) => { const x = -2.54 + i * 2.54; lines.push(`      (pin ${pin.type} line (at ${x} -7.54 90) (length 2.54) (name "${pin.name}" (effects (font (size 1.27 1.27)))) (number "${pin.number}" (effects (font (size 1.27 1.27)))))`); });
  lines.push(`    )`); lines.push(`  )`); lines.push(`)`);
  return lines.join("\n");
}
function sideColor(side: PinSide) { return side === "left" ? "text-sky-400" : side === "right" ? "text-fuchsia-400" : side === "top" ? "text-emerald-400" : "text-amber-400"; }
function StatusBadge({ status }: { status: PartStatus }) { return <Badge className={`${statusStyles[status]} border-0 rounded-full px-3 py-1`}>{status}</Badge>; }
function BoolPill({ value, label }: { value: boolean; label: string }) { return <div className={`rounded-full px-2.5 py-1 text-xs font-medium ${value ? "bg-emerald-600/20 text-emerald-300" : "bg-slate-700 text-slate-300"}`}>{label}</div>; }

export default function PartPlatformShellLive() {
  const [active, setActive] = useState<ViewKey>("dashboard");
  const [collapsed, setCollapsed] = useState(false);
  const [parts, setParts] = useState<PartRecord[]>(loadStoredParts);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [selectedId, setSelectedId] = useState(loadStoredParts()[0]?.id ?? "");
  const [draft, setDraft] = useState<PartRecord | null>(loadStoredParts()[0] ?? null);
  const [rootPath, setRootPath] = useState("http://localhost:8000/");
  const [symbolName, setSymbolName] = useState("NEW_SYMBOL");
  const [reference, setReference] = useState("U");
  const [value, setValue] = useState("NEW_SYMBOL");
  const [description, setDescription] = useState("CUSTOM SYMBOL CREATED OUTSIDE KICAD");
  const [pins, setPins] = useState<SymbolPin[]>(defaultPins);
  const [selectedPinId, setSelectedPinId] = useState(defaultPins[0].id);

  const filteredParts = useMemo(() => parts.filter((part) => {
    const matchesQuery = [part.id, part.name, part.mpn, part.category, part.notes].join(" ").toLowerCase().includes(query.toLowerCase());
    const matchesStatus = statusFilter === "ALL" ? true : part.status === statusFilter;
    return matchesQuery && matchesStatus;
  }), [parts, query, statusFilter]);

  const selected = filteredParts.find((p) => p.id === selectedId) ?? parts.find((p) => p.id === selectedId) ?? parts[0];
  const selectedPin = pins.find((p) => p.id === selectedPinId) ?? pins[0];
  const grouped = useMemo(() => groupPins(pins), [pins]);
  const exportText = useMemo(() => buildKiCadSymbolText(symbolName, reference, value, description, pins), [symbolName, reference, value, description, pins]);

  useMemo(() => saveStoredParts(parts), [parts]);
  useMemo(() => { if (selected) setDraft({ ...selected }); }, [selectedId]);

  const stats = useMemo(() => ({
    approved: parts.filter((p) => p.status === "APPROVED" || p.status === "EXPORTED").length,
    verified: parts.filter((p) => p.status === "VERIFIED").length,
    linked: parts.filter((p) => p.linked).length,
    missingSymbol: parts.filter((p) => !p.symbol).length,
  }), [parts]);

  const openViewer = (page: string, file?: string, part?: string) => {
    const base = rootPath.endsWith("/") ? rootPath : `${rootPath}/`;
    const url = new URL(page, base);
    if (file) url.searchParams.set("file", file);
    if (part) url.searchParams.set("part", part);
    window.open(url.toString(), "_blank");
  };
  const updateDraft = <K extends keyof PartRecord>(key: K, value: PartRecord[K]) => setDraft((prev) => prev ? { ...prev, [key]: value } : prev);
  const saveDraft = () => { if (!draft) return; const updated = { ...draft, lastUpdated: stampUpdated() }; setParts((prev) => prev.map((p) => p.id === updated.id ? updated : p)); setDraft(updated); };
  const createPart = () => { const newPart: PartRecord = { id: nextPartId(parts), name: "NEW PART", mpn: "", category: "UNCATEGORIZED", symbol: false, footprint: false, step: false, linked: false, status: "NEW", notes: "", lastUpdated: stampUpdated(), symbolFile: "", footprintFile: "", stepFile: "" }; setParts((prev) => [newPart, ...prev]); setSelectedId(newPart.id); setDraft(newPart); };
  const deleteSelected = () => { if (!selected) return; const next = parts.filter((p) => p.id !== selected.id); setParts(next); setSelectedId(next[0]?.id ?? ""); };
  const exportJson = () => { const blob = new Blob([JSON.stringify(parts, null, 2)], { type: "application/json" }); const url = URL.createObjectURL(blob); const a = document.createElement("a"); a.href = url; a.download = "part_manager_records.json"; a.click(); URL.revokeObjectURL(url); };
  const importJson = (file: File) => { const reader = new FileReader(); reader.onload = () => { try { const parsed = JSON.parse(String(reader.result)); if (!Array.isArray(parsed)) throw new Error(); setParts(parsed); setSelectedId(parsed[0]?.id ?? ""); } catch { window.alert("IMPORT FAILED. JSON FORMAT WAS INVALID."); } }; reader.readAsText(file); };
  const updatePin = (id: string, patch: Partial<SymbolPin>) => setPins((prev) => prev.map((pin) => pin.id === id ? { ...pin, ...patch } : pin));
  const addPin = (side: PinSide) => { const id = String(Date.now()); const pin: SymbolPin = { id, number: String(pins.length + 1), name: `PIN_${pins.length + 1}`, side, type: "passive" }; setPins((prev) => [...prev, pin]); setSelectedPinId(id); };
  const removePin = (id: string) => { const next = pins.filter((p) => p.id !== id); setPins(next.length ? next : defaultPins); setSelectedPinId(next[0]?.id ?? defaultPins[0].id); };
  const exportSymbol = () => { const blob = new Blob([exportText], { type: "text/plain;charset=utf-8" }); const url = URL.createObjectURL(blob); const a = document.createElement("a"); a.href = url; a.download = `${symbolName || "symbol"}.kicad_sym`; a.click(); URL.revokeObjectURL(url); };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <div className="sticky top-0 z-20 border-b border-slate-800 bg-slate-950/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-4 md:px-6">
          <div className="flex items-center gap-3"><div className="rounded-2xl border border-slate-800 bg-slate-900 p-2"><AppWindow className="h-5 w-5 text-sky-400" /></div><div><div className="text-sm tracking-wide text-slate-400">LOCAL PART AUTHORING / VALIDATION WORKFLOW</div><div className="text-2xl font-semibold tracking-tight">UNIFIED PLATFORM SHELL</div></div></div>
          <div className="flex items-center gap-2"><Badge className="rounded-full border-0 bg-emerald-600/20 px-3 py-1 text-emerald-300">LIVE MODULES</Badge><Button variant="outline" onClick={() => setCollapsed((v) => !v)} className="rounded-2xl border-slate-700 bg-slate-900 text-slate-100 hover:bg-slate-800">{collapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}</Button></div>
        </div>
      </div>

      <div className="mx-auto grid max-w-7xl gap-6 px-4 py-6 md:px-6" style={{ gridTemplateColumns: collapsed ? "88px 1fr" : "300px 1fr" }}>
        <motion.div layout>
          <Card className="rounded-[28px] border-slate-800 bg-slate-900 shadow-2xl shadow-black/20">
            <CardHeader className={collapsed ? "px-3" : undefined}><CardTitle className={`flex items-center gap-2 ${collapsed ? "justify-center" : "justify-between"}`}>{!collapsed && <span>NAVIGATION</span>}<LayoutGrid className="h-4 w-4 text-slate-400" /></CardTitle></CardHeader>
            <CardContent className={`grid gap-3 ${collapsed ? "px-3" : undefined}`}>
              {[
                ["dashboard", <Boxes className="h-4 w-4" />, collapsed ? "D" : "DASHBOARD"],
                ["symbol", <FileCode2 className="h-4 w-4" />, collapsed ? "S" : "SYMBOL CREATOR"],
                ["footprint", <Package className="h-4 w-4" />, collapsed ? "F" : "FOOTPRINT VIEWER"],
                ["step", <Box className="h-4 w-4" />, collapsed ? "3D" : "STEP VIEWER"],
                ["settings", <Settings2 className="h-4 w-4" />, collapsed ? "CFG" : "SETTINGS"],
              ].map(([key, icon, title]) => (
                <button key={String(key)} onClick={() => setActive(key as ViewKey)} className={`flex w-full items-center gap-3 rounded-2xl border px-3 py-3 text-left transition ${active === key ? "border-sky-500/50 bg-slate-800 text-white" : "border-slate-800 bg-slate-950 text-slate-300 hover:border-slate-700 hover:bg-slate-900"}`}><div className="text-slate-400">{icon}</div><div className="text-sm font-medium tracking-wide">{title}</div></button>
              ))}
            </CardContent>
          </Card>
        </motion.div>

        <div className="grid gap-6">
          {active === "dashboard" && (
            <>
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
                {[ ["APPROVED / EXPORTED", stats.approved, <ShieldCheck className="h-8 w-8 text-emerald-400" />], ["VERIFIED", stats.verified, <CheckCircle2 className="h-8 w-8 text-sky-400" />], ["LINKED PARTS", stats.linked, <Link2 className="h-8 w-8 text-violet-400" />], ["MISSING SYMBOL", stats.missingSymbol, <Circle className="h-8 w-8 text-amber-400" />] ].map(([label, value, icon]) => (
                  <Card key={String(label)} className="rounded-3xl border-slate-800 bg-slate-900 shadow-xl shadow-black/20"><CardContent className="p-5 flex items-center justify-between"><div><div className="text-sm text-slate-400">{label}</div><div className="mt-1 text-3xl font-semibold">{value as number}</div></div>{icon as React.ReactNode}</CardContent></Card>
                ))}
              </div>
              <div className="grid gap-6 xl:grid-cols-[1.15fr_0.85fr]">
                <Card className="rounded-3xl border-slate-800 bg-slate-900 shadow-xl shadow-black/20">
                  <CardHeader className="pb-3"><div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between"><CardTitle className="text-xl">PART RECORDS</CardTitle><div className="flex flex-col gap-3 md:flex-row md:items-center"><div className="relative w-full md:w-80"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" /><Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="SEARCH NAME / MPN / NOTES" className="rounded-2xl border-slate-700 bg-slate-950 pl-9 text-slate-100 placeholder:text-slate-500" /></div><select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="h-10 rounded-2xl border border-slate-700 bg-slate-950 px-3 text-sm text-slate-100"><option value="ALL">ALL</option><option value="IN PROGRESS">ACTIVE</option><option value="VERIFIED">VERIFIED</option><option value="APPROVED">APPROVED</option></select></div></div></CardHeader>
                  <CardContent className="pt-0 space-y-3">
                    <div className="flex flex-wrap gap-2"><Button onClick={createPart} className="rounded-2xl bg-slate-100 text-slate-950 hover:bg-white"><Plus className="mr-2 h-4 w-4" />NEW PART</Button><label className="inline-flex cursor-pointer items-center rounded-2xl border border-slate-700 bg-slate-900 px-4 py-2 text-slate-100 hover:bg-slate-800"><Upload className="mr-2 h-4 w-4" />IMPORT JSON<input type="file" accept="application/json,.json" className="hidden" onChange={(e) => { const file = e.target.files?.[0]; if (file) importJson(file); }} /></label><Button onClick={exportJson} variant="outline" className="rounded-2xl border-slate-700 bg-slate-900 text-slate-100 hover:bg-slate-800"><Download className="mr-2 h-4 w-4" />EXPORT JSON</Button></div>
                    {filteredParts.map((part) => (<button key={part.id} onClick={() => setSelectedId(part.id)} className={`w-full rounded-3xl border p-4 text-left transition ${part.id === selected?.id ? "border-sky-500/60 bg-slate-800" : "border-slate-800 bg-slate-950 hover:border-slate-700 hover:bg-slate-900"}`}><div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between"><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><Badge variant="outline" className="rounded-full border-slate-700 bg-slate-900 text-slate-300">{part.id}</Badge><StatusBadge status={part.status} /><Badge variant="outline" className="rounded-full border-slate-700 bg-slate-900 text-slate-300">{part.category}</Badge></div><div className="mt-3 text-lg font-semibold tracking-tight">{part.name}</div><div className="text-sm text-slate-400 mt-1">{part.mpn}</div><div className="mt-3 flex flex-wrap gap-2"><BoolPill value={part.symbol} label="SYMBOL" /><BoolPill value={part.footprint} label="FOOTPRINT" /><BoolPill value={part.step} label="STEP" /><BoolPill value={part.linked} label="LINKED" /></div></div><div className="w-full lg:w-44 text-xs text-slate-400">COMPLETION {metricCompletion(part)}%</div></div></button>))}
                  </CardContent>
                </Card>
                <Card className="rounded-3xl border-slate-800 bg-slate-900 shadow-xl shadow-black/20">
                  <CardHeader><div className="flex items-center justify-between gap-3"><CardTitle className="text-xl">PART DETAIL</CardTitle>{selected && <StatusBadge status={selected.status} />}</div></CardHeader>
                  <CardContent className="space-y-4 pt-0">
                    {selected && draft && <>
                      <div className="rounded-3xl border border-slate-800 bg-slate-950 p-4"><div className="text-2xl font-semibold tracking-tight">{selected.name}</div><div className="text-sm text-slate-400 mt-1">{selected.mpn}</div><div className="mt-4 grid grid-cols-2 gap-3"><div className="rounded-2xl bg-slate-900 p-3 border border-slate-800"><div className="text-xs text-slate-400">SYMBOL FILE</div><div className="mt-2 text-xs text-slate-500 break-all">{selected.symbolFile || "NO FILE"}</div></div><div className="rounded-2xl bg-slate-900 p-3 border border-slate-800"><div className="text-xs text-slate-400">FOOTPRINT FILE</div><div className="mt-2 text-xs text-slate-500 break-all">{selected.footprintFile || "NO FILE"}</div></div><div className="rounded-2xl bg-slate-900 p-3 border border-slate-800"><div className="text-xs text-slate-400">STEP FILE</div><div className="mt-2 text-xs text-slate-500 break-all">{selected.stepFile || "NO FILE"}</div></div><div className="rounded-2xl bg-slate-900 p-3 border border-slate-800"><div className="text-xs text-slate-400">UPDATED</div><div className="mt-2 text-xs text-slate-500 break-all">{selected.lastUpdated}</div></div></div></div>
                      <div className="grid gap-3 md:grid-cols-2"><Button onClick={() => setActive("symbol")} variant="outline" className="rounded-2xl border-slate-700 bg-slate-950 text-slate-100 hover:bg-slate-800 justify-start"><FileCode2 className="mr-2 h-4 w-4" />OPEN SYMBOL CREATOR</Button><Button onClick={() => openViewer("kicad_footprint_viewer_linked.html", selected.footprintFile, selected.name)} variant="outline" className="rounded-2xl border-slate-700 bg-slate-950 text-slate-100 hover:bg-slate-800 justify-start"><Package className="mr-2 h-4 w-4" />OPEN FOOTPRINT VIEWER</Button><Button onClick={() => openViewer("step_viewer_linked.html", selected.stepFile, selected.name)} variant="outline" className="rounded-2xl border-slate-700 bg-slate-950 text-slate-100 hover:bg-slate-800 justify-start"><Box className="mr-2 h-4 w-4" />OPEN STEP VIEWER</Button><Button onClick={() => updateDraft("linked", Boolean(draft.symbolFile && draft.footprintFile && draft.stepFile))} variant="outline" className="rounded-2xl border-slate-700 bg-slate-950 text-slate-100 hover:bg-slate-800 justify-start"><Link2 className="mr-2 h-4 w-4" />LINK ASSETS</Button></div>
                      <div className="rounded-3xl border border-slate-800 bg-slate-950 p-4 space-y-4"><div className="flex items-center justify-between gap-3"><div className="text-sm font-medium">EDIT RECORD</div><div className="flex gap-2"><Button onClick={saveDraft} size="sm" className="rounded-xl bg-emerald-600 text-white hover:bg-emerald-500"><Save className="mr-2 h-4 w-4" />SAVE</Button><Button onClick={deleteSelected} size="sm" variant="outline" className="rounded-xl border-slate-700 bg-slate-900 text-slate-100 hover:bg-slate-800"><Trash2 className="mr-2 h-4 w-4" />DELETE</Button></div></div><div className="grid gap-3 md:grid-cols-2"><Input value={draft.name} onChange={(e) => updateDraft("name", e.target.value)} className="rounded-2xl border-slate-700 bg-slate-900 text-slate-100" /><Input value={draft.mpn} onChange={(e) => updateDraft("mpn", e.target.value)} className="rounded-2xl border-slate-700 bg-slate-900 text-slate-100" /><Input value={draft.category} onChange={(e) => updateDraft("category", e.target.value)} className="rounded-2xl border-slate-700 bg-slate-900 text-slate-100" /><select value={draft.status} onChange={(e) => updateDraft("status", e.target.value as PartStatus)} className="h-10 rounded-2xl border border-slate-700 bg-slate-900 px-3 text-sm text-slate-100">{statusOrder.map((s) => <option key={s} value={s}>{s}</option>)}</select></div><div className="grid gap-3"><Input value={draft.symbolFile ?? ""} onChange={(e) => updateDraft("symbolFile", e.target.value)} placeholder="SYMBOL FILE" className="rounded-2xl border-slate-700 bg-slate-900 text-slate-100" /><Input value={draft.footprintFile ?? ""} onChange={(e) => updateDraft("footprintFile", e.target.value)} placeholder="FOOTPRINT FILE" className="rounded-2xl border-slate-700 bg-slate-900 text-slate-100" /><Input value={draft.stepFile ?? ""} onChange={(e) => updateDraft("stepFile", e.target.value)} placeholder="STEP FILE" className="rounded-2xl border-slate-700 bg-slate-900 text-slate-100" /></div><Textarea value={draft.notes} onChange={(e) => updateDraft("notes", e.target.value)} className="min-h-28 rounded-2xl border-slate-700 bg-slate-900 text-slate-100" /></div>
                    </>}
                  </CardContent>
                </Card>
              </div>
            </>
          )}

          {active === "symbol" && (
            <div className="grid gap-6 xl:grid-cols-[0.95fr_1.1fr_0.95fr]">
              <Card className="rounded-3xl border-slate-800 bg-slate-900 shadow-xl shadow-black/20"><CardHeader><CardTitle>SYMBOL INFO</CardTitle></CardHeader><CardContent className="space-y-4"><Input value={symbolName} onChange={(e) => { setSymbolName(e.target.value); setValue(e.target.value); }} className="rounded-2xl border-slate-700 bg-slate-950 text-slate-100" /><div className="grid gap-4 md:grid-cols-2 xl:grid-cols-1"><Input value={reference} onChange={(e) => setReference(e.target.value)} className="rounded-2xl border-slate-700 bg-slate-950 text-slate-100" /><Input value={value} onChange={(e) => setValue(e.target.value)} className="rounded-2xl border-slate-700 bg-slate-950 text-slate-100" /></div><Textarea value={description} onChange={(e) => setDescription(e.target.value)} className="min-h-24 rounded-2xl border-slate-700 bg-slate-950 text-slate-100" /><div className="grid gap-3"><Button onClick={() => addPin("left")} variant="outline" className="rounded-2xl border-slate-700 bg-slate-950 justify-start hover:bg-slate-800">ADD LEFT PIN</Button><Button onClick={() => addPin("right")} variant="outline" className="rounded-2xl border-slate-700 bg-slate-950 justify-start hover:bg-slate-800">ADD RIGHT PIN</Button><Button onClick={() => addPin("top")} variant="outline" className="rounded-2xl border-slate-700 bg-slate-950 justify-start hover:bg-slate-800">ADD TOP PIN</Button><Button onClick={() => addPin("bottom")} variant="outline" className="rounded-2xl border-slate-700 bg-slate-950 justify-start hover:bg-slate-800">ADD BOTTOM PIN</Button><Button onClick={exportSymbol} className="rounded-2xl bg-slate-100 text-slate-950 hover:bg-white"><Download className="mr-2 h-4 w-4" />EXPORT .KICAD_SYM</Button></div></CardContent></Card>
              <Card className="rounded-3xl border-slate-800 bg-slate-900 shadow-xl shadow-black/20"><CardHeader><CardTitle>LIVE SYMBOL PREVIEW</CardTitle></CardHeader><CardContent><div className="rounded-3xl border border-slate-800 bg-slate-950 p-4 h-[680px] flex items-center justify-center overflow-hidden"><svg viewBox="0 0 800 800" className="h-full w-full"><rect x="280" y="220" width="240" height="360" fill="none" stroke="#d1d5db" strokeWidth="4" rx="12" /><text x="400" y="205" textAnchor="middle" fill="#39ff14" fontSize="22">{reference}</text><text x="400" y="605" textAnchor="middle" fill="#39ff14" fontSize="22">{value}</text>{grouped.left.map((pin, i) => { const y = 270 + i * 48; return <g key={pin.id} onClick={() => setSelectedPinId(pin.id)}><line x1="180" y1={y} x2="280" y2={y} stroke={selectedPinId === pin.id ? "#f8fafc" : "#38bdf8"} strokeWidth="4" /><text x="170" y={y + 6} textAnchor="end" fill="#e5e7eb" fontSize="18">{pin.name}</text><text x="292" y={y - 10} textAnchor="start" fill="#94a3b8" fontSize="15">{pin.number}</text></g>; })}{grouped.right.map((pin, i) => { const y = 270 + i * 48; return <g key={pin.id} onClick={() => setSelectedPinId(pin.id)}><line x1="520" y1={y} x2="620" y2={y} stroke={selectedPinId === pin.id ? "#f8fafc" : "#d946ef"} strokeWidth="4" /><text x="630" y={y + 6} textAnchor="start" fill="#e5e7eb" fontSize="18">{pin.name}</text><text x="508" y={y - 10} textAnchor="end" fill="#94a3b8" fontSize="15">{pin.number}</text></g>; })}</svg></div></CardContent></Card>
              <Card className="rounded-3xl border-slate-800 bg-slate-900 shadow-xl shadow-black/20"><CardHeader><CardTitle>PIN EDITOR / EXPORT</CardTitle></CardHeader><CardContent className="space-y-4">{selectedPin && <><Input value={selectedPin.name} onChange={(e) => updatePin(selectedPin.id, { name: e.target.value })} className="rounded-2xl border-slate-700 bg-slate-950 text-slate-100" /><Input value={selectedPin.number} onChange={(e) => updatePin(selectedPin.id, { number: e.target.value })} className="rounded-2xl border-slate-700 bg-slate-950 text-slate-100" /><select value={selectedPin.side} onChange={(e) => updatePin(selectedPin.id, { side: e.target.value as PinSide })} className="h-10 rounded-2xl border border-slate-700 bg-slate-950 px-3 text-sm text-slate-100"><option value="left">LEFT</option><option value="right">RIGHT</option><option value="top">TOP</option><option value="bottom">BOTTOM</option></select><select value={selectedPin.type} onChange={(e) => updatePin(selectedPin.id, { type: e.target.value as ElectricalType })} className="h-10 rounded-2xl border border-slate-700 bg-slate-950 px-3 text-sm text-slate-100">{typeOptions.map((t) => <option key={t} value={t}>{t.toUpperCase()}</option>)}</select><Button onClick={() => removePin(selectedPin.id)} variant="outline" className="w-full rounded-2xl border-red-900/50 bg-red-950/20 text-red-300 hover:bg-red-950/40"><Trash2 className="mr-2 h-4 w-4" />REMOVE PIN</Button></>}<div className="rounded-2xl border border-slate-800 bg-slate-950 p-3 max-h-[280px] overflow-auto text-xs text-slate-300 whitespace-pre-wrap font-mono leading-5">{exportText}</div></CardContent></Card>
            </div>
          )}

          {active === "footprint" && (
            <Card className="rounded-[28px] border-slate-800 bg-slate-900 shadow-2xl shadow-black/20 h-[780px]"><CardHeader><CardTitle>FOOTPRINT VIEWER</CardTitle></CardHeader><CardContent className="h-[700px]"><iframe title="Footprint Viewer" src={selected?.footprintFile ? `${rootPath}kicad_footprint_viewer_linked.html?file=${encodeURIComponent(selected.footprintFile)}&part=${encodeURIComponent(selected.name)}` : `${rootPath}kicad_footprint_viewer_linked.html`} className="h-full w-full rounded-2xl border border-slate-800 bg-slate-950" /></CardContent></Card>
          )}

          {active === "step" && (
            <Card className="rounded-[28px] border-slate-800 bg-slate-900 shadow-2xl shadow-black/20 h-[780px]"><CardHeader><CardTitle>STEP VIEWER</CardTitle></CardHeader><CardContent className="h-[700px]"><iframe title="STEP Viewer" src={selected?.stepFile ? `${rootPath}step_viewer_linked.html?file=${encodeURIComponent(selected.stepFile)}&part=${encodeURIComponent(selected.name)}` : `${rootPath}step_viewer_linked.html`} className="h-full w-full rounded-2xl border border-slate-800 bg-slate-950" /></CardContent></Card>
          )}

          {active === "settings" && (
            <div className="grid h-[780px] gap-6 xl:grid-cols-[0.9fr_1.1fr]">
              <Card className="rounded-[28px] border-slate-800 bg-slate-900 shadow-2xl shadow-black/30"><CardHeader><CardTitle>PLATFORM SETTINGS</CardTitle></CardHeader><CardContent className="space-y-5"><div className="space-y-2"><div className="text-xs tracking-wide text-slate-400">LOCAL ROOT URL / SERVER PATH</div><Input value={rootPath} onChange={(e) => setRootPath(e.target.value)} className="rounded-2xl border-slate-700 bg-slate-900 text-slate-100" /></div><div className="rounded-2xl border border-slate-800 bg-slate-900 p-4 text-sm text-slate-300">POINT THIS TO THE FOLDER YOU SERVE WITH PYTHON HTTP SERVER. EXAMPLE: HTTP://LOCALHOST:8000/</div></CardContent></Card>
              <Card className="rounded-[28px] border-slate-800 bg-slate-900 shadow-2xl shadow-black/30"><CardHeader><CardTitle>MODULE STATUS</CardTitle></CardHeader><CardContent className="grid gap-3">{["DASHBOARD LIVE", "SYMBOL CREATOR LIVE", "FOOTPRINT VIEWER EMBEDDED", "STEP VIEWER EMBEDDED"].map((line) => <div key={line} className="rounded-2xl border border-slate-800 bg-slate-900 px-4 py-4 text-sm text-slate-300">{line}</div>)}</CardContent></Card>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
