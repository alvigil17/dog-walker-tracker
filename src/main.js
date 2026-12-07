import { currentWeekValue, csvCell, filterWalks, formatWalkDate, getWeekDates, isRealDate, todayAsInputDate } from "./helpers.js";
import { createWalkStore } from "./walk-store.js";
import { WeatherService } from "./weather-service.js";

/** @typedef {import("./helpers.js").WalkRecord} WalkRecord */

/** Find a page element by its id. */
function getElement(id)
{
    const element = document.getElementById(id);

    if (!element)
    {
        throw new Error(`The page is missing an element called ${id}.`);
    }

    return element;
}

function getBrowserStorage()
{
    try
    {
        return window.localStorage;
    }
    catch (error)
    {
        console.error("This browser does not allow saved walk data.", error);
        return null;
    }
}

const walkForm = /** @type {HTMLFormElement} */ (getElement("walkForm"));
const dogNameInput = /** @type {HTMLInputElement} */ (getElement("dogName"));
const walkDateInput = /** @type {HTMLInputElement} */ (getElement("walkDate"));
const walkMinutesInput = /** @type {HTMLInputElement} */ (getElement("walkMinutes"));
const walkNotesInput = /** @type {HTMLTextAreaElement} */ (getElement("walkNotes"));
const saveWalkButton = /** @type {HTMLButtonElement} */ (getElement("saveWalkButton"));
const cancelEditButton = /** @type {HTMLButtonElement} */ (getElement("cancelEditButton"));
const formTitle = getElement("formTitle");
const formEyebrow = getElement("formEyebrow");
const formMessage = getElement("formMessage");
const saveStatus = getElement("saveStatus");
const walkList = getElement("walkList");
const walkCount = getElement("walkCount");
const allMinutes = getElement("allMinutes");
const resultCount = getElement("resultCount");
const dogSearchInput = /** @type {HTMLInputElement} */ (getElement("dogSearch"));
const dateFromInput = /** @type {HTMLInputElement} */ (getElement("dateFrom"));
const dateToInput = /** @type {HTMLInputElement} */ (getElement("dateTo"));
const weekPicker = /** @type {HTMLInputElement} */ (getElement("weekPicker"));
const chartDogFilter = /** @type {HTMLSelectElement} */ (getElement("chartDogFilter"));
const weeklyChart = getElement("weeklyChart");
const weekTotal = getElement("weekTotal");
const weekRangeLabel = getElement("weekRangeLabel");
const filterMessage = getElement("filterMessage");
const weatherForm = /** @type {HTMLFormElement} */ (getElement("weatherForm"));
const cityNameInput = /** @type {HTMLInputElement} */ (getElement("cityName"));
const weatherButton = /** @type {HTMLButtonElement} */ (getElement("weatherButton"));
const weatherMessage = getElement("weatherMessage");
const $ = window.jQuery;

const store = createWalkStore(getBrowserStorage());
const weatherService = new WeatherService();
let editingWalkId = "";

/** Show a short note above the form. */
function showFormMessage(message, kind = "info")
{
    formMessage.textContent = message;
    formMessage.className = `message message-${kind}`;
}

function hideFormMessage()
{
    formMessage.textContent = "";
    formMessage.className = "message d-none";
}

function setSaveStatus(saved)
{
    saveStatus.classList.toggle("is-warning", !saved);
    saveStatus.lastElementChild.textContent = saved
        ? "Walks save on this device"
        : "Walks may not stay after refresh";
}

/** Make a small text-only element. */
function makeTextElement(tagName, className, text)
{
    const element = document.createElement(tagName);
    element.className = className;
    element.textContent = text;
    return element;
}

