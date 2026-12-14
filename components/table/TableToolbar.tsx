"use client"

import { useRef, type ReactNode } from "react"
import { Search, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group"
import { NativeSelect } from "@/components/ui/native-select"
import type { SortOption } from "./SortableTableHead"

interface TableToolbarProps<T extends string> {
  title: string
  titleId?: string
  count: number
  noun: string
  search: string
  placeholder?: string
  onSearchChange: (value: string) => void
  sort: T
  groups: readonly (readonly [string, readonly SortOption<T>[]])[]
  onSortChange: (value: T) => void
  tabs?: ReactNode
  actions?: ReactNode
  children?: ReactNode
}

export function TableToolbar<T extends string>({
  title,
  titleId,
  count,
  noun,
  search,
  placeholder,
  onSearchChange,
  sort,
  groups,
  onSortChange,
  tabs,
  actions,
  children,
}: TableToolbarProps<T>) {
  const input = useRef<HTMLInputElement>(null)
  return (
    <div className="table-toolbar">
      {(tabs || actions) && (
        <div className="table-segments">
          {tabs}
          {actions && <div className="table-actions">{actions}</div>}
        </div>
      )}
      <div className="table-heading">
        <h2
          id={titleId}
          className="flex items-center gap-2 text-[15px] font-semibold"
        >
          {title}
          <span
            aria-live="polite"
            className="rounded-full bg-foreground/[0.06] px-2 text-xs leading-5 text-muted-foreground tabular-nums"
          >
            {count}
          </span>
        </h2>
        <div
          className="table-tools"
          role="group"
          aria-label={title + " filters"}
        >
          <InputGroup className="h-9 rounded-full">
            <InputGroupAddon>
              <Search aria-hidden="true" />
            </InputGroupAddon>
            <InputGroupInput
              ref={input}
              type="search"
              value={search}
              onChange={(event) => onSearchChange(event.target.value)}
              placeholder={placeholder ?? "Search " + noun}
              aria-label={"Search " + noun}
            />
            {search && (
              <Button
                type="button"
                size="icon-sm"
                variant="ghost"
                className="mr-1"
                aria-label="Clear search"
                onClick={() => {
                  onSearchChange("")
                  input.current?.focus()
                }}
              >
                <X />
              </Button>
            )}
          </InputGroup>
          {children}
          <NativeSelect
            aria-label={"Sort " + noun}
            value={sort}
            onChange={(event) => onSortChange(event.target.value as T)}
          >
            {groups.map(([label, options]) =>
              options.map((option) => (
                <option key={option.value} value={option.value}>
                  {label ? label + " · " : ""}
                  {option.label}
                </option>
              ))
            )}
          </NativeSelect>
        </div>
      </div>
    </div>
  )
}
