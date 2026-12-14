"use client"

import { Applied } from "./SmartPtMatching"
import { useState, useContext } from "react"

import { DatePickerInput } from "@/components/DatePickerInput"
import { TimeSelectInput } from "@/components/TimeSelectInput"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"

type TrainerOption = {
  value: string
  label: string
}

type ManagerTrainerSelectProps = {
  name: string
  trainers: TrainerOption[]
}

type ManagerTimeSelectProps = {
  name: string
  defaultValue?: string
  placeholder: string
}

type ManagerScheduleDatePickerProps = {
  name: string
}

function getTodayInputValue() {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Ho_Chi_Minh",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date())
  const values = Object.fromEntries(
    parts.map((part) => [part.type, part.value])
  )

  return `${values.year}-${values.month}-${values.day}`
}

export function ManagerTrainerSelect(props: ManagerTrainerSelectProps) {
  const draft = useContext(Applied)
  return <ManagerTrainerSelectField key={draft?.revision} {...props} />
}
function ManagerTrainerSelectField({
  name,
  trainers,
}: ManagerTrainerSelectProps) {
  const [value, setValue] = useState(
    useContext(Applied)?.row.id ?? trainers[0]?.value ?? ""
  )

  return (
    <>
      <input type="hidden" name={name} value={value} />
      <Select
        value={value}
        onValueChange={setValue}
        disabled={!trainers.length}
      >
        <SelectTrigger id={name} className="w-full">
          <SelectValue placeholder="Select trainer" />
        </SelectTrigger>
        <SelectContent>
          <SelectGroup>
            {trainers.map((trainer) => (
              <SelectItem key={trainer.value} value={trainer.value}>
                {trainer.label}
              </SelectItem>
            ))}
          </SelectGroup>
        </SelectContent>
      </Select>
    </>
  )
}

export function ManagerScheduleDatePicker(
  props: ManagerScheduleDatePickerProps
) {
  const draft = useContext(Applied)
  return <ManagerScheduleDatePickerField key={draft?.revision} {...props} />
}
function ManagerScheduleDatePickerField({
  name,
}: ManagerScheduleDatePickerProps) {
  const [date, setDate] = useState(useContext(Applied)?.row.start ?? "")
  const today = getTodayInputValue()

  return (
    <DatePickerInput
      id={name}
      name={name}
      value={date}
      onChange={setDate}
      ariaLabel="Schedule start date"
      min={today}
      required
    />
  )
}

export function ManagerTimeSelect(props: ManagerTimeSelectProps) {
  const draft = useContext(Applied)
  return <ManagerTimeSelectField key={draft?.revision} {...props} />
}
function ManagerTimeSelectField({
  name,
  defaultValue = "",
  placeholder,
}: ManagerTimeSelectProps) {
  const draft = useContext(Applied)
  const slot = draft?.row.slots.find((s) => s.day === Number(name.slice(-1)))
  return (
    <TimeSelectInput
      name={name}
      defaultValue={
        draft
          ? name.startsWith("slotStart")
            ? slot?.start_time
            : slot?.end_time
          : defaultValue
      }
      placeholder={placeholder}
    />
  )
}
