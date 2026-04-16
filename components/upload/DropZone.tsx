"use client";

import React, { useCallback } from "react";
import { cn } from "@/lib/utils";
import { Upload } from "lucide-react";

export interface DropZoneProps {
  onDrop: (files: File[]) => void;
  accept?: string;
  className?: string;
  disabled?: boolean;
}

export const DropZone: React.FC<DropZoneProps> = ({
  onDrop,
  accept = ".csv",
  className,
  disabled,
}) => {
  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      if (disabled) return;
      const files = Array.from(e.dataTransfer.files).filter((f) =>
        f.name.toLowerCase().endsWith(".csv")
      );
      if (files.length) onDrop(files);
    },
    [onDrop, disabled]
  );
  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  }, []);
  const handleChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const files = e.target.files ? Array.from(e.target.files) : [];
      if (files.length) onDrop(files);
      e.target.value = "";
    },
    [onDrop]
  );

  return (
    <label
      onDrop={handleDrop}
      onDragOver={handleDragOver}
      className={cn(
        "flex flex-col items-center justify-center w-full h-48 border-2 border-dashed rounded-lg cursor-pointer bg-muted/50 hover:bg-muted transition-colors",
        disabled && "opacity-50 cursor-not-allowed",
        className
      )}
    >
      <input
        type="file"
        accept={accept}
        className="hidden"
        onChange={handleChange}
        disabled={disabled}
      />
      <Upload className="w-10 h-10 mb-2 text-muted-foreground" />
      <span className="text-sm text-muted-foreground">
        Drop CSV here or click to browse
      </span>
    </label>
  );
};
