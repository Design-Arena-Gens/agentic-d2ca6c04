"use client";

import Link from "next/link";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogCloseButton } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useEffect, useState } from "react";
import { loadDb, saveDb, generateId, type Site } from "@/lib/storage";

function HomeClient() {
  const [sites, setSites] = useState<Site[]>([]);
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [location, setLocation] = useState("");
  const [acres, setAcres] = useState<string>("");

  useEffect(() => {
    setSites(loadDb().sites);
  }, []);

  function addSite() {
    const db = loadDb();
    const site: Site = {
      id: generateId(),
      name: name.trim() || "Unnamed Site",
      location: location.trim() || undefined,
      acres: acres ? Number(acres) : undefined,
      createdAt: Date.now(),
    };
    db.sites.push(site);
    saveDb(db);
    setSites(db.sites);
    setOpen(false);
    setName("");
    setLocation("");
    setAcres("");
  }

  return (
    <div className="min-h-screen bg-[--color-background] text-[--color-foreground]">
      <header className="sticky top-0 z-40 w-full border-b border-[--color-border] bg-[--color-card]/70 backdrop-blur">
        <div className="container flex h-14 items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-8 w-8 rounded-lg bg-[--color-primary]" />
            <span className="text-sm font-semibold">Iowa Farm EHS</span>
          </div>
          <div className="flex items-center gap-2">
            <Dialog open={open} onOpenChange={setOpen}>
              <DialogTrigger asChild>
                <Button size="sm">New site</Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Create new site</DialogTitle>
                  <DialogCloseButton />
                </DialogHeader>
                <div className="space-y-3">
                  <div>
                    <label className="mb-1 block text-sm">Name</label>
                    <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g., North 80" />
                  </div>
                  <div>
                    <label className="mb-1 block text-sm">Location</label>
                    <Input value={location} onChange={(e) => setLocation(e.target.value)} placeholder="City, IA" />
                  </div>
                  <div>
                    <label className="mb-1 block text-sm">Acres</label>
                    <Input type="number" value={acres} onChange={(e) => setAcres(e.target.value)} placeholder="Optional" />
                  </div>
                  <div className="pt-2"><Button onClick={addSite}>Create site</Button></div>
                </div>
              </DialogContent>
            </Dialog>
          </div>
        </div>
      </header>

      <main className="container py-8">
        <div className="mb-6">
          <h1 className="text-2xl font-semibold">Your sites</h1>
          <p className="text-sm text-[--color-muted-foreground]">Manage EHS across fields, barns, and facilities.</p>
        </div>
        {sites.length === 0 ? (
          <Card>
            <CardHeader>
              <CardTitle>No sites yet</CardTitle>
              <CardDescription>Create your first site to begin EHS planning and auditing.</CardDescription>
            </CardHeader>
            <CardContent>
              <Button onClick={() => setOpen(true)}>Add a site</Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {sites.map((s) => (
              <Link key={s.id} href={`/site/${s.id}`}>
                <Card className="transition hover:shadow">
                  <CardHeader>
                    <CardTitle>{s.name}</CardTitle>
                    <CardDescription>
                      {s.location ? `${s.location}` : "Location not set"}
                      {typeof s.acres === "number" ? ` ? ${s.acres} acres` : ""}
                    </CardDescription>
                  </CardHeader>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}

export default function Page() {
  return <HomeClient />;
}
