"use client";

import { useState, useTransition } from "react";
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  TouchSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { formatEuro, formatHours } from "@/lib/format";
import { DEAL_STAGE_LABEL, DEAL_STAGE_ORDER, type DealStage } from "@/lib/labels";
import { Select } from "@/components/ui/Input";
import { ConfirmForm } from "@/components/ui/ConfirmForm";
import { DealDialog, type CompanyOption } from "@/components/forms/DealDialog";
import { moveDeal, updateDeal, deleteDeal } from "@/actions/deals";

export type DealCard = {
  id: string;
  title: string;
  stage: DealStage;
  companyId: string;
  companyName: string;
  departmentId: string | null;
  departmentName: string | null;
  value: number | null;
  hourlyRate: number | null;
  startDate: string | null;
  endDate: string | null;
  description: string | null;
  hours: number;
};

export function Board({
  deals,
  companies,
}: {
  deals: DealCard[];
  companies: CompanyOption[];
}) {
  const [items, setItems] = useState(deals);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  const [prevDeals, setPrevDeals] = useState(deals);
  if (prevDeals !== deals) {
    setPrevDeals(deals);
    setItems(deals);
  }

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 8 } })
  );

  function change(id: string, stage: DealStage) {
    setItems((prev) => prev.map((d) => (d.id === id ? { ...d, stage } : d)));
    startTransition(() => {
      void moveDeal(id, stage);
    });
  }

  function onDragEnd(ev: DragEndEvent) {
    setActiveId(null);
    const stage = ev.over?.id as DealStage | undefined;
    const id = String(ev.active.id);
    const current = items.find((d) => d.id === id);
    if (stage && current && current.stage !== stage) change(id, stage);
  }

  const active = items.find((d) => d.id === activeId);

  return (
    <DndContext
      sensors={sensors}
      onDragStart={(ev: DragStartEvent) => setActiveId(String(ev.active.id))}
      onDragEnd={onDragEnd}
      onDragCancel={() => setActiveId(null)}
    >
      <div className="flex gap-4 overflow-x-auto pb-4">
        {DEAL_STAGE_ORDER.map((stage) => (
          <Column
            key={stage}
            stage={stage}
            deals={items.filter((d) => d.stage === stage)}
            companies={companies}
            onChange={change}
          />
        ))}
      </div>
      <DragOverlay>
        {active ? (
          <div className="rounded-md border border-slate-300 bg-white p-3 shadow-lg">
            <p className="text-sm font-medium">{active.title}</p>
            <p className="text-xs text-slate-500">{active.companyName}</p>
          </div>
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}

function Column({
  stage,
  deals,
  companies,
  onChange,
}: {
  stage: DealStage;
  deals: DealCard[];
  companies: CompanyOption[];
  onChange: (id: string, stage: DealStage) => void;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: stage });
  const total = deals.reduce((s, d) => s + (d.value ?? 0), 0);
  return (
    <section
      ref={setNodeRef}
      className={cn(
        "min-w-52 flex-1 rounded-lg border bg-slate-100/60 p-3",
        isOver ? "border-teal-500 bg-teal-50" : "border-slate-200"
      )}
    >
      <header className="mb-3 flex items-baseline justify-between">
        <h2 className="text-sm font-semibold">
          {DEAL_STAGE_LABEL[stage]}{" "}
          <span className="font-normal text-slate-500">({deals.length})</span>
        </h2>
        <span className="text-xs text-slate-500">{formatEuro(total)}</span>
      </header>
      <div className="space-y-2">
        {deals.map((d) => (
          <Card key={d.id} deal={d} companies={companies} onChange={onChange} />
        ))}
        {deals.length === 0 ? (
          <p className="py-4 text-center text-xs text-slate-400">Geen trajecten</p>
        ) : null}
      </div>
    </section>
  );
}

function Card({
  deal,
  companies,
  onChange,
}: {
  deal: DealCard;
  companies: CompanyOption[];
  onChange: (id: string, stage: DealStage) => void;
}) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id: deal.id });
  return (
    <div
      ref={setNodeRef}
      className={cn(
        "rounded-md border border-slate-200 bg-white p-3 shadow-sm",
        isDragging && "opacity-40"
      )}
    >
      <div {...listeners} {...attributes} className="cursor-grab touch-manipulation">
        <p className="text-sm font-medium text-slate-900">
          <Link href={`/trajecten/${deal.id}`} className="hover:underline">
            {deal.title}
          </Link>
        </p>
        <p className="text-xs text-slate-500">
          {deal.companyName}
          {deal.departmentName ? ` · ${deal.departmentName}` : ""}
        </p>
        <p className="mt-2 flex justify-between text-xs text-slate-600">
          <span>{formatEuro(deal.value)}</span>
          <span>{formatHours(deal.hours)}</span>
        </p>
      </div>
      <Select
        aria-label="Fase wijzigen"
        className="mt-2 h-8 text-xs"
        value={deal.stage}
        onChange={(e) => onChange(deal.id, e.target.value as DealStage)}
      >
        {DEAL_STAGE_ORDER.map((s) => (
          <option key={s} value={s}>
            {DEAL_STAGE_LABEL[s]}
          </option>
        ))}
      </Select>
      <div className="mt-2 flex justify-end gap-1">
        <DealDialog
          companies={companies}
          action={updateDeal.bind(null, deal.id)}
          trigger={{ label: "Bewerken", variant: "ghost" }}
          title="Traject bewerken"
          defaults={deal}
        />
        <ConfirmForm
          action={deleteDeal}
          hidden={{ id: deal.id }}
          message={`Traject "${deal.title}" verwijderen?`}
          variant="ghost"
        >
          Verwijderen
        </ConfirmForm>
      </div>
    </div>
  );
}
