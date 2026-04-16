"use client";

import React from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatCurrency, formatDate } from "@/lib/utils";
import type { ParsedRow } from "@/lib/parsers/parseCSV";

export interface ImportPreviewProps {
  rows: ParsedRow[];
  maxRows?: number;
}

export const ImportPreview: React.FC<ImportPreviewProps> = ({
  rows,
  maxRows = 20,
}) => {
  const display = rows.slice(0, maxRows);
  return (
    <div className="rounded-md border overflow-auto max-h-[400px]">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Date</TableHead>
            <TableHead>Merchant</TableHead>
            <TableHead className="text-right">Amount</TableHead>
            <TableHead>Type</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {display.map((row, i) => (
            <TableRow key={i}>
              <TableCell>{formatDate(row.date)}</TableCell>
              <TableCell className="font-medium">{row.merchantRaw}</TableCell>
              <TableCell className="text-right">
                {formatCurrency(row.amount)}
              </TableCell>
              <TableCell>{row.isIncome ? "Income" : "Expense"}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      {rows.length > maxRows && (
        <p className="p-2 text-sm text-muted-foreground text-center">
          Showing first {maxRows} of {rows.length} rows
        </p>
      )}
    </div>
  );
};
