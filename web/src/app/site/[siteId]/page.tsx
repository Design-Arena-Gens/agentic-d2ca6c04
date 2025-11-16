"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Chat } from "@/components/ai/Chat";
import { loadDb, saveDb, type Site, type Incident, type Audit, type Hazard, generateId } from "@/lib/storage";

export default function SitePage() {
  const params = useParams<{ siteId: string }>();
  const router = useRouter();
  const [dbVersion, setDbVersion] = useState(0);
  const [site, setSite] = useState<Site | undefined>();

  useEffect(() => {
    const db = loadDb();
    const s = db.sites.find((x) => x.id === params.siteId);
    if (!s) {
      router.replace("/");
      return;
    }
    setSite(s);
  }, [params.siteId, dbVersion, router]);

  useMemo(() => loadDb(), [dbVersion]);

  if (!site) return null;

  function updateDb(mutator: (draft: ReturnType<typeof loadDb>) => void) {
    const next = loadDb();
    mutator(next);
    saveDb(next);
    setDbVersion((v) => v + 1);
  }

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-40 border-b border-[--color-border] bg-[--color-card]/70 backdrop-blur">
        <div className="container flex h-14 items-center gap-3">
          <Link href="/" className="text-sm text-[--color-muted-foreground]">? Back</Link>
          <div className="h-6 w-6 rounded bg-[--color-primary]" />
          <div className="flex items-baseline gap-2">
            <h1 className="text-lg font-semibold">{site.name}</h1>
            <Badge variant="secondary">EHS Site</Badge>
          </div>
          <div className="ml-auto text-xs text-[--color-muted-foreground]">
            {site.location ?? "Location n/a"}
            {typeof site.acres === "number" ? ` ? ${site.acres} acres` : ""}
          </div>
        </div>
      </header>

      <main className="container py-6">
        <Tabs defaultValue="chat">
          <TabsList>
            <TabsTrigger value="chat">AI</TabsTrigger>
            <TabsTrigger value="incidents">Incidents</TabsTrigger>
            <TabsTrigger value="audits">Audits</TabsTrigger>
            <TabsTrigger value="hazards">Hazards</TabsTrigger>
            <TabsTrigger value="crews">Crews</TabsTrigger>
            <TabsTrigger value="equipment">Equipment</TabsTrigger>
            <TabsTrigger value="conditions">Conditions</TabsTrigger>
            <TabsTrigger value="analytics">Analytics</TabsTrigger>
          </TabsList>

          <TabsContent value="chat">
            <Card>
              <CardHeader>
                <CardTitle>Chat with your EHS copilot</CardTitle>
                <CardDescription>
                  Ask for compliance plans, audit checklists, or log incidents by voice.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Chat
                  siteId={site.id}
                  onApply={(a) => {
                    updateDb((db) => {
                      if (a.type === "incident") {
                        db.incidents.push({
                          id: generateId(),
                          siteId: site.id,
                          date: new Date().toISOString(),
                          ...(a.payload as Partial<Incident>),
                        } as Incident);
                      }
                      if (a.type === "audit") {
                        db.audits.push({
                          id: generateId(),
                          siteId: site.id,
                          date: new Date().toISOString(),
                          ...(a.payload as Partial<Audit>),
                        } as Audit);
                      }
                      if (a.type === "hazard") {
                        db.hazards.push({
                          id: generateId(),
                          siteId: site.id,
                          ...(a.payload as Partial<Hazard>),
                        } as Hazard);
                      }
                    });
                  }}
                />
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="incidents">
            <IncidentsPanel siteId={site.id} forceRefresh={() => setDbVersion((v) => v + 1)} />
          </TabsContent>
          <TabsContent value="audits">
            <AuditsPanel siteId={site.id} forceRefresh={() => setDbVersion((v) => v + 1)} />
          </TabsContent>
          <TabsContent value="hazards">
            <HazardsPanel siteId={site.id} forceRefresh={() => setDbVersion((v) => v + 1)} />
          </TabsContent>
          <TabsContent value="crews">
            <CrewsPanel siteId={site.id} forceRefresh={() => setDbVersion((v) => v + 1)} />
          </TabsContent>
          <TabsContent value="equipment">
            <EquipmentPanel siteId={site.id} forceRefresh={() => setDbVersion((v) => v + 1)} />
          </TabsContent>
          <TabsContent value="conditions">
            <ConditionsPanel siteId={site.id} forceRefresh={() => setDbVersion((v) => v + 1)} />
          </TabsContent>
          <TabsContent value="analytics">
            <AnalyticsPanel siteId={site.id} />
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}

