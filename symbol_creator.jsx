import React, { useMemo, useState } from "react";
import {
  Download,
  Trash2,
  ArrowLeftRight,
  ArrowUpDown,
  FileCode2,
  RotateCcw,
  Minus,
  MoveVertical,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";

const PIN_LENGTH_MM = 2.54;
const DEFAULT_BODY = {
  x: 280,
  y: 220,
  width: 240,
  height: 360,
};

const defaultPins = [
  { id: "1", number: "1", name: "VCC", side: "left", type: "power_in" },
  { id: "2", number: "2", name: "GND", side: "left", type: "power_in" },
  { id: "3", number: "3", name: "IN", side: "right", type: "input" },
  { id: "4", number: "4", name: "OUT", side: "right", type: "output" },
];

const defaultLines = [];

const typeOptions = [
  "input",
  "output",
  "bidirectional",
  "passive",
  "power_in",
  "power_out",
  "open_collector",
  "open_emitter",
  "no_connect",
];

function sideColor(side) {
  switch (side) {
    case "left":
      return "text-sky-400";
    case "right":
      return "text-fuchsia-400";
    case "top":
      return "text-emerald-400";
    case "bottom":
      return "text-amber-400";
    default:
      return "text-slate-300";
  }
}

function groupPins(pins) {
  return {
    left: pins.filter((p) => p.side === "left"),
    right: pins.filter((p) => p.side === "right"),
    top: pins.filter((p) => p.side === "top"),
    bottom: pins.filter((p) => p.side === "bottom"),
  };
}

function svgToKiCadX(x, body) {
  const left = body.x;
  const right = body.x + body.width;
  const normalized = (x - left) / (right - left);
  return -5 + normalized * 10;
}

function svgToKiCadY(y, body) {
  const top = body.y;
  const bottom = body.y + body.height;
  const normalized = (y - top) / (bottom - top);
  return 5 - normalized * 10;
}

function buildKiCadSymbolText(symbolName, reference, value, description, pins, dividerLines, body) {
  const grouped = groupPins(pins);
  const boxLeft = -5;
  const boxRight = 5;
  const boxTop = 5;
  const boxBottom = -5;

  const lines = [];
  lines.push(`(kicad_symbol_lib (version 20211014) (generator ChatGPT)`);
  lines.push(`  (symbol "${symbolName}"`);
  lines.push(`    (property "Reference" "${reference}" (id 0) (at 0 8 0)`);
  lines.push(`      (effects (font (size 1.27 1.27)))`);
  lines.push(`    )`);
  lines.push(`    (property "Value" "${value}" (id 1) (at 0 -8 0)`);
  lines.push(`      (effects (font (size 1.27 1.27)))`);
  lines.push(`    )`);
  lines.push(`    (property "Footprint" "" (id 2) (at 0 0 0) (effects (font (size 1.27 1.27)) hide))`);
  lines.push(`    (property "Datasheet" "" (id 3) (at 0 0 0) (effects (font (size 1.27 1.27)) hide))`);
  lines.push(`    (property "Description" "${description}" (id 4) (at 0 0 0) (effects (font (size 1.27 1.27)) hide))`);
  lines.push(`    (symbol "${symbolName}_0_1"`);
  lines.push(`      (rectangle (start ${boxLeft} ${boxTop}) (end ${boxRight} ${boxBottom})`);
  lines.push(`        (stroke (width 0.254) (type default)) (fill (type none))`);
  lines.push(`      )`);

  dividerLines.forEach((line) => {
    const x1 = svgToKiCadX(line.x1, body).toFixed(3);
    const y1 = svgToKiCadY(line.y1, body).toFixed(3);
    const x2 = svgToKiCadX(line.x2, body).toFixed(3);
    const y2 = svgToKiCadY(line.y2, body).toFixed(3);

    lines.push(`      (polyline`);
    lines.push(`        (pts (xy ${x1} ${y1}) (xy ${x2} ${y2}))`);
    lines.push(`        (stroke (width 0.254) (type default))`);
    lines.push(`        (fill (type none))`);
    lines.push(`      )`);
  });

  grouped.left.forEach((pin, i) => {
    const y = 3.81 - i * 2.54;
    lines.push(`      (pin ${pin.type} line (at ${boxLeft - PIN_LENGTH_MM} ${y} 0) (length ${PIN_LENGTH_MM})`);
    lines.push(`        (name "${pin.name}" (effects (font (size 1.27 1.27))))`);
    lines.push(`        (number "${pin.number}" (effects (font (size 1.27 1.27))))`);
    lines.push(`      )`);
  });

  grouped.right.forEach((pin, i) => {
    const y = 3.81 - i * 2.54;
    lines.push(`      (pin ${pin.type} line (at ${boxRight + PIN_LENGTH_MM} ${y} 180) (length ${PIN_LENGTH_MM})`);
    lines.push(`        (name "${pin.name}" (effects (font (size 1.27 1.27))))`);
    lines.push(`        (number "${pin.number}" (effects (font (size 1.27 1.27))))`);
    lines.push(`      )`);
  });

  grouped.top.forEach((pin, i) => {
    const x = -2.54 + i * 2.54;
    lines.push(`      (pin ${pin.type} line (at ${x} ${boxTop + PIN_LENGTH_MM} 270) (length ${PIN_LENGTH_MM})`);
    lines.push(`        (name "${pin.name}" (effects (font (size 1.27 1.27))))`);
    lines.push(`        (number "${pin.number}" (effects (font (size 1.27 1.27))))`);
    lines.push(`      )`);
  });

  grouped.bottom.forEach((pin, i) => {
    const x = -2.54 + i * 2.54;
    lines.push(`      (pin ${pin.type} line (at ${x} ${boxBottom - PIN_LENGTH_MM} 90) (length ${PIN_LENGTH_MM})`);
    lines.push(`        (name "${pin.name}" (effects (font (size 1.27 1.27))))`);
    lines.push(`        (number "${pin.number}" (effects (font (size 1.27 1.27))))`);
    lines.push(`      )`);
  });

  lines.push(`    )`);
  lines.push(`  )`);
  lines.push(`)`);
  return lines.join("\n");
}

export default function SymbolCreator() {
  const [symbolName, setSymbolName] = useState("NEW_SYMBOL");
  const [reference, setReference] = useState("U");
  const [value, setValue] = useState("NEW_SYMBOL");
  const [description, setDescription] = useState("CUSTOM SYMBOL CREATED OUTSIDE KICAD");

  const [pins, setPins] = useState(defaultPins);
  const [dividerLines, setDividerLines] = useState(defaultLines);

  const [selectedId, setSelectedId] = useState(defaultPins[0].id);
  const [selectedLineId, setSelectedLineId] = useState(null);

  const body = DEFAULT_BODY;
  const grouped = useMemo(() => groupPins(pins), [pins]);

  const selectedPin = pins.find((p) => p.id === selectedId) ?? null;
  const selectedLine = dividerLines.find((line) => line.id === selectedLineId) ?? null;

  const exportText = useMemo(() => {
    return buildKiCadSymbolText(symbolName, reference, value, description, pins, dividerLines, body);
  }, [symbolName, reference, value, description, pins, dividerLines]);

  function updatePin(id, patch) {
    setPins((prev) => prev.map((pin) => (pin.id === id ? { ...pin, ...patch } : pin)));
  }

  function addPin(side) {
    const nextId = String(Date.now());
    const newPin = {
      id: nextId,
      number: String(pins.length + 1),
      name: `PIN_${pins.length + 1}`,
      side,
      type: "passive",
    };
    setPins((prev) => [...prev, newPin]);
    setSelectedId(nextId);
    setSelectedLineId(null);
  }

  function removePin(id) {
    const next = pins.filter((p) => p.id !== id);
    const safePins = next.length ? next : defaultPins;
    setPins(safePins);
    setSelectedId(safePins[0]?.id ?? null);
  }

  function addDividerLine(orientation) {
    const id = `line_${Date.now()}`;
    const cx = body.x + body.width / 2;
    const cy = body.y + body.height / 2;
    const pad = 28;

    const newLine =
      orientation === "h"
        ? {
            id,
            orientation: "h",
            x1: body.x + pad,
            y1: cy,
            x2: body.x + body.width - pad,
            y2: cy,
          }
        : {
            id,
            orientation: "v",
            x1: cx,
            y1: body.y + pad,
            x2: cx,
            y2: body.y + body.height - pad,
          };

    setDividerLines((prev) => [...prev, newLine]);
    setSelectedLineId(id);
    setSelectedId(null);
  }

  function updateDividerLine(id, patch) {
    setDividerLines((prev) => prev.map((line) => (line.id === id ? { ...line, ...patch } : line)));
  }

  function removeDividerLine(id) {
    const next = dividerLines.filter((line) => line.id !== id);
    setDividerLines(next);
    setSelectedLineId(next[0]?.id ?? null);
  }

  function nudgeLine(id, axis, delta) {
    setDividerLines((prev) =>
      prev.map((line) => {
        if (line.id !== id) return line;
        if (axis === "x") {
          return {
            ...line,
            x1: line.x1 + delta,
            x2: line.x2 + delta,
          };
        }
        return {
          ...line,
          y1: line.y1 + delta,
          y2: line.y2 + delta,
        };
      })
    );
  }

  function exportSymbol() {
    const blob = new Blob([exportText], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${symbolName || "symbol"}.kicad_sym`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function resetAll() {
    setPins(defaultPins);
    setDividerLines(defaultLines);
    setSelectedId(defaultPins[0].id);
    setSelectedLineId(null);
    setSymbolName("NEW_SYMBOL");
    setReference("U");
    setValue("NEW_SYMBOL");
    setDescription("CUSTOM SYMBOL CREATED OUTSIDE KICAD");
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <div className="sticky top-0 z-20 border-b border-slate-800 bg-slate-950/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-4 md:px-6">
          <div>
            <div className="flex items-center gap-2 text-sm text-slate-400">
              <FileCode2 className="h-4 w-4" />
              SYMBOL AUTHORING / KICAD EXPORT
            </div>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight md:text-3xl">SYMBOL CREATOR</h1>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button onClick={exportSymbol} className="rounded-2xl bg-slate-100 text-slate-950 hover:bg-white">
              <Download className="mr-2 h-4 w-4" />
              EXPORT .KICAD_SYM
            </Button>
          </div>
        </div>
      </div>

      <div className="mx-auto grid max-w-7xl gap-6 px-4 py-6 md:px-6 xl:grid-cols-[0.95fr_1.1fr_0.95fr]">
        <Card className="rounded-3xl border-slate-800 bg-slate-900 shadow-xl shadow-black/20">
          <CardHeader>
            <CardTitle>SYMBOL INFO</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <div className="text-xs text-slate-400">SYMBOL NAME</div>
              <Input
                value={symbolName}
                onChange={(e) => {
                  setSymbolName(e.target.value);
                  setValue(e.target.value);
                }}
                className="rounded-2xl border-slate-700 bg-slate-950 text-slate-100"
              />
            </div>

            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-1">
              <div className="space-y-2">
                <div className="text-xs text-slate-400">REFERENCE</div>
                <Input
                  value={reference}
                  onChange={(e) => setReference(e.target.value)}
                  className="rounded-2xl border-slate-700 bg-slate-950 text-slate-100"
                />
              </div>
              <div className="space-y-2">
                <div className="text-xs text-slate-400">VALUE</div>
                <Input
                  value={value}
                  onChange={(e) => setValue(e.target.value)}
                  className="rounded-2xl border-slate-700 bg-slate-950 text-slate-100"
                />
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-xs text-slate-400">DESCRIPTION</div>
              <Textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="min-h-24 rounded-2xl border-slate-700 bg-slate-950 text-slate-100"
              />
            </div>

            <div className="grid gap-3">
              <Button
                onClick={() => addPin("left")}
                variant="outline"
                className="justify-start rounded-2xl border-slate-700 bg-slate-950 hover:bg-slate-800"
              >
                <ArrowLeftRight className="mr-2 h-4 w-4 text-sky-400" />
                ADD LEFT PIN
              </Button>

              <Button
                onClick={() => addPin("right")}
                variant="outline"
                className="justify-start rounded-2xl border-slate-700 bg-slate-950 hover:bg-slate-800"
              >
                <ArrowLeftRight className="mr-2 h-4 w-4 text-fuchsia-400" />
                ADD RIGHT PIN
              </Button>

              <Button
                onClick={() => addPin("top")}
                variant="outline"
                className="justify-start rounded-2xl border-slate-700 bg-slate-950 hover:bg-slate-800"
              >
                <ArrowUpDown className="mr-2 h-4 w-4 text-emerald-400" />
                ADD TOP PIN
              </Button>

              <Button
                onClick={() => addPin("bottom")}
                variant="outline"
                className="justify-start rounded-2xl border-slate-700 bg-slate-950 hover:bg-slate-800"
              >
                <ArrowUpDown className="mr-2 h-4 w-4 text-amber-400" />
                ADD BOTTOM PIN
              </Button>

              <div className="my-1 h-px bg-slate-800" />

              <Button
                onClick={() => addDividerLine("h")}
                variant="outline"
                className="justify-start rounded-2xl border-slate-700 bg-slate-950 hover:bg-slate-800"
              >
                <Minus className="mr-2 h-4 w-4 text-cyan-300" />
                ADD H LINE
              </Button>

              <Button
                onClick={() => addDividerLine("v")}
                variant="outline"
                className="justify-start rounded-2xl border-slate-700 bg-slate-950 hover:bg-slate-800"
              >
                <MoveVertical className="mr-2 h-4 w-4 text-cyan-300" />
                ADD V LINE
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card className="rounded-3xl border-slate-800 bg-slate-900 shadow-xl shadow-black/20">
          <CardHeader>
            <CardTitle>LIVE SYMBOL PREVIEW</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex h-[680px] items-center justify-center overflow-hidden rounded-3xl border border-slate-800 bg-slate-950 p-4">
              <svg viewBox="0 0 800 800" className="h-full w-full">
                <rect
                  x={body.x}
                  y={body.y}
                  width={body.width}
                  height={body.height}
                  fill="none"
                  stroke="#d1d5db"
                  strokeWidth="4"
                  rx="12"
                />

                <text
                  x={body.x + body.width / 2}
                  y={body.y - 15}
                  textAnchor="middle"
                  fill="#39ff14"
                  fontSize="22"
                  fontFamily="sans-serif"
                >
                  {reference}
                </text>

                <text
                  x={body.x + body.width / 2}
                  y={body.y + body.height + 25}
                  textAnchor="middle"
                  fill="#39ff14"
                  fontSize="22"
                  fontFamily="sans-serif"
                >
                  {value}
                </text>

                {dividerLines.map((line) => (
                  <g
                    key={line.id}
                    onClick={() => {
                      setSelectedLineId(line.id);
                      setSelectedId(null);
                    }}
                    className="cursor-pointer"
                  >
                    <line
                      x1={line.x1}
                      y1={line.y1}
                      x2={line.x2}
                      y2={line.y2}
                      stroke={selectedLineId === line.id ? "#f8fafc" : "#22d3ee"}
                      strokeWidth="4"
                    />
                  </g>
                ))}

                {grouped.left.map((pin, i) => {
                  const y = 270 + i * 48;
                  return (
                    <g
                      key={pin.id}
                      onClick={() => {
                        setSelectedId(pin.id);
                        setSelectedLineId(null);
                      }}
                      className="cursor-pointer"
                    >
                      <line
                        x1="180"
                        y1={y}
                        x2="280"
                        y2={y}
                        stroke={selectedId === pin.id ? "#f8fafc" : "#38bdf8"}
                        strokeWidth="4"
                      />
                      <text x="170" y={y + 6} textAnchor="end" fill="#e5e7eb" fontSize="18">
                        {pin.name}
                      </text>
                      <text x="292" y={y - 10} textAnchor="start" fill="#94a3b8" fontSize="15">
                        {pin.number}
                      </text>
                    </g>
                  );
                })}

                {grouped.right.map((pin, i) => {
                  const y = 270 + i * 48;
                  return (
                    <g
                      key={pin.id}
                      onClick={() => {
                        setSelectedId(pin.id);
                        setSelectedLineId(null);
                      }}
                      className="cursor-pointer"
                    >
                      <line
                        x1="520"
                        y1={y}
                        x2="620"
                        y2={y}
                        stroke={selectedId === pin.id ? "#f8fafc" : "#d946ef"}
                        strokeWidth="4"
                      />
                      <text x="630" y={y + 6} textAnchor="start" fill="#e5e7eb" fontSize="18">
                        {pin.name}
                      </text>
                      <text x="508" y={y - 10} textAnchor="end" fill="#94a3b8" fontSize="15">
                        {pin.number}
                      </text>
                    </g>
                  );
                })}

                {grouped.top.map((pin, i) => {
                  const x = 330 + i * 48;
                  return (
                    <g
                      key={pin.id}
                      onClick={() => {
                        setSelectedId(pin.id);
                        setSelectedLineId(null);
                      }}
                      className="cursor-pointer"
                    >
                      <line
                        x1={x}
                        y1="120"
                        x2={x}
                        y2="220"
                        stroke={selectedId === pin.id ? "#f8fafc" : "#34d399"}
                        strokeWidth="4"
                      />
                      <text x={x} y="110" textAnchor="middle" fill="#e5e7eb" fontSize="16">
                        {pin.name}
                      </text>
                      <text x={x + 10} y="238" textAnchor="start" fill="#94a3b8" fontSize="14">
                        {pin.number}
                      </text>
                    </g>
                  );
                })}

                {grouped.bottom.map((pin, i) => {
                  const x = 330 + i * 48;
                  return (
                    <g
                      key={pin.id}
                      onClick={() => {
                        setSelectedId(pin.id);
                        setSelectedLineId(null);
                      }}
                      className="cursor-pointer"
                    >
                      <line
                        x1={x}
                        y1="580"
                        x2={x}
                        y2="680"
                        stroke={selectedId === pin.id ? "#f8fafc" : "#f59e0b"}
                        strokeWidth="4"
                      />
                      <text x={x} y="708" textAnchor="middle" fill="#e5e7eb" fontSize="16">
                        {pin.name}
                      </text>
                      <text x={x + 10} y="570" textAnchor="start" fill="#94a3b8" fontSize="14">
                        {pin.number}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
          </CardContent>
        </Card>

        <div className="grid gap-6">
          <Card className="rounded-3xl border-slate-800 bg-slate-900 shadow-xl shadow-black/20">
            <CardHeader>
              <CardTitle>EDITOR</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {selectedPin ? (
                <>
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge className="rounded-full border-0 bg-slate-800 text-slate-200">
                      PIN {selectedPin.number}
                    </Badge>
                    <Badge className={`rounded-full border-0 bg-slate-800 ${sideColor(selectedPin.side)}`}>
                      {selectedPin.side.toUpperCase()}
                    </Badge>
                  </div>

                  <div className="space-y-2">
                    <div className="text-xs text-slate-400">PIN NAME</div>
                    <Input
                      value={selectedPin.name}
                      onChange={(e) => updatePin(selectedPin.id, { name: e.target.value })}
                      className="rounded-2xl border-slate-700 bg-slate-950 text-slate-100"
                    />
                  </div>

                  <div className="space-y-2">
                    <div className="text-xs text-slate-400">PIN NUMBER</div>
                    <Input
                      value={selectedPin.number}
                      onChange={(e) => updatePin(selectedPin.id, { number: e.target.value })}
                      className="rounded-2xl border-slate-700 bg-slate-950 text-slate-100"
                    />
                  </div>

                  <div className="space-y-2">
                    <div className="text-xs text-slate-400">SIDE</div>
                    <select
                      value={selectedPin.side}
                      onChange={(e) => updatePin(selectedPin.id, { side: e.target.value })}
                      className="h-10 w-full rounded-2xl border border-slate-700 bg-slate-950 px-3 text-sm text-slate-100 outline-none"
                    >
                      <option value="left">LEFT</option>
                      <option value="right">RIGHT</option>
                      <option value="top">TOP</option>
                      <option value="bottom">BOTTOM</option>
                    </select>
                  </div>

                  <div className="space-y-2">
                    <div className="text-xs text-slate-400">ELECTRICAL TYPE</div>
                    <select
                      value={selectedPin.type}
                      onChange={(e) => updatePin(selectedPin.id, { type: e.target.value })}
                      className="h-10 w-full rounded-2xl border border-slate-700 bg-slate-950 px-3 text-sm text-slate-100 outline-none"
                    >
                      {typeOptions.map((type) => (
                        <option key={type} value={type}>
                          {type.toUpperCase()}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid gap-2 md:grid-cols-2">
                    <Button
                      onClick={() => updatePin(selectedPin.id, { side: "left" })}
                      variant="outline"
                      className="rounded-2xl border-slate-700 bg-slate-950 hover:bg-slate-800"
                    >
                      <ArrowLeftRight className="mr-2 h-4 w-4" />
                      LEFT
                    </Button>

                    <Button
                      onClick={() => updatePin(selectedPin.id, { side: "right" })}
                      variant="outline"
                      className="rounded-2xl border-slate-700 bg-slate-950 hover:bg-slate-800"
                    >
                      <ArrowLeftRight className="mr-2 h-4 w-4" />
                      RIGHT
                    </Button>

                    <Button
                      onClick={() => updatePin(selectedPin.id, { side: "top" })}
                      variant="outline"
                      className="rounded-2xl border-slate-700 bg-slate-950 hover:bg-slate-800"
                    >
                      <ArrowUpDown className="mr-2 h-4 w-4" />
                      TOP
                    </Button>

                    <Button
                      onClick={() => updatePin(selectedPin.id, { side: "bottom" })}
                      variant="outline"
                      className="rounded-2xl border-slate-700 bg-slate-950 hover:bg-slate-800"
                    >
                      <ArrowUpDown className="mr-2 h-4 w-4" />
                      BOTTOM
                    </Button>
                  </div>

                  <Button
                    onClick={() => removePin(selectedPin.id)}
                    variant="outline"
                    className="w-full rounded-2xl border-red-900/50 bg-red-950/20 text-red-300 hover:bg-red-950/40"
                  >
                    <Trash2 className="mr-2 h-4 w-4" />
                    REMOVE PIN
                  </Button>
                </>
              ) : selectedLine ? (
                <>
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge className="rounded-full border-0 bg-slate-800 text-cyan-300">
                      {selectedLine.orientation === "h" ? "H LINE" : "V LINE"}
                    </Badge>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <Button
                      onClick={() => nudgeLine(selectedLine.id, "y", -8)}
                      variant="outline"
                      className="rounded-2xl border-slate-700 bg-slate-950 hover:bg-slate-800"
                      disabled={selectedLine.orientation !== "h"}
                    >
                      UP
                    </Button>
                    <Button
                      onClick={() => nudgeLine(selectedLine.id, "y", 8)}
                      variant="outline"
                      className="rounded-2xl border-slate-700 bg-slate-950 hover:bg-slate-800"
                      disabled={selectedLine.orientation !== "h"}
                    >
                      DOWN
                    </Button>
                    <Button
                      onClick={() => nudgeLine(selectedLine.id, "x", -8)}
                      variant="outline"
                      className="rounded-2xl border-slate-700 bg-slate-950 hover:bg-slate-800"
                      disabled={selectedLine.orientation !== "v"}
                    >
                      LEFT
                    </Button>
                    <Button
                      onClick={() => nudgeLine(selectedLine.id, "x", 8)}
                      variant="outline"
                      className="rounded-2xl border-slate-700 bg-slate-950 hover:bg-slate-800"
                      disabled={selectedLine.orientation !== "v"}
                    >
                      RIGHT
                    </Button>
                  </div>

                  <div className="space-y-2">
                    <div className="text-xs text-slate-400">X1</div>
                    <Input
                      value={Math.round(selectedLine.x1)}
                      onChange={(e) => updateDividerLine(selectedLine.id, { x1: Number(e.target.value) || 0 })}
                      className="rounded-2xl border-slate-700 bg-slate-950 text-slate-100"
                    />
                  </div>

                  <div className="space-y-2">
                    <div className="text-xs text-slate-400">Y1</div>
                    <Input
                      value={Math.round(selectedLine.y1)}
                      onChange={(e) => updateDividerLine(selectedLine.id, { y1: Number(e.target.value) || 0 })}
                      className="rounded-2xl border-slate-700 bg-slate-950 text-slate-100"
                    />
                  </div>

                  <div className="space-y-2">
                    <div className="text-xs text-slate-400">X2</div>
                    <Input
                      value={Math.round(selectedLine.x2)}
                      onChange={(e) => updateDividerLine(selectedLine.id, { x2: Number(e.target.value) || 0 })}
                      className="rounded-2xl border-slate-700 bg-slate-950 text-slate-100"
                    />
                  </div>

                  <div className="space-y-2">
                    <div className="text-xs text-slate-400">Y2</div>
                    <Input
                      value={Math.round(selectedLine.y2)}
                      onChange={(e) => updateDividerLine(selectedLine.id, { y2: Number(e.target.value) || 0 })}
                      className="rounded-2xl border-slate-700 bg-slate-950 text-slate-100"
                    />
                  </div>

                  <Button
                    onClick={() => removeDividerLine(selectedLine.id)}
                    variant="outline"
                    className="w-full rounded-2xl border-red-900/50 bg-red-950/20 text-red-300 hover:bg-red-950/40"
                  >
                    <Trash2 className="mr-2 h-4 w-4" />
                    REMOVE LINE
                  </Button>
                </>
              ) : (
                <div className="text-sm text-slate-400">SELECT A PIN OR LINE</div>
              )}
            </CardContent>
          </Card>

          <Card className="rounded-3xl border-slate-800 bg-slate-900 shadow-xl shadow-black/20">
            <CardHeader>
              <CardTitle>OBJECT LIST</CardTitle>
            </CardHeader>
            <CardContent className="max-h-[340px] space-y-2 overflow-auto">
              {pins.map((pin) => (
                <button
                  key={pin.id}
                  onClick={() => {
                    setSelectedId(pin.id);
                    setSelectedLineId(null);
                  }}
                  className={`w-full rounded-2xl border px-3 py-3 text-left ${
                    selectedId === pin.id
                      ? "border-sky-500/60 bg-slate-800"
                      : "border-slate-800 bg-slate-950 hover:bg-slate-900"
                  }`}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="truncate font-medium">{pin.name}</div>
                      <div className="mt-1 text-xs text-slate-400">
                        PIN {pin.number} / {pin.type.toUpperCase()}
                      </div>
                    </div>
                    <div className={`text-xs font-medium uppercase ${sideColor(pin.side)}`}>{pin.side}</div>
                  </div>
                </button>
              ))}

              {dividerLines.map((line, index) => (
                <button
                  key={line.id}
                  onClick={() => {
                    setSelectedLineId(line.id);
                    setSelectedId(null);
                  }}
                  className={`w-full rounded-2xl border px-3 py-3 text-left ${
                    selectedLineId === line.id
                      ? "border-cyan-500/60 bg-slate-800"
                      : "border-slate-800 bg-slate-950 hover:bg-slate-900"
                  }`}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="truncate font-medium">
                        {line.orientation === "h" ? "H LINE" : "V LINE"} {index + 1}
                      </div>
                      <div className="mt-1 text-xs text-slate-400">
                        ({Math.round(line.x1)}, {Math.round(line.y1)}) → ({Math.round(line.x2)}, {Math.round(line.y2)})
                      </div>
                    </div>
                    <div className="text-xs font-medium uppercase text-cyan-300">LINE</div>
                  </div>
                </button>
              ))}
            </CardContent>
          </Card>

          <Card className="rounded-3xl border-slate-800 bg-slate-900 shadow-xl shadow-black/20">
            <CardHeader>
              <CardTitle>EXPORT PREVIEW</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="max-h-[280px] overflow-auto whitespace-pre-wrap rounded-2xl border border-slate-800 bg-slate-950 p-3 font-mono text-xs leading-5 text-slate-300">
                {exportText}
              </div>
              <div className="mt-3 flex gap-2">
                <Button onClick={exportSymbol} className="flex-1 rounded-2xl bg-slate-100 text-slate-950 hover:bg-white">
                  <Download className="mr-2 h-4 w-4" />
                  EXPORT
                </Button>
                <Button
                  onClick={resetAll}
                  variant="outline"
                  className="rounded-2xl border-slate-700 bg-slate-950 hover:bg-slate-800"
                >
                  <RotateCcw className="h-4 w-4" />
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}