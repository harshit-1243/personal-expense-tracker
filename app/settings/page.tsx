"use client";

import { useState, useEffect } from "react";
import useSWR from "swr";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";

const fetcher = (url: string) => fetch(url).then((r) => r.json());

export default function SettingsPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [bankModalOpen, setBankModalOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loadSampleLoading, setLoadSampleLoading] = useState(false);

  const { data: session } = useSWR("/api/auth/session", fetcher);
  const { data: categories } = useSWR<{ id: string; name: string; color: string }[]>("/api/categories", fetcher);
  const { data: budgets } = useSWR<{ id: string; categoryId: string; categoryName: string; amount: number }[]>(
    "/api/budgets",
    fetcher
  );

  useEffect(() => {
    if (session?.user?.name != null) setName(session.user.name ?? "");
    if (session?.user?.email != null) setEmail(session.user.email ?? "");
  }, [session]);

  async function handleLoadSample() {
    setLoadSampleLoading(true);
    try {
      const res = await fetch("/api/seed-demo", { method: "POST" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(data.error ?? "Failed to load sample data");
        return;
      }
      toast.success("Sample data loaded. Refresh the dashboard.");
    } finally {
      setLoadSampleLoading(false);
    }
  }

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Settings</h1>
        <p className="text-muted-foreground">Manage your account and preferences.</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Profile</CardTitle>
          <CardDescription>Update your display name and email (display only; change requires re-registration).</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label>Display name</Label>
            <Input
              value={name || session?.user?.name ?? ""}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your name"
            />
          </div>
          <div className="space-y-2">
            <Label>Email</Label>
            <Input
              value={email || session?.user?.email ?? ""}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              type="email"
            />
          </div>
          <Button disabled={loading}>Save (UI only)</Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Budgets</CardTitle>
          <CardDescription>Set monthly budget amounts per category.</CardDescription>
        </CardHeader>
        <CardContent>
          {!categories ? (
            <Skeleton className="h-24 w-full" />
          ) : (
            <p className="text-sm text-muted-foreground">
              Manage budgets from the Dashboard or add budget amounts via API. Inline editing can be added here.
            </p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Connect bank</CardTitle>
          <CardDescription>Link your bank for automatic imports.</CardDescription>
        </CardHeader>
        <CardContent>
          <Button variant="outline" onClick={() => setBankModalOpen(true)}>
            Connect Bank
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Sample data</CardTitle>
          <CardDescription>Load demo transactions for the current user (6 months of sample data).</CardDescription>
        </CardHeader>
        <CardContent>
          <Button variant="secondary" onClick={handleLoadSample} disabled={loadSampleLoading}>
            {loadSampleLoading ? "Loading..." : "Load sample data"}
          </Button>
        </CardContent>
      </Card>

      <Dialog open={bankModalOpen} onOpenChange={setBankModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Connect bank</DialogTitle>
          </DialogHeader>
          <p className="text-muted-foreground">Bank connections via Plaid coming soon.</p>
        </DialogContent>
      </Dialog>
    </div>
  );
}