function SectionShell({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        {description ? <CardDescription>{description}</CardDescription> : null}
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  );
}

function IncidentsPanel({ siteId, forceRefresh }: { siteId: string; forceRefresh(): void }) {
  const db = loadDb();
  const items = db.incidents.filter((i) => i.siteId === siteId);
  const [title, setTitle] = useState("");
  const [severity, setSeverity] = useState<"low" | "medium" | "high">("low");
  const [description, setDescription] = useState("");

  function add() {
    const next = loadDb();
    next.incidents.push({
      id: generateId(),
      siteId,
      date: new Date().toISOString(),
      title: title || "Untitled incident",
      description,
      severity,
    });
    saveDb(next);
    setTitle("");
    setDescription("");
    setSeverity("low");
    forceRefresh();
  }

  return (
    <SectionShell title="Incidents" description="Record, track, and resolve incidents.">
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-3">
          <Input placeholder="Title" value={title} onChange={(e) => setTitle(e.target.value)} />
          <Textarea placeholder="What happened?" value={description} onChange={(e) => setDescription(e.target.value)} />
          <div className="flex items-center gap-2 text-sm">
            <label>Severity</label>
            <select
              className="h-10 rounded-md border border-[--color-border] bg-transparent px-3 text-sm"
              value={severity}
              onChange={(e) => setSeverity(e.target.value as any)}
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
            <Button onClick={add} className="ml-auto">Add incident</Button>
          </div>
        </div>
        <div className="space-y-3">
          {items.length === 0 && <div className="text-sm text-[--color-muted-foreground]">No incidents yet.</div>}
          {items.map((i) => (
            <div key={i.id} className="rounded-lg border border-[--color-border] p-3">
              <div className="flex items-center justify-between">
                <div className="font-medium">{i.title}</div>
                <Badge variant={i.severity === "high" ? "destructive" : i.severity === "medium" ? "warning" : "success"}>{i.severity}</Badge>
              </div>
              <div className="text-xs text-[--color-muted-foreground]">{new Date(i.date).toLocaleString()}</div>
              <p className="mt-2 text-sm">{i.description}</p>
            </div>
          ))}
        </div>
      </div>
    </SectionShell>
  );
}

function AuditsPanel({ siteId, forceRefresh }: { siteId: string; forceRefresh(): void }) {
  const db = loadDb();
  const items = db.audits.filter((i) => i.siteId === siteId);
  const [auditor, setAuditor] = useState("");
  const [findings, setFindings] = useState("");
  const [status, setStatus] = useState<"open" | "in_progress" | "closed">("open");

  function add() {
    const next = loadDb();
    next.audits.push({
      id: generateId(),
      siteId,
      date: new Date().toISOString(),
      auditor: auditor || "Self",
      findings,
      status,
    });
    saveDb(next);
    setAuditor("");
    setFindings("");
    setStatus("open");
    forceRefresh();
  }

  return (
    <SectionShell title="Audits" description="Plan and track EHS audits.">
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-3">
          <Input placeholder="Auditor" value={auditor} onChange={(e) => setAuditor(e.target.value)} />
          <Textarea placeholder="Findings and notes" value={findings} onChange={(e) => setFindings(e.target.value)} />
          <div className="flex items-center gap-2 text-sm">
            <label>Status</label>
            <select
              className="h-10 rounded-md border border-[--color-border] bg-transparent px-3 text-sm"
              value={status}
              onChange={(e) => setStatus(e.target.value as any)}
            >
              <option value="open">Open</option>
              <option value="in_progress">In progress</option>
              <option value="closed">Closed</option>
            </select>
            <Button onClick={add} className="ml-auto">Add audit</Button>
          </div>
        </div>
        <div className="space-y-3">
          {items.length === 0 && <div className="text-sm text-[--color-muted-foreground]">No audits yet.</div>}
          {items.map((i) => (
            <div key={i.id} className="rounded-lg border border-[--color-border] p-3">
              <div className="flex items-center justify-between">
                <div className="font-medium">{i.auditor}</div>
                <Badge variant={i.status === "closed" ? "success" : i.status === "in_progress" ? "warning" : "secondary"}>{i.status.replace("_", " ")}</Badge>
              </div>
              <div className="text-xs text-[--color-muted-foreground]">{new Date(i.date).toLocaleString()}</div>
              <p className="mt-2 text-sm whitespace-pre-wrap">{i.findings}</p>
            </div>
          ))}
        </div>
      </div>
    </SectionShell>
  );
}

