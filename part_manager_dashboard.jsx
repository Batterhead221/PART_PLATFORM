import React, { useEffect, useMemo, useState } from "react";
import { Search, Package, Box, FileCode2, CheckCircle2, Circle, Clock3, Link2, FolderOpen, Filter, Plus, FileWarning, ShieldCheck, Save, Trash2, Download, Upload } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import { motion } from "framer-motion";

type PartStatus =
  | "NEW"
  | "IN PROGRESS"
  | "CHECKED"
  | "LINKED"
  | "VERIFIED"
  | "APPROVED"
  | "EXPORTED";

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

const STORAGE_KEY = "PART_MANAGER_RECORDS_V1";

const initialParts: PartRecord[] = [
  {
    id: "P-001",
    name: "AMS1117-3.3",
    mpn: "AMS1117-3.3",
    category: "REGULATOR",
    symbol: true,
    footprint: true,
    step: false,
    linked: false,
    status: "CHECKED",
    notes: "FOOTPRINT REVIEWED. NEED STEP OR ALT PACKAGE MODEL.",
    lastUpdated: "TODAY",
    footprintFile: "SOT-223_REGULATOR.kicad_mod",
  },
  {
    id: "P-002",
    name: "USBLC6-2SC6",
    mpn: "USBLC6-2SC6",
    category: "ESD",
    symbol: true,
    footprint: true,
    step: true,
    linked: true,
    status: "VERIFIED",
    notes: "PINOUT MATCHED. 3D ORIENTATION CHECKED.",
    lastUpdated: "TODAY",
    symbolFile: "USBLC6-2SC6.kicad_sym",
    footprintFile: "SOT23-6_ESD.kicad_mod",
    stepFile: "USBLC6-2SC6.step",
  },
  {
    id: "P-003",
    name: "W25Q32 FLASH",
    mpn: "AT25SF321B-SSHB-T",
    category: "MEMORY",
    symbol: false,
    footprint: true,
    step: false,
    linked: false,
    status: "IN PROGRESS",
    notes: "STOCKED REPLACEMENT PART. SYMBOL NOT BUILT YET.",
    lastUpdated: "YESTERDAY",
    footprintFile: "SOIC8_FLASH.kicad_mod",
  },
  {
    id: "P-004",
    name: "SOT23-3 TVS",
    mpn: "SM24CANB-02HTG",
    category: "PROTECTION",
    symbol: true,
    footprint: true,
    step: true,
    linked: true,
    status: "APPROVED",
    notes: "READY FOR EXPORT TO APPROVED LIBRARY.",
    lastUpdated: "2 DAYS AGO",
    symbolFile: "SM24CANB-02HTG.kicad_sym",
    footprintFile: "SOT23-3_TVS.kicad_mod",
    stepFile: "SOT23-3_GENERIC.step",
  },
  {
    id: "P-005",
    name: "ARDUINO PRO MINI HEADER",
    mpn: "CUSTOM-HEADER-34P",
    category: "MODULE",
    symbol: false,
    footprint: true,
    step: true,
    linked: false,
    status: "NEW",
    notes: "FOOTPRINT IMPORTED. NEED SYMBOL DECISION.",
    lastUpdated: "TODAY",
    footprintFile: "Arduino_Pro_Mini_All_Pins.kicad_mod",
    stepFile: "Arduino_Pro_Mini.step",
  },
];

function loadStoredParts(): PartRecord[] {
  if (typeof window === "undefined") return initialParts;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return initialParts;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || !parsed.length) return initialParts;
    return parsed;
  } catch {
    return initialParts;
  }
}

function saveStoredParts(parts: PartRecord[]) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(parts));
}

function stampUpdated() {
  return new Date().toLocaleString();
}

function nextPartId(parts: PartRecord[]) {
  const nums = parts
    .map((p) => Number(p.id.replace(/[^0-9]/g, "")))
    .filter((n) => Number.isFinite(n));
  const next = (nums.length ? Math.max(...nums) : 0) + 1;
  return `P-${String(next).padStart(3, "0")}`;
}

