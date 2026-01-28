// weatherAPI.js
const API_KEY = '9bfdeb9cbe73bcdcf82dccc01fdc42ba';
const BASE_URL = 'https://api.openweathermap.org/data/2.5';

export class WeatherAPI {
    static async searchCity(query) {
        try {
            const response = await fetch(
                `${BASE_URL}/weather?q=${encodeURIComponent(query)}&appid=${API_KEY}&units=metric&lang=ru`
            );
            
            if (!response.ok) {
                if (response.status === 404) {
                    throw new Error('Город не найден');
                } else if (response.status === 401) {
                    throw new Error('Ошибка авторизации API');
                } else if (response.status === 429) {
                    throw new Error('Слишком много запросов. Попробуйте позже.');
                } else {
                    throw new Error(`Ошибка сервера: ${response.status}`);
                }
            }
            
            const data = await response.json();
            
            // Проверяем, что получили корректные данные
            if (!data || !data.name || !data.sys || !data.weather) {
                throw new Error('Неверный формат данных от сервера');
            }
            
            return {
                id: data.id,
                name: data.name,
                country: data.sys.country,
                coord: data.coord,
                temp: Math.round(data.main.temp),
                feels_like: Math.round(data.main.feels_like),
                description: data.weather[0].description,
                humidity: data.main.humidity,
                pressure: Math.round(data.main.pressure),
                wind: Math.round(data.wind.speed),
                visibility: data.visibility ? Math.round(data.visibility / 1000) : 10,
                icon: data.weather[0].icon,
                sunrise: data.sys.sunrise,
                sunset: data.sys.sunset
            };
        } catch (error) {
            console.error('API Error:', error);
            
            // Если это сетевой ошибка
            if (error.name === 'TypeError' && error.message.includes('Failed to fetch')) {
                throw new Error('Ошибка сети. Проверьте подключение к интернету.');
            }
            
            // Пробрасываем ошибку дальше
            throw error;
        }
    }

    static async getWeatherByCoords(lat, lon) {
    try {
        const response = await fetch(
            `${BASE_URL}/forecast?lat=${lat}&lon=${lon}&appid=${API_KEY}&units=metric&lang=ru`
        );
        
        if (!response.ok) {
            throw new Error('Ошибка получения прогноза');
        }
        
        const data = await response.json();
        
        // Обрабатываем прогноз
        const processedForecast = this.processForecastData(data);
        const hourlyForecast = this.processHourlyForecast(data);
        
        return {
            current: {
                temp: Math.round(data.list[0].main.temp),
                feels_like: Math.round(data.list[0].main.feels_like),
                description: data.list[0].weather[0].description,
                humidity: data.list[0].main.humidity,
                pressure: Math.round(data.list[0].main.pressure),
                wind: Math.round(data.list[0].wind.speed),
                icon: data.list[0].weather[0].icon,
                visibility: data.list[0].visibility ? Math.round(data.list[0].visibility / 1000) : 10,
                dt: data.list[0].dt,
                sunrise: data.city.sunrise,
                sunset: data.city.sunset
            },
            forecast: processedForecast,
            hourly: hourlyForecast,
            city: data.city,
            rawForecastList: data.list
        };
    } catch (error) {
        console.error('Geolocation API Error:', error);
        throw error;
    }
}

    static processHourlyForecast(data) {
        const hourly = [];
        const now = new Date();
        
        for (let i = 0; i < Math.min(8, data.list.length); i++) {
            const item = data.list[i];
            const date = new Date(item.dt * 1000);
            
            const time = date.getHours().toString().padStart(2, '0') + ':00';
            
            hourly.push({
                time: time,
                temp: Math.round(item.main.temp),
                feels_like: Math.round(item.main.feels_like),
                icon: item.weather[0].icon,
                description: item.weather[0].description,
                humidity: item.main.humidity,
                wind: Math.round(item.wind.speed),
                dt: item.dt
            });
        }
        
        return hourly;
    }
    static getMostCommonIcon(icons) {
        const counts = {};
        icons.forEach(icon => {
            counts[icon] = (counts[icon] || 0) + 1;
        });
        
        return Object.keys(counts).reduce((a, b) => 
            counts[a] > counts[b] ? a : b
        );
    }

    static getMostCommonDescription(descriptions) {
        const counts = {};
        descriptions.forEach(desc => {
            counts[desc] = (counts[desc] || 0) + 1;
        });
        
        return Object.keys(counts).reduce((a, b) => 
            counts[a] > counts[b] ? a : b
        );
    }

    static processForecastData(data) {
        const dailyForecast = {};
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        
        data.list.forEach(item => {
            const date = new Date(item.dt * 1000);
            const dayKey = date.toLocaleDateString('ru-RU', { 
                year: 'numeric', 
                month: 'numeric', 
                day: 'numeric' 
            });
            
            if (!dailyForecast[dayKey]) {
                dailyForecast[dayKey] = {
                    date: date,
                    temps: [],
                    feels_like: [],
                    humidity: [],
                    pressure: [],
                    wind: [],
                    icons: [],
                    descriptions: []
                };
            }
            
            dailyForecast[dayKey].temps.push(item.main.temp);
            dailyForecast[dayKey].feels_like.push(item.main.feels_like);
            dailyForecast[dayKey].humidity.push(item.main.humidity);
            dailyForecast[dayKey].pressure.push(item.main.pressure);
            dailyForecast[dayKey].wind.push(item.wind.speed);
            dailyForecast[dayKey].icons.push(item.weather[0].icon);
            dailyForecast[dayKey].descriptions.push(item.weather[0].description);
        });
        
        const forecastArray = [];
        const dayNames = ['Сегодня', 'Завтра'];
        
        const dayKeys = Object.keys(dailyForecast).slice(0, 5);
        
        dayKeys.forEach((dayKey, index) => {
            const dayData = dailyForecast[dayKey];
            const temps = dayData.temps;
            const minTemp = Math.round(Math.min(...temps));
            const maxTemp = Math.round(Math.max(...temps));
            
            const avgFeelsLike = Math.round(dayData.feels_like.reduce((a, b) => a + b) / dayData.feels_like.length);
            const avgHumidity = Math.round(dayData.humidity.reduce((a, b) => a + b) / dayData.humidity.length);
            const avgWind = Math.round(dayData.wind.reduce((a, b) => a + b) / dayData.wind.length);
            
            const mostCommonIcon = this.getMostCommonIcon(dayData.icons);
            const mostCommonDescription = this.getMostCommonDescription(dayData.descriptions);
            
            forecastArray.push({
                dayName: index < 2 ? dayNames[index] : dayData.date.toLocaleDateString('ru-RU', { weekday: 'short' }),
                minTemp: minTemp,
                maxTemp: maxTemp,
                avgFeelsLike: avgFeelsLike,
                avgHumidity: avgHumidity,
                avgWind: avgWind,
                icon: mostCommonIcon,
                description: mostCommonDescription,
                date: dayKey
            });
        });
        
        return forecastArray;
}};
