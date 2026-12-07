/** @typedef {{ id: string, dogName: string, date: string, minutes: number, notes: string }} WalkRecord */

/** Return today's date in the format used by a date input. */
export function todayAsInputDate()
{
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const day = String(today.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

/** Check that a date is a real calendar date. */
export function isRealDate(value)
{
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value || "");

    if (!match)
    {
        return false;
    }

    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);
    const date = new Date(year, month - 1, day, 12);

    return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
}

/** Return the current week in the format used by a week input. */
export function currentWeekValue(date = new Date())
{
    const thursday = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
    const weekday = thursday.getUTCDay() || 7;
    thursday.setUTCDate(thursday.getUTCDate() + 4 - weekday);

    const yearStart = new Date(Date.UTC(thursday.getUTCFullYear(), 0, 1));
    const weekNumber = Math.ceil(((thursday.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);

    return `${thursday.getUTCFullYear()}-W${String(weekNumber).padStart(2, "0")}`;
}

/** Get the seven date strings for an ISO week, Monday through Sunday. */
export function getWeekDates(weekValue)
{
    const match = /^(\d{4})-W(\d{2})$/.exec(weekValue || "");

    if (!match)
    {
        return getWeekDates(currentWeekValue());
    }

    const year = Number(match[1]);
    const week = Number(match[2]);
    const januaryFourth = new Date(year, 0, 4);
    const monday = new Date(year, 0, 4);
    const offset = (januaryFourth.getDay() + 6) % 7;
    monday.setDate(januaryFourth.getDate() - offset + (week - 1) * 7);

    return Array.from({ length: 7 }, (_, index) =>
    {
        const day = new Date(monday);
        day.setDate(monday.getDate() + index);
        const localYear = day.getFullYear();
        const localMonth = String(day.getMonth() + 1).padStart(2, "0");
        const localDay = String(day.getDate()).padStart(2, "0");
        return `${localYear}-${localMonth}-${localDay}`;
    });
}

/** Show a date in a short, readable way. */
export function formatWalkDate(value)
{
    const date = new Date(`${value}T12:00:00`);

    if (Number.isNaN(date.getTime()))
    {
        return value;
    }

    return new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric", year: "numeric" }).format(date);
}

/** Find the walks that match the name and date boxes. */
export function filterWalks(walks, search, dateFrom, dateTo)
{
    const nameToFind = search.trim().toLowerCase();

    return walks.filter((walk) =>
    {
        const matchesName = walk.dogName.toLowerCase().includes(nameToFind);
        const matchesStart = !dateFrom || walk.date >= dateFrom;
        const matchesEnd = !dateTo || walk.date <= dateTo;

        return matchesName && matchesStart && matchesEnd;
    }).sort((first, second) =>
    {
        return second.date.localeCompare(first.date) || second.id.localeCompare(first.id);
    });
}

/** Make one line of CSV safe to open in a spreadsheet. */
export function csvCell(value)
{
    return `"${String(value ?? "").replaceAll('"', '""')}"`;
}

/** Turn a weather code into a short description. */
export function weatherDescription(code)
{
    if (code === 0) return "Clear sky";
    if ([1, 2].includes(code)) return "Partly cloudy";
    if (code === 3) return "Cloudy";
    if ([45, 48].includes(code)) return "Foggy";
    if ([51, 53, 55, 56, 57].includes(code)) return "Light drizzle";
    if ([61, 63, 65, 66, 67, 80, 81, 82].includes(code)) return "Rain";
    if ([71, 73, 75, 77, 85, 86].includes(code)) return "Snow";
    if ([95, 96, 99].includes(code)) return "Thunderstorms";

    return "Current conditions";
}