const statusOrder: PartStatus[] = [
  "NEW",
  "IN PROGRESS",
  "CHECKED",
  "LINKED",
  "VERIFIED",
  "APPROVED",
  "EXPORTED",
];

const statusStyles: Record<PartStatus, string> = {
  NEW: "bg-slate-700 text-slate-100",
  "IN PROGRESS": "bg-amber-600 text-white",
  CHECKED: "bg-sky-600 text-white",
  LINKED: "bg-violet-600 text-white",
  VERIFIED: "bg-emerald-600 text-white",
  APPROVED: "bg-green-700 text-white",
  EXPORTED: "bg-zinc-800 text-white",
};

function metricCompletion(part: PartRecord) {
  const checks = [part.symbol, part.footprint, part.step, part.linked];
  return Math.round((checks.filter(Boolean).length / checks.length) * 100);
}

function StatusBadge({ status }: { status: PartStatus }) {
  return <Badge className={`${statusStyles[status]} border-0 rounded-full px-3 py-1`}>{status}</Badge>;
}

function BoolPill({ value, label }: { value: boolean; label: string }) {
  return (
    <div className={`rounded-full px-2.5 py-1 text-xs font-medium ${value ? "bg-emerald-600/20 text-emerald-300" : "bg-slate-700 text-slate-300"}`}>
      {label}
    </div>
  );
}

