/** @typedef {{ id: string, dogName: string, date: string, minutes: number, notes: string }} WalkRecord */

import { isRealDate } from "./helpers.js";

const STORAGE_KEY = "dog-walking-tracker-walks-v1";

function makeId()
{
    if (globalThis.crypto?.randomUUID)
    {
        return globalThis.crypto.randomUUID();
    }

    return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function readRecord(value)
{
    if (!value || typeof value !== "object")
    {
        return null;
    }

    const oldWalk = /** @type {{ dog?: { name?: unknown }, time?: unknown }} */ (value);
    const walk = /** @type {{ id?: unknown, dogName?: unknown, date?: unknown, minutes?: unknown, notes?: unknown }} */ (value);
    const dogName = typeof walk.dogName === "string" ? walk.dogName : oldWalk.dog?.name;
    const minutesValue = walk.minutes ?? oldWalk.time;
    const minutes = Number(minutesValue);

    if (typeof dogName !== "string" || !dogName.trim())
    {
        return null;
    }

    if (typeof walk.date !== "string" || !isRealDate(walk.date))
    {
        return null;
    }

    if (!Number.isInteger(minutes) || minutes < 1 || minutes > 1440)
    {
        return null;
    }

    return {
        id: typeof walk.id === "string" && walk.id ? walk.id : makeId(),
        dogName: dogName.trim(),
        date: walk.date,
        minutes,
        notes: typeof walk.notes === "string" ? walk.notes : ""
    };
}

/** Keep the walk list in one place and save it after each change. */
export function createWalkStore(storage)
{
    /** @type {WalkRecord[]} */
    let walks = [];

    function save()
    {
        if (!storage)
        {
            return false;
        }

        try
        {
            storage.setItem(STORAGE_KEY, JSON.stringify(walks));
            return true;
        }
        catch (error)
        {
            console.error("The walks could not be saved.", error);
            return false;
        }
    }

    return {
        /** Load saved walks first, or the sample walks for a new user. */
        async initialize()
        {
            if (storage)
            {
                try
                {
                    const savedText = storage.getItem(STORAGE_KEY);

                    if (savedText !== null)
                    {
                        const savedData = JSON.parse(savedText);

                        if (!Array.isArray(savedData))
                        {
                            throw new Error("Saved walks were not a list.");
                        }

                        const records = savedData.map(readRecord).filter(Boolean);
                        walks = records;

                        return {
                            source: "saved",
                            saved: true,
                            warning: records.length < savedData.length ? "Some saved walks could not be read." : ""
                        };
                    }
                }
                catch (error)
                {
                    console.error("Saved walks could not be read.", error);
                    walks = [];

                    return {
                        source: "empty",
                        saved: false,
                        warning: "Saved walk data could not be read. You can still add new walks."
                    };
                }
            }

            try
            {
                const response = await fetch("/walks.json");

                if (!response.ok)
                {
                    throw new Error("The sample walks could not be loaded.");
                }

                const sampleData = await response.json();
                walks = Array.isArray(sampleData) ? sampleData.map(readRecord).filter(Boolean) : [];
                const saved = save();

                return { source: "sample", saved, warning: "" };
            }
            catch (error)
            {
                console.error("Sample walks could not be loaded.", error);
                walks = [];
                return { source: "empty", saved: false, warning: "Sample walks could not be loaded. You can still add a walk." };
            }
        },

        /** Return a copy so other parts of the page do not change saved data by mistake. */
        getAll()
        {
            return walks.map((walk) => ({ ...walk }));
        },

        add(details)
        {
            const walk = readRecord({ ...details, id: makeId() });

            if (!walk)
            {
                return { ok: false, saved: false };
            }

            walks.push(walk);
            return { ok: true, saved: save(), walk: { ...walk } };
        },

        update(id, details)
        {
            const index = walks.findIndex((walk) => walk.id === id);

            if (index < 0)
            {
                return { ok: false, saved: false };
            }

            const updatedWalk = readRecord({ ...details, id });

            if (!updatedWalk)
            {
                return { ok: false, saved: false };
            }

            walks[index] = updatedWalk;
            return { ok: true, saved: save() };
        },

        remove(id)
        {
            const before = walks.length;
            walks = walks.filter((walk) => walk.id !== id);
            return { ok: walks.length !== before, saved: save() };
        },

        clear()
        {
            walks = [];
            return save();
        }
    };
}

export { STORAGE_KEY };
