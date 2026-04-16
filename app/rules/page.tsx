"use client";

import useSWR from "swr";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Trash2, ListChecks } from "lucide-react";
import { toast } from "sonner";

const fetcher = (url: string) => fetch(url).then((r) => r.json());

interface Correction {
  id: string;
  merchantPattern: string;
  fromCategoryName: string;
  toCategoryName: string;
  count: number;
  lastAppliedAt: string;
}

export default function RulesPage() {
  const { data: corrections, mutate } = useSWR<Correction[]>("/api/corrections", fetcher);

  async function handleDelete(id: string) {
    const res = await fetch(`/api/corrections?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (!res.ok) {
      toast.error("Failed to delete rule");
      return;
    }
    toast.success("Rule removed");
    mutate();
  }

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Rules</h1>
        <p className="text-muted-foreground">Correction rules learned from your categorizations.</p>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Your rules</CardTitle>
          <CardDescription>
            When you recategorize a transaction, a rule is saved so future similar transactions are categorized correctly.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {!corrections ? (
            <Skeleton className="h-32 w-full" />
          ) : corrections.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <ListChecks className="h-12 w-12 mx-auto mb-2 opacity-50" />
              <p>No rules yet.</p>
              <p className="text-sm mt-1">Recategorize transactions on the Transactions page to build rules.</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Merchant pattern</TableHead>
                  <TableHead>From category</TableHead>
                  <TableHead>To category</TableHead>
                  <TableHead>Times applied</TableHead>
                  <TableHead>Last applied</TableHead>
                  <TableHead className="w-10" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {corrections.map((r) => (
                  <TableRow key={r.id}>
                    <TableCell className="font-medium">{r.merchantPattern}</TableCell>
                    <TableCell>{r.fromCategoryName}</TableCell>
                    <TableCell>{r.toCategoryName}</TableCell>
                    <TableCell>{r.count}</TableCell>
                    <TableCell className="text-muted-foreground">
                      {new Date(r.lastAppliedAt).toLocaleDateString()}
                    </TableCell>
                    <TableCell>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleDelete(r.id)}
                        className="text-destructive hover:text-destructive"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