export default function PartManagerDashboard() {
  const [parts, setParts] = useState<PartRecord[]>(loadStoredParts);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [selectedId, setSelectedId] = useState(loadStoredParts()[1]?.id ?? loadStoredParts()[0]?.id ?? "");
  const [draft, setDraft] = useState<PartRecord | null>(null);

  const filteredParts = useMemo(() => {
    return parts.filter((part) => {
      const matchesQuery = [part.id, part.name, part.mpn, part.category, part.notes]
        .join(" ")
        .toLowerCase()
        .includes(query.toLowerCase());
      const matchesStatus = statusFilter === "ALL" ? true : part.status === statusFilter;
      return matchesQuery && matchesStatus;
    });
  }, [parts, query, statusFilter]);

  const selected = filteredParts.find((p) => p.id === selectedId) ?? parts.find((p) => p.id === selectedId) ?? filteredParts[0] ?? parts[0];

  useEffect(() => {
    saveStoredParts(parts);
  }, [parts]);

  useEffect(() => {
    if (selected) setDraft({ ...selected });
  }, [selected]);

  const stats = useMemo(() => {
    const approved = parts.filter((p) => p.status === "APPROVED" || p.status === "EXPORTED").length;
    const verified = parts.filter((p) => p.status === "VERIFIED").length;
    const linked = parts.filter((p) => p.linked).length;
    const missingSymbol = parts.filter((p) => !p.symbol).length;
    return { approved, verified, linked, missingSymbol };
  }, [parts]);

  const updateDraft = <K extends keyof PartRecord>(key: K, value: PartRecord[K]) => {
    setDraft((prev) => (prev ? { ...prev, [key]: value } : prev));
  };

  const saveDraft = () => {
    if (!draft) return;
    const updated = { ...draft, lastUpdated: stampUpdated() };
    setParts((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
    setDraft(updated);
  };

  const createPart = () => {
    setParts((prev) => {
      const newPart: PartRecord = {
        id: nextPartId(prev),
        name: "NEW PART",
        mpn: "",
        category: "UNCATEGORIZED",
        symbol: false,
        footprint: false,
        step: false,
        linked: false,
        status: "NEW",
        notes: "",
        lastUpdated: stampUpdated(),
        symbolFile: "",
        footprintFile: "",
        stepFile: "",
      };
      const next = [newPart, ...prev];
      setSelectedId(newPart.id);
      setDraft(newPart);
      return next;
    });
  };

  const deleteSelected = () => {
    if (!selected) return;
    setParts((prev) => {
      const next = prev.filter((p) => p.id !== selected.id);
      setSelectedId(next[0]?.id ?? "");
      return next;
    });
  };

  const exportJson = () => {
    const blob = new Blob([JSON.stringify(parts, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "part_manager_records.json";
    a.click();
    URL.revokeObjectURL(url);
  };

  const importJson = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (!Array.isArray(parsed)) throw new Error("INVALID JSON");
        const cleaned: PartRecord[] = parsed.map((item, index) => ({
          id: String(item.id ?? `P-${String(index + 1).padStart(3, "0")}`),
          name: String(item.name ?? "NEW PART"),
          mpn: String(item.mpn ?? ""),
          category: String(item.category ?? "UNCATEGORIZED"),
          symbol: Boolean(item.symbol),
          footprint: Boolean(item.footprint),
          step: Boolean(item.step),
          linked: Boolean(item.linked),
          status: statusOrder.includes(item.status) ? item.status : "NEW",
          notes: String(item.notes ?? ""),
          lastUpdated: String(item.lastUpdated ?? stampUpdated()),
          symbolFile: item.symbolFile ? String(item.symbolFile) : "",
          footprintFile: item.footprintFile ? String(item.footprintFile) : "",
          stepFile: item.stepFile ? String(item.stepFile) : "",
        }));
        setParts(cleaned);
        setSelectedId(cleaned[0]?.id ?? "");
      } catch {
        window.alert("IMPORT FAILED. JSON FORMAT WAS INVALID.");
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <div className="border-b border-slate-800 bg-slate-950/90 backdrop-blur sticky top-0 z-20">
        <div className="mx-auto max-w-7xl px-4 py-4 md:px-6">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <div className="flex items-center gap-2 text-slate-400 text-sm">
                <Package className="h-4 w-4" />
                PART PLATFORM / LOCAL APPROVAL WORKFLOW
              </div>
              <h1 className="text-2xl md:text-3xl font-semibold tracking-tight mt-1">PART MANAGER DASHBOARD</h1>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button onClick={createPart} className="rounded-2xl bg-slate-100 text-slate-950 hover:bg-white">
                <Plus className="mr-2 h-4 w-4" />
                NEW PART
              </Button>
              <label className="inline-flex cursor-pointer items-center rounded-2xl border border-slate-700 bg-slate-900 px-4 py-2 text-slate-100 hover:bg-slate-800">
                <Upload className="mr-2 h-4 w-4" />
                IMPORT JSON
                <input
                  type="file"
                  accept="application/json,.json"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) importJson(file);
                  }}
                />
              </label>
              <Button onClick={exportJson} variant="outline" className="rounded-2xl border-slate-700 bg-slate-900 text-slate-100 hover:bg-slate-800">
                <Download className="mr-2 h-4 w-4" />
                EXPORT JSON
              </Button>
            </div>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-6 md:px-6">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="grid gap-4 md:grid-cols-2 xl:grid-cols-4"
        >
          <Card className="rounded-3xl border-slate-800 bg-slate-900 shadow-xl shadow-black/20">
            <CardContent className="p-5 flex items-center justify-between">
              <div>
                <div className="text-sm text-slate-400">APPROVED / EXPORTED</div>
                <div className="mt-1 text-3xl font-semibold">{stats.approved}</div>
              </div>
              <ShieldCheck className="h-8 w-8 text-emerald-400" />
            </CardContent>
          </Card>
          <Card className="rounded-3xl border-slate-800 bg-slate-900 shadow-xl shadow-black/20">
            <CardContent className="p-5 flex items-center justify-between">
              <div>
                <div className="text-sm text-slate-400">VERIFIED</div>
                <div className="mt-1 text-3xl font-semibold">{stats.verified}</div>
              </div>
              <CheckCircle2 className="h-8 w-8 text-sky-400" />
            </CardContent>
          </Card>
          <Card className="rounded-3xl border-slate-800 bg-slate-900 shadow-xl shadow-black/20">
            <CardContent className="p-5 flex items-center justify-between">
              <div>
                <div className="text-sm text-slate-400">LINKED PARTS</div>
                <div className="mt-1 text-3xl font-semibold">{stats.linked}</div>
              </div>
              <Link2 className="h-8 w-8 text-violet-400" />
            </CardContent>
          </Card>
          <Card className="rounded-3xl border-slate-800 bg-slate-900 shadow-xl shadow-black/20">
            <CardContent className="p-5 flex items-center justify-between">
              <div>
                <div className="text-sm text-slate-400">MISSING SYMBOL</div>
                <div className="mt-1 text-3xl font-semibold">{stats.missingSymbol}</div>
              </div>
              <FileWarning className="h-8 w-8 text-amber-400" />
            </CardContent>
          </Card>
        </motion.div>

        <div className="mt-6 grid gap-6 xl:grid-cols-[1.15fr_0.85fr]">
          <Card className="rounded-3xl border-slate-800 bg-slate-900 shadow-xl shadow-black/20">
            <CardHeader className="pb-3">
              <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
                <CardTitle className="text-xl">PART RECORDS</CardTitle>
                <div className="flex flex-col gap-3 md:flex-row md:items-center">
                  <div className="relative w-full md:w-80">
                    <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                    <Input
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder="SEARCH NAME / MPN / NOTES"
                      className="rounded-2xl border-slate-700 bg-slate-950 pl-9 text-slate-100 placeholder:text-slate-500"
                    />
                  </div>
                  <div className="flex items-center gap-2 text-slate-400">
                    <Filter className="h-4 w-4" />
                    <Tabs value={statusFilter} onValueChange={setStatusFilter}>
                      <TabsList className="rounded-2xl bg-slate-950 border border-slate-800 h-auto p-1 flex-wrap justify-start">
                        <TabsTrigger value="ALL" className="rounded-xl data-[state=active]:bg-slate-800">ALL</TabsTrigger>
                        <TabsTrigger value="IN PROGRESS" className="rounded-xl data-[state=active]:bg-slate-800">ACTIVE</TabsTrigger>
                        <TabsTrigger value="VERIFIED" className="rounded-xl data-[state=active]:bg-slate-800">VERIFIED</TabsTrigger>
                        <TabsTrigger value="APPROVED" className="rounded-xl data-[state=active]:bg-slate-800">APPROVED</TabsTrigger>
                      </TabsList>
                    </Tabs>
                  </div>
                </div>
              </div>
            </CardHeader>
            <CardContent className="pt-0">
              <div className="grid gap-3">
                {filteredParts.map((part) => {
                  const selectedRow = part.id === selected?.id;
                  return (
                    <motion.button
                      whileHover={{ y: -1 }}
                      key={part.id}
                      onClick={() => setSelectedId(part.id)}
                      className={`w-full rounded-3xl border p-4 text-left transition ${
                        selectedRow
                          ? "border-sky-500/60 bg-slate-800 shadow-lg shadow-sky-950/20"
                          : "border-slate-800 bg-slate-950 hover:border-slate-700 hover:bg-slate-900"
                      }`}
                    >
                      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <Badge variant="outline" className="rounded-full border-slate-700 bg-slate-900 text-slate-300">{part.id}</Badge>
                            <StatusBadge status={part.status} />
                            <Badge variant="outline" className="rounded-full border-slate-700 bg-slate-900 text-slate-300">{part.category}</Badge>
                          </div>
                          <div className="mt-3 text-lg font-semibold tracking-tight">{part.name}</div>
                          <div className="text-sm text-slate-400 mt-1">{part.mpn}</div>
                          <div className="mt-3 flex flex-wrap gap-2">
                            <BoolPill value={part.symbol} label="SYMBOL" />
                            <BoolPill value={part.footprint} label="FOOTPRINT" />
                            <BoolPill value={part.step} label="STEP" />
                            <BoolPill value={part.linked} label="LINKED" />
                          </div>
                        </div>
                        <div className="w-full lg:w-52">
                          <div className="flex items-center justify-between text-xs text-slate-400 mb-2">
                            <span>COMPLETION</span>
                            <span>{metricCompletion(part)}%</span>
                          </div>
                          <Progress value={metricCompletion(part)} className="h-2 rounded-full bg-slate-800" />
                          <div className="mt-3 text-xs text-slate-500">UPDATED {part.lastUpdated}</div>
                        </div>
                      </div>
                    </motion.button>
                  );
                })}
              </div>
            </CardContent>
          </Card>

          <div className="grid gap-6">
            <Card className="rounded-3xl border-slate-800 bg-slate-900 shadow-xl shadow-black/20">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <CardTitle className="text-xl">PART DETAIL</CardTitle>
                    <div className="text-sm text-slate-400 mt-1">SELECTED RECORD / VALIDATION SNAPSHOT</div>
                  </div>
                  <StatusBadge status={selected.status} />
                </div>
              </CardHeader>
              <CardContent className="space-y-5 pt-0">
                <div className="rounded-3xl border border-slate-800 bg-slate-950 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="text-2xl font-semibold tracking-tight">{selected.name}</div>
                      <div className="text-sm text-slate-400 mt-1">{selected.mpn}</div>
                    </div>
                    <Badge variant="outline" className="rounded-full border-slate-700 bg-slate-900 text-slate-300">{selected.category}</Badge>
                  </div>

                  <div className="mt-4 grid grid-cols-2 gap-3">
                    <div className="rounded-2xl bg-slate-900 p-3 border border-slate-800">
                      <div className="text-xs text-slate-400">SYMBOL</div>
                      <div className="mt-2 flex items-center gap-2 text-sm">
                        <FileCode2 className="h-4 w-4 text-sky-400" />
                        {selected.symbol ? "ATTACHED" : "MISSING"}
                      </div>
                      <div className="mt-2 text-xs text-slate-500 break-all">{selected.symbolFile || "NO FILE"}</div>
                    </div>
                    <div className="rounded-2xl bg-slate-900 p-3 border border-slate-800">
                      <div className="text-xs text-slate-400">FOOTPRINT</div>
                      <div className="mt-2 flex items-center gap-2 text-sm">
                        <Package className="h-4 w-4 text-fuchsia-400" />
                        {selected.footprint ? "ATTACHED" : "MISSING"}
                      </div>
                      <div className="mt-2 text-xs text-slate-500 break-all">{selected.footprintFile || "NO FILE"}</div>
                    </div>
                    <div className="rounded-2xl bg-slate-900 p-3 border border-slate-800">
                      <div className="text-xs text-slate-400">3D MODEL</div>
                      <div className="mt-2 flex items-center gap-2 text-sm">
                        <Box className="h-4 w-4 text-cyan-400" />
                        {selected.step ? "ATTACHED" : "MISSING"}
                      </div>
                      <div className="mt-2 text-xs text-slate-500 break-all">{selected.stepFile || "NO FILE"}</div>
                    </div>
                    <div className="rounded-2xl bg-slate-900 p-3 border border-slate-800">
                      <div className="text-xs text-slate-400">LINK STATUS</div>
                      <div className="mt-2 flex items-center gap-2 text-sm">
                        <Link2 className="h-4 w-4 text-violet-400" />
                        {selected.linked ? "LINKED" : "NOT LINKED"}
                      </div>
                      <div className="mt-2 text-xs text-slate-500 break-all">{selected.linked ? "READY TO VALIDATE" : "LINK ASSETS FIRST"}</div>
                    </div>
                  </div>
                </div>

                <div className="grid gap-3 md:grid-cols-2">
                  <Button
                    onClick={() => {
                      if (!selected.symbolFile) {
                        window.alert("NO SYMBOL FILE ATTACHED TO THIS RECORD YET.");
                        return;
                      }
                      const url = `symbol_creator.html?file=${encodeURIComponent(selected.symbolFile)}&part=${encodeURIComponent(selected.name)}`;
                      window.open(url, "_blank");
                    }}
                    variant="outline"
                    className="rounded-2xl border-slate-700 bg-slate-950 text-slate-100 hover:bg-slate-800 justify-start"
                  >
                    <FileCode2 className="mr-2 h-4 w-4" />
                    OPEN SYMBOL CREATOR
                  </Button>
                  <Button
                    onClick={() => {
                      if (!selected.footprintFile) {
                        window.alert("NO FOOTPRINT FILE ATTACHED TO THIS RECORD YET.");
                        return;
                      }
                      const url = `kicad_footprint_viewer_linked.html?file=${encodeURIComponent(selected.footprintFile)}&part=${encodeURIComponent(selected.name)}`;
                      window.open(url, "_blank");
                    }}
                    variant="outline"
                    className="rounded-2xl border-slate-700 bg-slate-950 text-slate-100 hover:bg-slate-800 justify-start"
                  >
                    <Package className="mr-2 h-4 w-4" />
                    OPEN FOOTPRINT VIEWER
                  </Button>
                  <Button
                    onClick={() => {
                      if (!selected.stepFile) {
                        window.alert("NO STEP FILE ATTACHED TO THIS RECORD YET.");
                        return;
                      }
                      const url = `step_viewer_linked.html?file=${encodeURIComponent(selected.stepFile)}&part=${encodeURIComponent(selected.name)}`;
                      window.open(url, "_blank");
                    }}
                    variant="outline"
                    className="rounded-2xl border-slate-700 bg-slate-950 text-slate-100 hover:bg-slate-800 justify-start"
                  >
                    <Box className="mr-2 h-4 w-4" />
                    OPEN STEP VIEWER
                  </Button>
                  <Button
                    onClick={() => {
                      if (!draft) return;
                      const autoLinked = Boolean(draft.symbolFile && draft.footprintFile && draft.stepFile);
                      updateDraft("linked", autoLinked);
                      window.alert(autoLinked ? "ASSETS MARKED LINKED. ALL THREE FILE REFERENCES ARE PRESENT." : "LINK NOT COMPLETE YET. YOU STILL NEED SYMBOL, FOOTPRINT, AND STEP FILE REFERENCES.");
                    }}
                    variant="outline"
                    className="rounded-2xl border-slate-700 bg-slate-950 text-slate-100 hover:bg-slate-800 justify-start"
                  >
                    <Link2 className="mr-2 h-4 w-4" />
                    LINK ASSETS
                  </Button>
                </div>

                <div className="rounded-3xl border border-slate-800 bg-slate-950 p-4">
                  <div className="text-sm font-medium mb-3">VALIDATION CHECKLIST</div>
                  <div className="grid gap-2">
                    {[
                      { label: "SYMBOL PRESENT", ok: selected.symbol },
                      { label: "FOOTPRINT PRESENT", ok: selected.footprint },
                      { label: "3D MODEL PRESENT", ok: selected.step },
                      { label: "SYMBOL ↔ FOOTPRINT LINKED", ok: selected.linked },
                    ].map((item) => (
                      <div key={item.label} className="flex items-center justify-between rounded-2xl border border-slate-800 bg-slate-900 px-3 py-2">
                        <span className="text-sm text-slate-200">{item.label}</span>
                        {item.ok ? <CheckCircle2 className="h-4 w-4 text-emerald-400" /> : <Circle className="h-4 w-4 text-slate-500" />}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="rounded-3xl border border-slate-800 bg-slate-950 p-4 space-y-4">
                  <div className="flex items-center justify-between gap-3">
                    <div className="text-sm font-medium">EDIT RECORD</div>
                    <div className="flex gap-2">
                      <Button onClick={saveDraft} size="sm" className="rounded-xl bg-emerald-600 text-white hover:bg-emerald-500">
                        <Save className="mr-2 h-4 w-4" />
                        SAVE
                      </Button>
                      <Button onClick={deleteSelected} size="sm" variant="outline" className="rounded-xl border-slate-700 bg-slate-900 text-slate-100 hover:bg-slate-800">
                        <Trash2 className="mr-2 h-4 w-4" />
                        DELETE
                      </Button>
                    </div>
                  </div>

                  <div className="grid gap-3 md:grid-cols-2">
                    <div className="space-y-2">
                      <div className="text-xs text-slate-400">PART NAME</div>
                      <Input value={draft?.name ?? ""} onChange={(e) => updateDraft("name", e.target.value)} className="rounded-2xl border-slate-700 bg-slate-900 text-slate-100" />
                    </div>
                    <div className="space-y-2">
                      <div className="text-xs text-slate-400">MPN</div>
                      <Input value={draft?.mpn ?? ""} onChange={(e) => updateDraft("mpn", e.target.value)} className="rounded-2xl border-slate-700 bg-slate-900 text-slate-100" />
                    </div>
                    <div className="space-y-2">
                      <div className="text-xs text-slate-400">CATEGORY</div>
                      <Input value={draft?.category ?? ""} onChange={(e) => updateDraft("category", e.target.value)} className="rounded-2xl border-slate-700 bg-slate-900 text-slate-100" />
                    </div>
                    <div className="space-y-2">
                      <div className="text-xs text-slate-400">STATUS</div>
                      <select value={draft?.status ?? "NEW"} onChange={(e) => updateDraft("status", e.target.value as PartStatus)} className="h-10 w-full rounded-2xl border border-slate-700 bg-slate-900 px-3 text-sm text-slate-100 outline-none">
                        {statusOrder.map((status) => <option key={status} value={status}>{status}</option>)}
                      </select>
                    </div>
                  </div>

                  <div className="grid gap-3 md:grid-cols-2">
                    <label className="flex items-center justify-between rounded-2xl border border-slate-800 bg-slate-900 px-3 py-2 text-sm">
                      <span>SYMBOL ATTACHED</span>
                      <input type="checkbox" checked={draft?.symbol ?? false} onChange={(e) => updateDraft("symbol", e.target.checked)} />
                    </label>
                    <label className="flex items-center justify-between rounded-2xl border border-slate-800 bg-slate-900 px-3 py-2 text-sm">
                      <span>FOOTPRINT ATTACHED</span>
                      <input type="checkbox" checked={draft?.footprint ?? false} onChange={(e) => updateDraft("footprint", e.target.checked)} />
                    </label>
                    <label className="flex items-center justify-between rounded-2xl border border-slate-800 bg-slate-900 px-3 py-2 text-sm">
                      <span>STEP ATTACHED</span>
                      <input type="checkbox" checked={draft?.step ?? false} onChange={(e) => updateDraft("step", e.target.checked)} />
                    </label>
                    <label className="flex items-center justify-between rounded-2xl border border-slate-800 bg-slate-900 px-3 py-2 text-sm">
                      <span>ASSETS LINKED</span>
                      <input type="checkbox" checked={draft?.linked ?? false} onChange={(e) => updateDraft("linked", e.target.checked)} />
                    </label>
                  </div>

                  <div className="grid gap-3 md:grid-cols-1">
                    <div className="space-y-2">
                      <div className="text-xs text-slate-400">SYMBOL FILE</div>
                      <div className="flex gap-2">
                        <Input value={draft?.symbolFile ?? ""} onChange={(e) => updateDraft("symbolFile", e.target.value)} className="rounded-2xl border-slate-700 bg-slate-900 text-slate-100" placeholder="SYMBOL FILE NAME OR PATH" />
                        <label className="inline-flex cursor-pointer items-center rounded-2xl border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-100 hover:bg-slate-800">
                          <Upload className="h-4 w-4" />
                          <input type="file" accept=".kicad_sym,.lib,.txt" className="hidden" onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (!file) return;
                            updateDraft("symbol", true);
                            updateDraft("symbolFile", file.name);
                          }} />
                        </label>
                      </div>
                    </div>
                    <div className="space-y-2">
                      <div className="text-xs text-slate-400">FOOTPRINT FILE</div>
                      <div className="flex gap-2">
                        <Input value={draft?.footprintFile ?? ""} onChange={(e) => updateDraft("footprintFile", e.target.value)} className="rounded-2xl border-slate-700 bg-slate-900 text-slate-100" placeholder="FOOTPRINT FILE NAME OR PATH" />
                        <label className="inline-flex cursor-pointer items-center rounded-2xl border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-100 hover:bg-slate-800">
                          <Upload className="h-4 w-4" />
                          <input type="file" accept=".kicad_mod,.txt" className="hidden" onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (!file) return;
                            updateDraft("footprint", true);
                            updateDraft("footprintFile", file.name);
                          }} />
                        </label>
                      </div>
                    </div>
                    <div className="space-y-2">
                      <div className="text-xs text-slate-400">STEP FILE</div>
                      <div className="flex gap-2">
                        <Input value={draft?.stepFile ?? ""} onChange={(e) => updateDraft("stepFile", e.target.value)} className="rounded-2xl border-slate-700 bg-slate-900 text-slate-100" placeholder="STEP FILE NAME OR PATH" />
                        <label className="inline-flex cursor-pointer items-center rounded-2xl border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-100 hover:bg-slate-800">
                          <Upload className="h-4 w-4" />
                          <input type="file" accept=".step,.stp,.STEP,.STP" className="hidden" onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (!file) return;
                            updateDraft("step", true);
                            updateDraft("stepFile", file.name);
                          }} />
                        </label>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="text-xs text-slate-400">NOTES</div>
                    <textarea value={draft?.notes ?? ""} onChange={(e) => updateDraft("notes", e.target.value)} className="min-h-28 w-full rounded-2xl border border-slate-700 bg-slate-900 px-3 py-3 text-sm text-slate-100 outline-none" />
                  </div>

                  <div className="text-xs text-slate-500">SAVES TO LOCAL BROWSER STORAGE ON THIS MACHINE. VIEWER BUTTONS PASS THE ATTACHED FILE NAME TO THE MATCHING TOOL USING THE URL QUERY STRING.</div>
                </div>
              </CardContent>
            </Card>

            <Card className="rounded-3xl border-slate-800 bg-slate-900 shadow-xl shadow-black/20">
              <CardHeader className="pb-3">
                <CardTitle className="text-xl">QUEUE SNAPSHOT</CardTitle>
              </CardHeader>
              <CardContent className="pt-0 space-y-3">
                {statusOrder.map((status) => {
                  const count = parts.filter((p) => p.status === status).length;
                  return (
                    <div key={status} className="flex items-center justify-between rounded-2xl border border-slate-800 bg-slate-950 px-4 py-3">
                      <div className="flex items-center gap-3">
                        {status === "NEW" && <Circle className="h-4 w-4 text-slate-400" />}
                        {status === "IN PROGRESS" && <Clock3 className="h-4 w-4 text-amber-400" />}
                        {status === "CHECKED" && <CheckCircle2 className="h-4 w-4 text-sky-400" />}
                        {status === "LINKED" && <Link2 className="h-4 w-4 text-violet-400" />}
                        {status === "VERIFIED" && <ShieldCheck className="h-4 w-4 text-emerald-400" />}
                        {status === "APPROVED" && <ShieldCheck className="h-4 w-4 text-green-500" />}
                        {status === "EXPORTED" && <FolderOpen className="h-4 w-4 text-zinc-300" />}
                        <span className="text-sm">{status}</span>
                      </div>
                      <Badge variant="outline" className="rounded-full border-slate-700 bg-slate-900 text-slate-300">{count}</Badge>
                    </div>
                  );
                })}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