function HazardsPanel({ siteId, forceRefresh }: { siteId: string; forceRefresh(): void }) {
  const db = loadDb();
  const items = db.hazards.filter((i) => i.siteId === siteId);
  const [name, setName] = useState("");
  const [category, setCategory] = useState("Equipment");
  const [control, setControl] = useState("");
  const [risk, setRisk] = useState<"low" | "medium" | "high">("low");

  function add() {
    const next = loadDb();
    next.hazards.push({ id: generateId(), siteId, name, category, control, risk });
    saveDb(next);
    setName("");
    setCategory("Equipment");
    setControl("");
    setRisk("low");
    forceRefresh();
  }

  return (
    <SectionShell title="Hazards" description="Identify hazards and controls.">
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-3">
          <Input placeholder="Hazard" value={name} onChange={(e) => setName(e.target.value)} />
          <Input placeholder="Category" value={category} onChange={(e) => setCategory(e.target.value)} />
          <Textarea placeholder="Control measures" value={control} onChange={(e) => setControl(e.target.value)} />
          <div className="flex items-center gap-2 text-sm">
            <label>Risk</label>
            <select className="h-10 rounded-md border border-[--color-border] bg-transparent px-3 text-sm" value={risk} onChange={(e) => setRisk(e.target.value as any)}>
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
            <Button onClick={add} className="ml-auto">Add hazard</Button>
          </div>
        </div>
        <div className="space-y-3">
          {items.length === 0 && <div className="text-sm text-[--color-muted-foreground]">No hazards yet.</div>}
          {items.map((i) => (
            <div key={i.id} className="rounded-lg border border-[--color-border] p-3">
              <div className="flex items-center justify-between">
                <div className="font-medium">{i.name}</div>
                <Badge variant={i.risk === "high" ? "destructive" : i.risk === "medium" ? "warning" : "success"}>{i.risk}</Badge>
              </div>
              <div className="text-xs text-[--color-muted-foreground]">{i.category}</div>
              <p className="mt-2 text-sm whitespace-pre-wrap">{i.control}</p>
            </div>
          ))}
        </div>
      </div>
    </SectionShell>
  );
}

