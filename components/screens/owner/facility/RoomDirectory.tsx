"use client"

import { useState } from "react"
import { ArrowUpRight, Search } from "lucide-react"
import type { FacilityRoomView } from "@/app/(main)/facility/data"
import Link from "@/components/WorkspaceLink"
import { ChartSegment } from "@/components/ChartSegment"
import { StatusBadge } from "@/components/StatusBadge"
import { Card, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"

export function RoomDirectory({
  rooms,
}: {
  rooms: (FacilityRoomView & { href: string })[]
}) {
  const [query, setQuery] = useState("")
  const [filter, setFilter] = useState("All")
  const [entering, setEntering] = useState(true)
  const term = query.trim().toLowerCase()
  const visible = rooms.filter(
    (room) =>
      (filter === "All" ||
        room.issueEquipmentCount > 0 ||
        room.status === "maintenance") &&
      [room.name, room.description, room.status]
        .join(" ")
        .toLowerCase()
        .includes(term)
  )
  return (
    <Card id="rooms" className="scroll-mt-24 gap-0 py-0">
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 pt-5">
        <CardTitle>
          Rooms{" "}
          <span
            className="ml-1 text-xs text-muted-foreground"
            aria-live="polite"
          >
            {visible.length}
          </span>
        </CardTitle>
        <ChartSegment
          label="Room list"
          options={["All", "Needs attention"]}
          value={filter}
          onChange={(value) => {
            setEntering(false)
            setFilter(value)
          }}
        />
      </div>
      <div className="relative mx-5 my-4">
        <Search
          aria-hidden
          className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
        />
        <Input
          type="search"
          value={query}
          onChange={(e) => {
            setEntering(false)
            setQuery(e.target.value)
          }}
          aria-label="Search rooms"
          placeholder="Search rooms"
          className="h-10 rounded-full bg-[var(--surface-2)] pl-9"
        />
      </div>
      <ul className="divide-y border-t" data-entering={entering}>
        {visible.map((room, i) => (
          <li key={room.id}>
            <Link
              href={room.href}
              className="group grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-5 py-4 transition-colors hover:bg-[var(--surface-2)] focus-visible:outline-offset-[-3px] sm:grid-cols-[minmax(0,1fr)_minmax(150px,30%)_auto] sm:gap-5"
            >
              <div className="flex min-w-0 items-center gap-3">
                <span
                  aria-hidden
                  className={
                    "hidden size-10 shrink-0 place-items-center rounded-xl text-xs font-semibold sm:grid " +
                    [
                      "bg-chart-2/25",
                      "bg-chart-3/20",
                      "bg-chart-5/20",
                      "bg-chart-4/20",
                    ][i % 4]
                  }
                >
                  {room.name
                    .trim()
                    .split(/\s+/)
                    .slice(0, 2)
                    .map((word) => word[0])
                    .join("")
                    .toUpperCase()}
                </span>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <h3 className="font-semibold wrap-anywhere">{room.name}</h3>
                    <StatusBadge status={room.status} showDot />
                  </div>
                  <p className="mt-1 line-clamp-2 text-xs wrap-anywhere text-muted-foreground">
                    {room.description}
                  </p>
                </div>
              </div>
              <div className="col-start-1 row-start-2 grid gap-2 text-xs tabular-nums sm:col-start-2 sm:row-start-1">
                <div className="flex flex-wrap justify-between gap-1">
                  <span>
                    {room.equipmentCount
                      ? room.activeEquipmentCount +
                        " of " +
                        room.equipmentCount +
                        " active"
                      : "No equipment"}
                  </span>
                  {room.issueEquipmentCount > 0 && (
                    <span className="font-semibold text-warning">
                      {room.issueEquipmentCount}{" "}
                      {room.issueEquipmentCount === 1 ? "issue" : "issues"}
                    </span>
                  )}
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-foreground/10">
                  <div
                    className="facility-bar h-full rounded-full bg-chart-1"
                    style={{
                      width:
                        (room.equipmentCount
                          ? (room.activeEquipmentCount / room.equipmentCount) *
                            100
                          : 0) + "%",
                    }}
                  />
                </div>
              </div>
              <ArrowUpRight
                aria-hidden
                className="col-start-2 row-start-1 size-4 text-muted-foreground group-hover:text-primary sm:col-start-3"
              />
            </Link>
          </li>
        ))}
      </ul>
      {!visible.length && (
        <div className="grid min-h-44 place-content-center gap-2 p-5 text-center text-muted-foreground">
          <p>
            {!rooms.length
              ? "No rooms at this location yet."
              : term
                ? "No rooms match your search."
                : "No rooms need attention."}
          </p>
          {rooms.length > 0 && (
            <button
              type="button"
              className="cursor-pointer text-foreground underline underline-offset-4"
              onClick={() => {
                setQuery("")
                setFilter("All")
              }}
            >
              Show all rooms
            </button>
          )}
        </div>
      )}
    </Card>
  )
}