/** Build one walk card without placing user notes into page HTML. */
function makeWalkCard(walk)
{
    const card = document.createElement("article");
    card.className = "walk-card";

    const topRow = document.createElement("div");
    topRow.className = "walk-card-top";

    const dogName = makeTextElement("h3", "walk-dog-name", walk.dogName);
    const minutes = makeTextElement("span", "minutes-pill", `${walk.minutes} min`);
    topRow.append(dogName, minutes);

    const date = makeTextElement("p", "walk-date", formatWalkDate(walk.date));
    const note = makeTextElement("p", "walk-note", walk.notes.trim() || "No notes added.");

    const actions = document.createElement("div");
    actions.className = "walk-actions";

    const editButton = document.createElement("button");
    editButton.type = "button";
    editButton.className = "btn btn-link btn-sm walk-action";
    editButton.dataset.action = "edit";
    editButton.dataset.id = walk.id;
    editButton.textContent = "Edit";
    editButton.setAttribute("aria-label", `Edit ${walk.dogName}'s walk from ${formatWalkDate(walk.date)}`);

    const deleteButton = document.createElement("button");
    deleteButton.type = "button";
    deleteButton.className = "btn btn-link btn-sm text-danger walk-action";
    deleteButton.dataset.action = "delete";
    deleteButton.dataset.id = walk.id;
    deleteButton.textContent = "Delete";
    deleteButton.setAttribute("aria-label", `Delete ${walk.dogName}'s walk from ${formatWalkDate(walk.date)}`);

    actions.append(editButton, deleteButton);
    card.append(topRow, date, note, actions);

    return card;
}

function getFilteredWalks()
{
    return filterWalks(
        store.getAll(),
        dogSearchInput.value,
        dateFromInput.value,
        dateToInput.value
    );
}

function updateDogOptions(walks)
{
    const previousValue = chartDogFilter.value;
    const dogNames = [...new Set(walks.map((walk) => walk.dogName))].sort((first, second) => first.localeCompare(second));
    chartDogFilter.replaceChildren();

    const allDogsOption = document.createElement("option");
    allDogsOption.value = "all";
    allDogsOption.textContent = "All dogs";
    chartDogFilter.append(allDogsOption);

    for (const dogName of dogNames)
    {
        const option = document.createElement("option");
        option.value = dogName;
        option.textContent = dogName;
        chartDogFilter.append(option);
    }

    chartDogFilter.value = dogNames.includes(previousValue) ? previousValue : "all";
}

function renderWalkList()
{
    const allWalks = store.getAll();
    const filteredWalks = getFilteredWalks();
    const fromDate = dateFromInput.value;
    const toDate = dateToInput.value;

    filterMessage.classList.add("d-none");
    filterMessage.textContent = "";
    walkList.replaceChildren();

    if (fromDate && toDate && fromDate > toDate)
    {
        filterMessage.textContent = "The start date should be before the end date.";
        filterMessage.classList.remove("d-none");
    }
    else if (filteredWalks.length === 0)
    {
        const empty = document.createElement("div");
        empty.className = "empty-state";
        empty.append(
            makeTextElement("span", "empty-icon", "🐕"),
            makeTextElement("p", "empty-title", allWalks.length === 0 ? "No walks saved yet" : "No walks match those filters"),
            makeTextElement("p", "empty-copy", allWalks.length === 0
                ? "Add your first walk with the form."
                : "Try another name or date range.")
        );
        walkList.append(empty);
    }
    else
    {
        const fragment = document.createDocumentFragment();

        for (const walk of filteredWalks)
        {
            fragment.append(makeWalkCard(walk));
        }

        walkList.append(fragment);
    }

    walkCount.textContent = String(allWalks.length);
    allMinutes.textContent = String(allWalks.reduce((total, walk) => total + walk.minutes, 0));
    resultCount.textContent = `${filteredWalks.length} ${filteredWalks.length === 1 ? "walk" : "walks"} shown`;
    updateDogOptions(allWalks);
    renderWeekChart(allWalks);
}

