export const weekDays = ["Mon", "Tue", "Wed", "Thu", "Fri"] as const;
export const weekHours = [9, 10, 11, 12, 13, 14, 15, 16] as const;
export const slotKey = (day: string, hour: number) => `${day}-${hour}`;
export const formatHour = (hour: number) => `${((hour + 11) % 12) + 1}${hour < 12 ? " AM" : " PM"}`;
