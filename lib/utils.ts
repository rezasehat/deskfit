import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

export function round(value: number, precision = 0) {
  const factor = 10 ** precision;
  return Math.round(value * factor) / factor;
}

export function formatNumber(value: number) {
  return new Intl.NumberFormat("id-ID").format(value);
}

export function formatDate(input: string) {
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
  }).format(new Date(input));
}

export function formatDateTime(input: string) {
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(input));
}

export function formatTime(value: string) {
  return value.slice(0, 5);
}

export function getTodayKey() {
  return new Date().toISOString().slice(0, 10);
}

export function addDays(date: Date, days: number) {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

export function minutesBetween(start: string, end: string) {
  const [startHour, startMinute] = start.split(":").map(Number);
  const [endHour, endMinute] = end.split(":").map(Number);
  const startTotal = startHour * 60 + startMinute;
  const endTotal = endHour * 60 + endMinute;
  return endTotal >= startTotal ? endTotal - startTotal : 24 * 60 - startTotal + endTotal;
}

export function hoursBetween(start: string, end: string) {
  return round(minutesBetween(start, end) / 60, 1);
}

export function getInitials(name: string) {
  return name
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

export function getCountdownText(windowStart: string, windowEnd: string) {
  const now = new Date();
  const [openHour, openMinute] = windowStart.split(":").map(Number);
  const [closeHour, closeMinute] = windowEnd.split(":").map(Number);
  const open = new Date(now);
  const close = new Date(now);
  open.setHours(openHour, openMinute, 0, 0);
  close.setHours(closeHour, closeMinute, 0, 0);

  const diff = now < open ? open.getTime() - now.getTime() : close.getTime() - now.getTime();
  const absMinutes = Math.max(0, Math.round(diff / 60000));
  const hours = Math.floor(absMinutes / 60);
  const minutes = absMinutes % 60;

  if (now < open) {
    return `Jendela makan buka ${hours}j ${minutes}m lagi`;
  }

  if (now <= close) {
    return `Jendela makan tutup ${hours}j ${minutes}m lagi`;
  }

  return "Jendela makan hari ini sudah selesai";
}
