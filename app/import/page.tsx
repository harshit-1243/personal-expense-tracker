"use client";

import { useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { DropZone } from "@/components/upload/DropZone";
import { ColumnMapper } from "@/components/upload/ColumnMapper";
import { ImportPreview } from "@/components/upload/ImportPreview";
import { parseCSV } from "@/lib/parsers/parseCSV";
import type { ParsedRow } from "@/lib/parsers/parseCSV";
import type { DetectedFormat } from "@/lib/parsers/detectFormat";
import { toast } from "sonner";

export default function ImportPage() {
  const router = useRouter();
  const [step, setStep] = useState<"drop" | "preview">("drop");
  const [rows, setRows] = useState<ParsedRow[]>([]);
  const [format, setFormat] = useState<DetectedFormat | null>(null);
  const [headers, setHeaders] = useState<string[]>([]);
  const [filename, setFilename] = useState("");
  const [loading, setLoading] = useState(false);

  const handleDrop = useCallback(async (files: File[]) => {
    const file = files[0];
    if (!file) return;
    setFilename(file.name);
    const text = await file.text();
    const { rows: parsedRows, format: detected, headers: h } = parseCSV(text);
    setRows(parsedRows);
    setFormat(detected);
    setHeaders(h);
    setStep("preview");
  }, []);

  async function handleImport() {
    if (rows.length === 0) {
      toast.error("No rows to import");
      return;
    }
    setLoading(true);
    try {
      const payload = {
        filename,
        rows: rows.map((r) => ({
          date: r.date.toISOString(),
          merchantRaw: r.merchantRaw,
          amount: r.amount,
          isIncome: r.isIncome,
        })),
      };
      const res = await fetch("/api/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(data.error ?? "Import failed");
        return;
      }
      toast.success(`Imported ${data.imported} transactions`);
      router.push("/transactions");
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Import transactions</h1>
        <p className="text-muted-foreground">Upload a CSV file from your bank or card.</p>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>
            {step === "drop" ? "Upload CSV" : "Preview & import"}
          </CardTitle>
          <CardDescription>
            {step === "drop"
              ? "Supported: Chase, Bank of America, Capital One, or generic CSV with date, merchant, amount columns."
              : `Found ${rows.length} rows. Review and import.`}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {step === "drop" && <DropZone onDrop={handleDrop} />}
          {step === "preview" && (
            <>
              {format && headers.length > 0 && (
                <ColumnMapper
                  headers={headers}
                  format={format}
                  onFormatChange={setFormat}
                />
              )}
              <ImportPreview rows={rows} maxRows={20} />
              <div className="flex gap-2">
                <Button variant="outline" onClick={() => setStep("drop")}>
                  Choose another file
                </Button>
                <Button onClick={handleImport} disabled={loading}>
                  {loading ? "Importing..." : `Import ${rows.length} transactions`}
                </Button>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
