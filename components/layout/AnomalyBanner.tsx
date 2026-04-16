"use client";

import React from "react";
import Link from "next/link";
import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";

export interface AnomalyBannerProps {
  count: number;
}

export function AnomalyBanner({ count }: AnomalyBannerProps) {
  if (count <= 0) return null;
  return (
    <div className="bg-amber-500/10 border border-amber-500/30 rounded-lg p-4 flex items-center justify-between gap-4">
      <div className="flex items-center gap-2">
        <AlertTriangle className="h-5 w-5 text-amber-600 dark:text-amber-400" />
        <span className="font-medium">
          {count} unacknowledged anomaly{count !== 1 ? "s" : ""} in your spending
        </span>
      </div>
      <Button asChild variant="outline" size="sm">
        <Link href="/transactions?isAnomaly=true">Review</Link>
      </Button>
    </div>
  );
}
