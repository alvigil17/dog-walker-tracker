# Dog Walking Tracker

This page keeps a simple list of dog walks. Add a dog, date, time, and a note. You can change or remove a walk later.

## What it can do

- Save walks in this browser, even after you close the page.
- Find walks by dog name or date.
- Add up minutes for a week and show them in a chart.
- Download the walks on the page as a CSV file for Excel.
- Look up the weather for a city.
- Show a message if a form or saved file has a problem.

## Run it on your computer

1. Install Node.js.
2. Open this folder in a terminal.
3. Run `npm install`.
4. Run `npm run dev`.
5. Open the local link shown in the terminal.

`npm run check` checks the JavaScript with TypeScript. `npm run lint` checks the code style. `npm run build` runs both checks and makes the site files in `dist`.

## How the code fits together

- `index.html` has the form and the spots where the walks go.
- `style.css` changes the colors and layout.
- `src/main.js` connects the buttons and updates the page.
- `src/walk-store.js` keeps the walk list and saves it in the browser.
- `src/helpers.js` has small jobs like finding a week and making the CSV.
- `src/weather-service.js` looks up a city and gets its current weather.
- `public/walks.json` has a few example walks for a new user.

The walk list is kept inside the store function. Other parts of the page ask the store to add, change, or remove a walk. They do not change the saved list by themselves. This is a closure: the function keeps its own list between button clicks.

The `WeatherService` class groups the weather steps together. Its `getCurrentWeather` method is on the class prototype, so each weather service can use the same method.

## What happens when the page runs

The browser first reads `index.html` and loads `src/main.js`. Each JavaScript file has its own execution context. That is the little space where the browser keeps the file's names and runs its code.

When someone clicks Add walk, the browser runs the form handler. When the page asks for weather, `fetch` waits for the answer without freezing the page. The browser can still respond to clicks while it waits. When the answer comes back, the event loop lets the waiting code finish and update the weather card.

## Weather data

The weather panel uses the Open-Meteo geocoding and forecast APIs. It shows the source and the time returned for the city. Weather data needs credit, so the page links to [Open-Meteo](https://open-meteo.com/). See the [forecast API guide](https://open-meteo.com/en/docs) and [geocoding API guide](https://open-meteo.com/en/docs/geocoding-api).

## Put it online

The project is set up for Vercel. Import the project, use `npm run build` as the build command, and use `dist` as the output folder.
