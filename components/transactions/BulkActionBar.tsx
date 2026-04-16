"use client";

import React from "react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { CategoryPicker, type CategoryOption } from "./CategoryPicker";
import { X } from "lucide-react";

export interface BulkActionBarProps {
  selectedCount: number;
  onClearSelection: () => void;
  categories: CategoryOption[];
  onRecategorize: (categoryId: string) => void;
}

export const BulkActionBar: React.FC<BulkActionBarProps> = ({
  selectedCount,
  onClearSelection,
  categories,
  onRecategorize,
}) => {
  const [pickerOpen, setPickerOpen] = React.useState(false);
  return (
    <div className="flex items-center gap-2 p-2 bg-muted rounded-lg">
      <span className="text-sm font-medium">{selectedCount} selected</span>
      <DropdownMenu open={pickerOpen} onOpenChange={setPickerOpen}>
        <DropdownMenuTrigger asChild>
          <Button size="sm" variant="secondary">
            Recategorize selected
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent>
          {categories.map((cat) => (
            <DropdownMenuItem
              key={cat.id}
              onClick={() => {
                onRecategorize(cat.id);
                setPickerOpen(false);
              }}
            >
              <span
                className="w-3 h-3 rounded-full mr-2"
                style={{ backgroundColor: cat.color }}
              />
              {cat.name}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
      <Button size="icon" variant="ghost" onClick={onClearSelection}>
        <X className="h-4 w-4" />
      </Button>
    </div>
  );
};