function renderWeekChart(walks)
{
    const weekDates = getWeekDates(weekPicker.value);
    const firstDay = weekDates[0];
    const lastDay = weekDates[6];
    const selectedDog = chartDogFilter.value;
    const weekWalks = walks.filter((walk) =>
    {
        const isThisWeek = walk.date >= firstDay && walk.date <= lastDay;
        const isThisDog = selectedDog === "all" || walk.dogName === selectedDog;
        return isThisWeek && isThisDog;
    });

    const dailyMinutes = weekDates.map((date) =>
    {
        return weekWalks
            .filter((walk) => walk.date === date)
            .reduce((total, walk) => total + walk.minutes, 0);
    });

    const total = dailyMinutes.reduce((sum, minutes) => sum + minutes, 0);
    const highestDay = Math.max(...dailyMinutes, 1);
    const dayNames = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
    weekTotal.textContent = String(total);
    weekRangeLabel.textContent = `${formatWalkDate(firstDay)} – ${formatWalkDate(lastDay)}`;
    weeklyChart.setAttribute(
        "aria-label",
        `${selectedDog === "all" ? "All dogs" : selectedDog}: ${total} walking minutes from ${formatWalkDate(firstDay)} to ${formatWalkDate(lastDay)}`
    );
    weeklyChart.replaceChildren();

    for (let index = 0; index < weekDates.length; index += 1)
    {
        const column = document.createElement("div");
        column.className = "chart-day";

        const value = makeTextElement("span", "chart-value", String(dailyMinutes[index]));
        const track = document.createElement("div");
        track.className = "chart-track";
        const bar = document.createElement("div");
        bar.className = dailyMinutes[index] > 0 ? "chart-bar" : "chart-bar chart-bar-empty";
        const height = dailyMinutes[index] > 0 ? Math.max(8, (dailyMinutes[index] / highestDay) * 100) : 5;
        bar.style.height = `${height}%`;
        bar.title = `${dayNames[index]}: ${dailyMinutes[index]} minutes`;
        track.append(bar);

        const day = makeTextElement("span", "chart-day-name", dayNames[index]);
        column.append(value, track, day);
        weeklyChart.append(column);
    }
}

function resetForm()
{
    walkForm.reset();
    walkDateInput.value = todayAsInputDate();
    editingWalkId = "";
    formTitle.textContent = "Add a walk";
    formEyebrow.textContent = "ADD TO YOUR LOG";
    saveWalkButton.textContent = "Add walk";
    cancelEditButton.classList.add("d-none");
}

function readWalkForm()
{
    const dogName = dogNameInput.value.trim();
    const date = walkDateInput.value;
    const minutes = Number(walkMinutesInput.value);
    const notes = walkNotesInput.value.trim();

    if (!dogName)
    {
        showFormMessage("Add the dog's name first.", "error");
        dogNameInput.focus();
        return null;
    }

    if (!isRealDate(date))
    {
        showFormMessage("Choose a real date for the walk.", "error");
        walkDateInput.focus();
        return null;
    }

    if (date > todayAsInputDate())
    {
        showFormMessage("The walk date cannot be in the future.", "error");
        walkDateInput.focus();
        return null;
    }

    if (!Number.isInteger(minutes) || minutes < 1 || minutes > 1440)
    {
        showFormMessage("Enter a whole number from 1 to 1,440 minutes.", "error");
        walkMinutesInput.focus();
        return null;
    }

    if (dogName.length > 50 || notes.length > 400)
    {
        showFormMessage("The dog name or notes are too long.", "error");
        return null;
    }

    return { dogName, date, minutes, notes };
}

function startEditing(walkId)
{
    const walk = store.getAll().find((item) => item.id === walkId);

    if (!walk)
    {
        showFormMessage("I could not find that walk. Refresh the page and try again.", "error");
        return;
    }

    editingWalkId = walk.id;
    dogNameInput.value = walk.dogName;
    walkDateInput.value = walk.date;
    walkMinutesInput.value = String(walk.minutes);
    walkNotesInput.value = walk.notes;
    formTitle.textContent = "Edit this walk";
    formEyebrow.textContent = "UPDATE YOUR LOG";
    saveWalkButton.textContent = "Save changes";
    cancelEditButton.classList.remove("d-none");
    hideFormMessage();
    dogNameInput.focus();
    walkForm.scrollIntoView({ behavior: "smooth", block: "start" });
}

function showWeather(data)
{
    weatherMessage.replaceChildren();
    weatherMessage.className = "weather-message weather-result mt-3";

    const location = makeTextElement("p", "weather-location", data.location);
    const temperature = makeTextElement("p", "weather-temperature", `${data.temperature}°F`);
    const description = makeTextElement("p", "weather-description", data.description);
    const details = makeTextElement("p", "weather-details", `Feels like ${data.feelsLike}°F · Wind ${data.windSpeed} mph`);
    const updated = makeTextElement("p", "weather-updated", `Updated ${data.updatedAt.replace("T", " ")} local time`);
    weatherMessage.append(location, temperature, description, details, updated);
}

