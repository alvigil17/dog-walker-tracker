import { weatherDescription } from "./helpers.js";

/** Get city weather from Open-Meteo. */
export class WeatherService
{
    constructor(fetcher = globalThis.fetch.bind(globalThis))
    {
        this.fetcher = fetcher;
    }

    async getCurrentWeather(city)
    {
        const search = city.trim();

        if (!search)
        {
            throw new Error("Type a city name first.");
        }

        const placeUrl = new URL("https://geocoding-api.open-meteo.com/v1/search");
        placeUrl.searchParams.set("name", search);
        placeUrl.searchParams.set("count", "1");
        placeUrl.searchParams.set("language", "en");
        placeUrl.searchParams.set("format", "json");

        const placeResponse = await this.fetcher(placeUrl);

        if (!placeResponse.ok)
        {
            throw new Error("The city search did not work. Try again in a moment.");
        }

        const placeData = await placeResponse.json();
        const place = placeData.results?.[0];

        if (!place)
        {
            throw new Error("I could not find that city. Check the spelling and try again.");
        }

        const weatherUrl = new URL("https://api.open-meteo.com/v1/forecast");
        weatherUrl.searchParams.set("latitude", String(place.latitude));
        weatherUrl.searchParams.set("longitude", String(place.longitude));
        weatherUrl.searchParams.set("current", "temperature_2m,apparent_temperature,weather_code,wind_speed_10m");
        weatherUrl.searchParams.set("temperature_unit", "fahrenheit");
        weatherUrl.searchParams.set("wind_speed_unit", "mph");
        weatherUrl.searchParams.set("timezone", "auto");

        const weatherResponse = await this.fetcher(weatherUrl);

        if (!weatherResponse.ok)
        {
            throw new Error("The weather could not be loaded. Try again in a moment.");
        }

        const weatherData = await weatherResponse.json();
        const current = weatherData.current;

        if (!current)
        {
            throw new Error("The weather service did not send current conditions.");
        }

        return {
            location: [place.name, place.admin1, place.country].filter(Boolean).join(", "),
            temperature: Math.round(current.temperature_2m),
            feelsLike: Math.round(current.apparent_temperature),
            windSpeed: Math.round(current.wind_speed_10m),
            description: weatherDescription(current.weather_code),
            updatedAt: current.time,
            timezone: weatherData.timezone || ""
        };
    }
}