function CrewsPanel({ siteId, forceRefresh }: { siteId: string; forceRefresh(): void }) {
  const db = loadDb();
  const items = db.crews.filter((i) => i.siteId === siteId);
  const [name, setName] = useState("");
  const [members, setMembers] = useState("0");

  function add() {
    const next = loadDb();
    next.crews.push({ id: generateId(), siteId, name: name || "Crew", members: Number(members) || 0 });
    saveDb(next);
    setName("");
    setMembers("0");
    forceRefresh();
  }

  return (
    <SectionShell title="Crews" description="Manage crews and headcount.">
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-3">
          <Input placeholder="Crew name" value={name} onChange={(e) => setName(e.target.value)} />
          <Input type="number" placeholder="Members" value={members} onChange={(e) => setMembers(e.target.value)} />
          <Button onClick={add}>Add crew</Button>
        </div>
        <div className="space-y-3">
          {items.length === 0 && <div className="text-sm text-[--color-muted-foreground]">No crews yet.</div>}
          {items.map((i) => (
            <div key={i.id} className="rounded-lg border border-[--color-border] p-3">
              <div className="flex items-center justify-between">
                <div className="font-medium">{i.name}</div>
                <div className="text-sm">{i.members} members</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </SectionShell>
  );
}

function EquipmentPanel({ siteId, forceRefresh }: { siteId: string; forceRefresh(): void }) {
  const db = loadDb();
  const items = db.equipment.filter((i) => i.siteId === siteId);
  const [name, setName] = useState("");
  const [type, setType] = useState("");
  const [date, setDate] = useState("");

  function add() {
    const next = loadDb();
    next.equipment.push({ id: generateId(), siteId, name: name || "Equipment", type: type || "", lastServiceDate: date || undefined });
    saveDb(next);
    setName("");
    setType("");
    setDate("");
    forceRefresh();
  }

  return (
    <SectionShell title="Equipment" description="Track equipment and service dates.">
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-3">
          <Input placeholder="Name" value={name} onChange={(e) => setName(e.target.value)} />
          <Input placeholder="Type" value={type} onChange={(e) => setType(e.target.value)} />
          <Input type="date" placeholder="Last service" value={date} onChange={(e) => setDate(e.target.value)} />
          <Button onClick={add}>Add equipment</Button>
        </div>
        <div className="space-y-3">
          {items.length === 0 && <div className="text-sm text-[--color-muted-foreground]">No equipment yet.</div>}
          {items.map((i) => (
            <div key={i.id} className="rounded-lg border border-[--color-border] p-3">
              <div className="font-medium">{i.name}</div>
              <div className="text-xs text-[--color-muted-foreground]">{i.type}</div>
              {i.lastServiceDate && (
                <div className="text-sm">Last serviced: {new Date(i.lastServiceDate).toLocaleDateString()}</div>
              )}
            </div>
          ))}
        </div>
      </div>
    </SectionShell>
  );
}

function ConditionsPanel({ siteId, forceRefresh }: { siteId: string; forceRefresh(): void }) {
  const db = loadDb();
  const items = db.conditions.filter((i) => i.siteId === siteId);
  const [weather, setWeather] = useState("");
  const [notes, setNotes] = useState("");

  function add() {
    const next = loadDb();
    next.conditions.push({ id: generateId(), siteId, date: new Date().toISOString(), weather, fieldNotes: notes || undefined });
    saveDb(next);
    setWeather("");
    setNotes("");
    forceRefresh();
  }

  return (
    <SectionShell title="Conditions" description="Log daily conditions and notes.">
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-3">
          <Input placeholder="Weather" value={weather} onChange={(e) => setWeather(e.target.value)} />
          <Textarea placeholder="Field notes" value={notes} onChange={(e) => setNotes(e.target.value)} />
          <Button onClick={add}>Add entry</Button>
        </div>
        <div className="space-y-3">
          {items.length === 0 && <div className="text-sm text-[--color-muted-foreground]">No conditions logged.</div>}
          {items.map((i) => (
            <div key={i.id} className="rounded-lg border border-[--color-border] p-3">
              <div className="flex items-center justify-between">
                <div className="font-medium">{new Date(i.date).toLocaleString()}</div>
              </div>
              <div className="text-sm">{i.weather}</div>
              {i.fieldNotes && <p className="mt-2 text-sm whitespace-pre-wrap">{i.fieldNotes}</p>}
            </div>
          ))}
        </div>
      </div>
    </SectionShell>
  );
}

function AnalyticsPanel({ siteId }: { siteId: string }) {
  const db = loadDb();
  const incidents = db.incidents.filter((i) => i.siteId === siteId);
  const audits = db.audits.filter((i) => i.siteId === siteId);
  const hazards = db.hazards.filter((i) => i.siteId === siteId);

  const highIncidents = incidents.filter((i) => i.severity === "high").length;
  const openAudits = audits.filter((a) => a.status !== "closed").length;
  const highHazards = hazards.filter((h) => h.risk === "high").length;

  return (
    <SectionShell title="Analytics" description="Quick safety signal for your site.">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <StatCard label="Incidents" value={incidents.length} sub={`${highIncidents} high`} />
        <StatCard label="Audits" value={audits.length} sub={`${openAudits} open`} />
        <StatCard label="Hazards" value={hazards.length} sub={`${highHazards} high risk`} />
      </div>
    </SectionShell>
  );
}

function StatCard({ label, value, sub }: { label: string; value: number; sub?: string }) {
  return (
    <div className="rounded-xl border border-[--color-border] p-5">
      <div className="text-sm text-[--color-muted-foreground]">{label}</div>
      <div className="mt-1 text-3xl font-semibold">{value}</div>
      {sub && <div className="text-xs text-[--color-muted-foreground]">{sub}</div>}
    </div>
  );
}
