"use client";

import React from "react";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { DetectedFormat } from "@/lib/parsers/detectFormat";

export interface ColumnMapperProps {
  headers: string[];
  format: DetectedFormat;
  onFormatChange: (format: DetectedFormat) => void;
}

const COLUMN_OPTIONS = [
  { value: "date", label: "Date" },
  { value: "merchant", label: "Merchant / Description" },
  { value: "amount", label: "Amount" },
  { value: "credit", label: "Credit (optional)" },
];

export const ColumnMapper: React.FC<ColumnMapperProps> = ({
  headers,
  format,
  onFormatChange,
}) => {
  const update = (key: keyof DetectedFormat, value: string) => {
    onFormatChange({ ...format, [key]: value });
  };

  return (
    <div className="space-y-4">
      <h3 className="text-sm font-medium">Map columns</h3>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label>Date column</Label>
          <Select value={format.dateColumn} onValueChange={(v) => update("dateColumn", v)}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {headers.map((h) => (
                <SelectItem key={h} value={h}>
                  {h}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label>Merchant column</Label>
          <Select value={format.merchantColumn} onValueChange={(v) => update("merchantColumn", v)}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {headers.map((h) => (
                <SelectItem key={h} value={h}>
                  {h}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label>Amount column</Label>
          <Select value={format.amountColumn} onValueChange={(v) => update("amountColumn", v)}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {headers.map((h) => (
                <SelectItem key={h} value={h}>
                  {h}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        {format.creditColumn != null && (
          <div className="space-y-2">
            <Label>Credit column (optional)</Label>
            <Select
              value={format.creditColumn ?? ""}
              onValueChange={(v) => onFormatChange({ ...format, creditColumn: v })}
            >
              <SelectTrigger>
                <SelectValue placeholder="None" />
              </SelectTrigger>
              <SelectContent>
                {headers.map((h) => (
                  <SelectItem key={h} value={h}>
                    {h}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}
      </div>
    </div>
  );
};