async function checkWeather(city)
{
    weatherButton.disabled = true;
    weatherButton.textContent = "Checking…";
    weatherMessage.textContent = "Loading weather…";
    weatherMessage.className = "weather-message mt-3";

    try
    {
        const data = await weatherService.getCurrentWeather(city);
        showWeather(data);
    }
    catch (error)
    {
        weatherMessage.className = "weather-message weather-error mt-3";
        weatherMessage.textContent = error instanceof Error
            ? error.message
            : "The weather could not be loaded. Try again in a moment.";
    }
    finally
    {
        weatherButton.disabled = false;
        weatherButton.textContent = "Check";
    }
}

function downloadWalks()
{
    const walks = getFilteredWalks();

    if (walks.length === 0)
    {
        showFormMessage("There are no walks to download with these filters.", "info");
        return;
    }

    const rows = [
        ["Dog", "Date", "Minutes", "Notes"],
        ...walks.map((walk) => [walk.dogName, walk.date, walk.minutes, walk.notes])
    ];
    const csv = rows.map((row) => row.map(csvCell).join(",")).join("\r\n");
    const blob = new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "dog-walk-history.csv";
    document.body.append(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
}

/** Connect the page controls and load the saved walks. */
async function startApp()
{
    walkDateInput.value = todayAsInputDate();
    weekPicker.value = currentWeekValue();
    const loadResult = await store.initialize();

    if (loadResult.warning)
    {
        showFormMessage(loadResult.warning, "warning");
    }
    else if (loadResult.source === "sample")
    {
        showFormMessage("A couple sample walks are here. Add your own or delete these when you're ready.", "info");
    }

    setSaveStatus(loadResult.saved);
    renderWalkList();

    $(walkForm).on("submit", (event) =>
    {
        event.preventDefault();
        hideFormMessage();

        const details = readWalkForm();

        if (!details)
        {
            return;
        }

        const result = editingWalkId
            ? store.update(editingWalkId, details)
            : store.add(details);

        if (!result.ok)
        {
            showFormMessage("That walk could not be saved. Check the details and try again.", "error");
            return;
        }

        setSaveStatus(result.saved);
        showFormMessage(editingWalkId ? "Walk updated." : "Walk added.", "success");
        resetForm();
        renderWalkList();
    });

    $(cancelEditButton).on("click", () =>
    {
        resetForm();
        hideFormMessage();
    });

    $(walkList).on("click", "[data-action]", function (event)
    {
        const button = /** @type {HTMLElement} */ (event.currentTarget);
        const action = button.dataset.action;
        const id = button.dataset.id || "";

        if (action === "edit")
        {
            startEditing(id);
        }
        else if (action === "delete")
        {
            const walk = store.getAll().find((item) => item.id === id);

            if (walk && window.confirm(`Delete ${walk.dogName}'s walk from ${formatWalkDate(walk.date)}?`))
            {
                const result = store.remove(id);
                setSaveStatus(result.saved);
                renderWalkList();
                showFormMessage("Walk deleted.", "success");
            }
        }
    });

    $(dogSearchInput).on("input", renderWalkList);
    $(dateFromInput).add(dateToInput).on("change", renderWalkList);
    $(weekPicker).add(chartDogFilter).on("change", renderWalkList);

    $(getElement("resetFiltersButton")).on("click", () =>
    {
        dogSearchInput.value = "";
        dateFromInput.value = "";
        dateToInput.value = "";
        renderWalkList();
    });

    $(getElement("downloadButton")).on("click", downloadWalks);

    $(getElement("clearWalksButton")).on("click", () =>
    {
        if (store.getAll().length > 0 && window.confirm("Clear every saved walk from this device?"))
        {
            setSaveStatus(store.clear());
            resetForm();
            renderWalkList();
            showFormMessage("All walks were cleared.", "success");
        }
    });

    $(weatherForm).on("submit", (event) =>
    {
        event.preventDefault();
        void checkWeather(cityNameInput.value);
    });

    void checkWeather(cityNameInput.value);
}

$(startApp);
