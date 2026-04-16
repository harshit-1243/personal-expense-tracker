"use client";

import React from "react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { ChevronDown } from "lucide-react";

export interface CategoryOption {
  id: string;
  name: string;
  color: string;
}

export interface CategoryPickerProps {
  categories: CategoryOption[];
  value: CategoryOption | null;
  onSelect: (category: CategoryOption) => void;
  className?: string;
  disabled?: boolean;
}

export const CategoryPicker: React.FC<CategoryPickerProps> = ({
  categories,
  value,
  onSelect,
  className,
  disabled,
}) => {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className={cn(
            "font-normal gap-1 min-w-[120px] justify-between",
            value && "border-l-4",
            className
          )}
          style={value ? { borderLeftColor: value.color } : undefined}
          disabled={disabled}
        >
          <span className="truncate">{value?.name ?? "Category"}</span>
          <ChevronDown className="h-4 w-4 opacity-50" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-[200px]">
        {categories.map((cat) => (
          <DropdownMenuItem
            key={cat.id}
            onClick={() => onSelect(cat)}
            className="flex items-center gap-2"
          >
            <span
              className="w-3 h-3 rounded-full shrink-0"
              style={{ backgroundColor: cat.color }}
            />
            {cat.name}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
