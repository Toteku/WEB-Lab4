// lab4.js - полная версия с модальным окном геолокации
import { WeatherAPI } from './weatherAPI.js';
import { CityCollection } from './cityCollection.js';
import { SearchManager } from './searchManager.js';
import { CollectionManager } from './collectionManager.js';

// API ключ для автодополнения (должен совпадать с ключом в weatherAPI.js)
const API_KEY = '9bfdeb9cbe73bcdcf82dccc01fdc42ba';

document.addEventListener('DOMContentLoaded', async function() {
    const cityCollection = new CityCollection();
    const searchManager = new SearchManager(cityCollection);
    const collectionManager = new CollectionManager(cityCollection);
    
    // Делаем searchManager доступным глобально для использования showError
    window.searchManager = searchManager;
    
    await collectionManager.init();
    
    // Элементы DOM
    const searchInput = document.getElementById('search-input');
    const searchBtn = document.getElementById('search-btn');
    const cityName = document.getElementById('city-name');
    const currentTemp = document.getElementById('current-temp');
    const feelsTemp = document.getElementById('feels-temp');
    const todayMin = document.getElementById('today-min');
    const todayMax = document.getElementById('today-max');
    const humidity = document.getElementById('humidity');
    const pressure = document.getElementById('pressure');
    const uvIndex = document.getElementById('uv-index');
    const windSpeed = document.getElementById('wind-speed');
    const precipitation = document.getElementById('precipitation');
    const visibility = document.getElementById('visibility');
    const weatherDesc = document.getElementById('weather-desc');
    const currentDate = document.getElementById('current-date');
    const collectionCounter = document.getElementById('collection-counter');
    const manageCollectionBtn = document.getElementById('manage-collection');
    const prevBtn = document.querySelector('.nav-btn.left');
    const nextBtn = document.querySelector('.nav-btn.right');

    // Кэш прогнозов
    let cityForecasts = new Map();

    // Инициализация поиска
    searchManager.initSearch(searchInput, searchBtn);

    // Настройка навигации
    if (prevBtn && nextBtn) {
        prevBtn.addEventListener('click', showPrevCity);
        nextBtn.addEventListener('click', showNextCity);
    }

    // Кнопка управления коллекцией
    if (manageCollectionBtn) {
        manageCollectionBtn.addEventListener('click', () => {
            collectionManager.show();
        });
    }

    // Обновление счетчика коллекции
    window.updateCollectionCounter = function() {
        try {
            const cities = cityCollection.getAllCities();
            const currentIndex = cityCollection.collection.currentIndex;
            const total = cities.length;
            
            if (collectionCounter) {
                const counterText = total > 0 ? 
                    `${currentIndex + 1}/${total}` : '0/0';
                
                collectionCounter.classList.add('counter-update');
                collectionCounter.textContent = counterText;
                
                setTimeout(() => {
                    collectionCounter.classList.remove('counter-update');
                }, 500);
            }
            
            if (prevBtn && nextBtn) {
                const showNav = total > 1;
                prevBtn.style.display = showNav ? 'flex' : 'none';
                nextBtn.style.display = showNav ? 'flex' : 'none';
            }
            
        } catch (error) {
            console.error('Ошибка при обновлении счетчика:', error);
            if (collectionCounter) {
                collectionCounter.textContent = '0/0';
            }
        }
    };

    // Функция для обновления списка в модалке коллекции
    window.updateCollectionModal = function() {
        if (collectionManager) {
            collectionManager.updateCollectionList();
        }
    };

    // Функция обновления интерфейса
    async function updateUI(cityData, forecastData = null) {
        if (!cityData) return;
        
        if (forecastData) {
            cityForecasts.set(cityData.id, forecastData);
        } else {
            forecastData = await loadForecastForCity(cityData);
        }
        
        // Обновляем основную информацию
        cityName.textContent = `${cityData.name}, ${cityData.country}`;
        currentTemp.textContent = `${cityData.temp}°C`;
        feelsTemp.textContent = `${cityData.feels_like}°C`;
        humidity.textContent = `${cityData.humidity}%`;
        pressure.textContent = `${cityData.pressure} hPa`;
        windSpeed.textContent = `${cityData.wind} м/с`;
        weatherDesc.textContent = cityData.description;
        visibility.textContent = `${cityData.visibility || 10} км`;
        
        updateDateTime(cityData);
        updateWeatherIcon(cityData.icon);
        
        if (forecastData) {
            updateForecastDays(forecastData.forecast);
            updateHourlyForecast(forecastData.hourly);
            
            if (forecastData.current) {
                uvIndex.textContent = forecastData.current.uv || calculateUVIndex(forecastData);
                precipitation.textContent = `${forecastData.current.precipitation || calculatePrecipitation(forecastData)} мм`;
            }
        }
        
        window.updateCollectionCounter();
    }

    async function loadForecastForCity(cityData) {
        try {
            if (cityForecasts.has(cityData.id)) {
                return cityForecasts.get(cityData.id);
            }
            
            const forecastData = await WeatherAPI.getWeatherByCoords(
                cityData.coord.lat,
                cityData.coord.lon
            );
            
            cityForecasts.set(cityData.id, forecastData);
            return forecastData;
        } catch (error) {
            console.error('Ошибка загрузки прогноза:', error);
            return null;
        }
    }

    // Вспомогательные функции
    function updateDateTime(cityData) {
        const now = new Date();
        const options = { 
            weekday: 'long', 
            day: 'numeric', 
            month: 'long'
        };
        currentDate.textContent = now.toLocaleDateString('ru-RU', options);
    }

    function updateForecastDays(forecast) {
        const dayCards = document.querySelectorAll('.day-card');
        
        dayCards.forEach((card, index) => {
            if (forecast && forecast[index]) {
                const day = forecast[index];
                const dayName = card.querySelector('.day-name');
                const minTemp = card.querySelector('.min-temp');
                const maxTemp = card.querySelector('.max-temp');
                
                const oldIcon = card.querySelector('.day-icon');
                if (oldIcon) oldIcon.remove();
                
                if (dayName) dayName.textContent = day.dayName;
                if (minTemp) minTemp.textContent = `${day.minTemp}°`;
                if (maxTemp) maxTemp.textContent = `${day.maxTemp}°`;
                
                const iconHtml = `<div class="day-icon"><i class="${getIconClass(day.icon)}"></i></div>`;
                dayName.insertAdjacentHTML('afterend', iconHtml);
                
                if (index === 0) {
                    todayMin.textContent = `${day.minTemp}°`;
                    todayMax.textContent = `${day.maxTemp}°`;
                }
            } else {
                const dayName = card.querySelector('.day-name');
                const minTemp = card.querySelector('.min-temp');
                const maxTemp = card.querySelector('.max-temp');
                const oldIcon = card.querySelector('.day-icon');
                
                if (dayName) dayName.textContent = ['Сегодня', 'Завтра', 'Ср', 'Чт', 'Пт'][index] || '--';
                if (minTemp) minTemp.textContent = '--°';
                if (maxTemp) maxTemp.textContent = '--°';
                if (oldIcon) oldIcon.remove();
                
                if (index === 0) {
                    todayMin.textContent = '--°';
                    todayMax.textContent = '--°';
                }
            }
        });
    }

    function updateHourlyForecast(hourly) {
        let hourlySlider = document.getElementById('hourly-slider');
        if (!hourlySlider) {
            createHourlyContainer();
            hourlySlider = document.getElementById('hourly-slider');
        }
        
        if (!hourlySlider) return;
        
        hourlySlider.innerHTML = '';
        
        if (hourly && hourly.length > 0) {
            hourly.forEach((hour, index) => {
                const isCurrent = index === 0;
                const hourElement = document.createElement('div');
                hourElement.className = `hourly-item ${isCurrent ? 'current' : ''}`;
                
                hourElement.innerHTML = `
                    <div class="hourly-time">${hour.time}</div>
                    <div class="hourly-icon"><i class="${getIconClass(hour.icon)}"></i></div>
                    <div class="hourly-temp">${hour.temp}°</div>
                    <div class="hourly-details">
                        <div>💨 ${hour.wind} м/с</div>
                        <div>💧 ${hour.humidity}%</div>
                    </div>
                `;
                
                hourlySlider.appendChild(hourElement);
            });
        } else {
            const noDataElement = document.createElement('div');
            noDataElement.className = 'hourly-no-data';
            noDataElement.textContent = 'Почасовой прогноз недоступен';
            hourlySlider.appendChild(noDataElement);
        }
    }

    function createHourlyContainer() {
        const leftPanel = document.querySelector('.left-panel');
        if (!leftPanel) return;
        
        const existingContainer = leftPanel.querySelector('.hourly-forecast');
        if (existingContainer) return;
        
        const hourlySection = document.createElement('div');
        hourlySection.className = 'hourly-forecast';
        hourlySection.innerHTML = `
            <h3>Почасовой прогноз</h3>
            <div class="hourly-slider" id="hourly-slider"></div>
        `;
        
        leftPanel.appendChild(hourlySection);
    }

    function getIconClass(iconCode) {
        const iconMap = {
            '01d': 'fas fa-sun',
            '01n': 'fas fa-moon',
            '02d': 'fas fa-cloud-sun',
            '02n': 'fas fa-cloud-moon',
            '03d': 'fas fa-cloud',
            '03n': 'fas fa-cloud',
            '04d': 'fas fa-cloud',
            '04n': 'fas fa-cloud',
            '09d': 'fas fa-cloud-rain',
            '09n': 'fas fa-cloud-rain',
            '10d': 'fas fa-cloud-sun-rain',
            '10n': 'fas fa-cloud-moon-rain',
            '11d': 'fas fa-bolt',
            '11n': 'fas fa-bolt',
            '13d': 'fas fa-snowflake',
            '13n': 'fas fa-snowflake',
            '50d': 'fas fa-smog',
            '50n': 'fas fa-smog'
        };
        
        return iconMap[iconCode] || 'fas fa-question';
    }

    function updateWeatherIcon(iconCode) {
        const weatherIcon = document.getElementById('weather-icon');
        if (weatherIcon) {
            weatherIcon.className = getIconClass(iconCode);
        }
    }

    function calculateUVIndex(forecastData) {
        if (!forecastData || !forecastData.current) return 4;
        
        const hour = new Date().getHours();
        let uv = 1;
        
        if (hour >= 10 && hour <= 16) {
            uv = 3;
            if (forecastData.current.description.includes('ясно') || 
                forecastData.current.icon && forecastData.current.icon.includes('01')) {
                uv = 5;
            }
        }
        
        return uv;
    }

    function calculatePrecipitation(forecastData) {
        if (!forecastData || !forecastData.current) return 0;
        
        const description = forecastData.current.description.toLowerCase();
        
        if (description.includes('дождь') || description.includes('ливень')) {
            return 2.5;
        } else if (description.includes('снег')) {
            return 1.5;
        } else if (description.includes('морось')) {
            return 0.5;
        }
        
        return 0;
    }

    async function showPrevCity() {
        const city = cityCollection.prevCity();
        if (city) {
            const forecastData = await loadForecastForCity(city);
            await updateUI(city, forecastData);
            window.updateCollectionCounter();
        }
    }

    async function showNextCity() {
        const city = cityCollection.nextCity();
        if (city) {
            const forecastData = await loadForecastForCity(city);
            await updateUI(city, forecastData);
            window.updateCollectionCounter();
        }
    }

    // Слушаем события
    window.addEventListener('citySelected', async (e) => {
        const cityData = e.detail;
        const forecastData = await loadForecastForCity(cityData);
        await updateUI(cityData, forecastData);
    });

    window.addEventListener('collectionUpdated', function(event) {
        window.updateCollectionCounter();
        window.updateCollectionModal();
        
        if (searchManager && typeof searchManager.updateCollectionInfo === 'function') {
            searchManager.updateCollectionInfo();
        }
        
        const currentCity = cityCollection.getCurrentCity();
        if (currentCity) {
            setTimeout(async () => {
                try {
                    const forecastData = await loadForecastForCity(currentCity);
                    await updateUI(currentCity, forecastData);
                } catch (error) {
                    console.error('Ошибка обновления UI:', error);
                }
            }, 100);
        }
    });

    // ============================================
    // Функции для модального окна геолокации
    // ============================================

    // Функция для показа модального окна геолокации
    function showGeolocationModal() {
        const modal = document.getElementById('geolocation-modal');
        if (!modal) {
            console.error('Модальное окно геолокации не найдено в DOM');
            return;
        }
        
        modal.classList.add('active');
        
        // Инициализация автодополнения
        initGeolocationSearch();
        
        // Назначение обработчиков событий для кнопок популярных городов
        document.querySelectorAll('.city-btn').forEach(btn => {
            btn.addEventListener('click', async (e) => {
                const cityName = e.target.getAttribute('data-city');
                await handleCitySelection(cityName);
            });
        });
        
        // Обработчик кнопки "Попробовать снова"
        const tryAgainBtn = document.getElementById('geo-use-current');
        if (tryAgainBtn) {
            // Удаляем старые обработчики перед добавлением нового
            const newTryAgainBtn = tryAgainBtn.cloneNode(true);
            tryAgainBtn.parentNode.replaceChild(newTryAgainBtn, tryAgainBtn);
            
            newTryAgainBtn.addEventListener('click', () => {
                hideGeolocationModal();
                requestGeolocation();
            });
        }
        
        // Обработчик кнопки закрытия
        const closeBtn = document.getElementById('geo-close');
        if (closeBtn) {
            // Удаляем старые обработчики перед добавлением нового
            const newCloseBtn = closeBtn.cloneNode(true);
            closeBtn.parentNode.replaceChild(newCloseBtn, closeBtn);
            
            newCloseBtn.addEventListener('click', () => {
                hideGeolocationModal();
                loadDefaultCity();
            });
        }
    }

    // Функция для скрытия модального окна геолокации
    function hideGeolocationModal() {
        const modal = document.getElementById('geolocation-modal');
        if (modal) {
            modal.classList.remove('active');
        }
    }

    // Инициализация поиска в модальном окне геолокации
    function initGeolocationSearch() {
        const searchInput = document.getElementById('geo-search-input');
        const autocompleteList = document.getElementById('geo-autocomplete-list');
        let searchTimeout;
        
        if (!searchInput || !autocompleteList) {
            console.error('Элементы поиска в геомодалке не найдены');
            return;
        }
        
        // Очистка предыдущих значений
        searchInput.value = '';
        autocompleteList.innerHTML = '';
        autocompleteList.classList.remove('active');
        
        // Обработчик ввода
        searchInput.addEventListener('input', async (e) => {
            const query = e.target.value.trim();
            
            // Очищаем предыдущий таймер
            clearTimeout(searchTimeout);
            
            if (query.length < 2) {
                autocompleteList.classList.remove('active');
                return;
            }
            
            // Дебаунсинг запроса
            searchTimeout = setTimeout(async () => {
                try {
                    const results = await searchCities(query);
                    displayAutocompleteResults(results, autocompleteList, searchInput);
                } catch (error) {
                    console.error('Ошибка поиска городов:', error);
                    autocompleteList.innerHTML = '<div class="autocomplete-item">Ошибка поиска</div>';
                    autocompleteList.classList.add('active');
                }
            }, 300);
        });
        
        // Обработчик выбора из автодополнения
        autocompleteList.addEventListener('click', async (e) => {
            const item = e.target.closest('.autocomplete-item');
            if (!item) return;
            
            const cityName = item.getAttribute('data-city');
            const country = item.getAttribute('data-country');
            
            await handleCitySelection(cityName, country);
        });
        
        // Закрытие автодополнения при клике вне
        document.addEventListener('click', (e) => {
            if (!searchInput.contains(e.target) && !autocompleteList.contains(e.target)) {
                autocompleteList.classList.remove('active');
            }
        });
        
        // Поиск при нажатии Enter
        searchInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                const query = searchInput.value.trim();
                if (query.length >= 2) {
                    handleCitySelection(query);
                    searchInput.value = '';
                    autocompleteList.classList.remove('active');
                }
            }
        });
    }

    // Функция для поиска городов для автодополнения
    async function searchCities(query) {
        try {
            const response = await fetch(
                `https://api.openweathermap.org/data/2.5/find?q=${encodeURIComponent(query)}&appid=${API_KEY}&units=metric&lang=ru&cnt=5`
            );
            
            if (!response.ok) {
                throw new Error('Ошибка поиска городов');
            }
            
            const data = await response.json();
            return data.list || [];
        } catch (error) {
            console.error('Ошибка поиска городов:', error);
            throw error;
        }
    }

    // Функция для отображения результатов автодополнения
    function displayAutocompleteResults(cities, autocompleteList, searchInput) {
        autocompleteList.innerHTML = '';
        
        if (!cities || cities.length === 0) {
            autocompleteList.innerHTML = '<div class="autocomplete-item">Городы не найдены</div>';
            autocompleteList.classList.add('active');
            return;
        }
        
        cities.forEach(city => {
            const item = document.createElement('div');
            item.className = 'autocomplete-item';
            item.setAttribute('data-city', city.name);
            item.setAttribute('data-country', city.sys.country);
            item.innerHTML = `
                <span>${city.name}, ${city.sys.country}</span>
                <small>${Math.round(city.main.temp)}°C, ${city.weather[0].description}</small>
            `;
            autocompleteList.appendChild(item);
        });
        
        autocompleteList.classList.add('active');
    }

    // Обработка выбора города
    async function handleCitySelection(cityName, country = null) {
        try {
            // Закрываем модальное окно
            hideGeolocationModal();
            
            // Используем существующий поиск из WeatherAPI
            const cityData = await WeatherAPI.searchCity(cityName + (country ? `,${country}` : ''));
            const forecastData = await WeatherAPI.getWeatherByCoords(
                cityData.coord.lat,
                cityData.coord.lon
            );
            
            await updateUI(cityData, forecastData);
        } catch (error) {
            console.error('Ошибка загрузки города:', error);
            // Если ошибка, показываем сообщение и снова показываем модалку
            if (searchManager && searchManager.showError) {
                searchManager.showError('Не удалось загрузить данные для выбранного города');
            }
            showGeolocationModal();
        }
    }

    // Функция для показа ошибки
    function showError(message) {
        if (searchManager && searchManager.showError) {
            searchManager.showError(message);
        } else {
            alert(message);
        }
    }

    // Обновленная функция запроса геолокации
    async function requestGeolocation() {
        if ("geolocation" in navigator) {
            navigator.geolocation.getCurrentPosition(
                async (position) => {
                    try {
                        const forecastData = await WeatherAPI.getWeatherByCoords(
                            position.coords.latitude,
                            position.coords.longitude
                        );
                        
                        const cityData = {
                            id: forecastData.city.id,
                            name: forecastData.city.name,
                            country: forecastData.city.country,
                            temp: forecastData.current.temp,
                            feels_like: forecastData.current.feels_like,
                            description: forecastData.current.description,
                            humidity: forecastData.current.humidity,
                            pressure: forecastData.current.pressure,
                            wind: forecastData.current.wind,
                            visibility: forecastData.current.visibility,
                            icon: forecastData.current.icon,
                            coord: {
                                lat: forecastData.city.coord.lat,
                                lon: forecastData.city.coord.lon
                            }
                        };
                        
                        await updateUI(cityData, forecastData);
                    } catch (error) {
                        // Если ошибка при получении данных по координатам, показываем модалку
                        console.error('Ошибка получения данных по координатам:', error);
                        showGeolocationModal();
                    }
                },
                (error) => {
                    // Пользователь отказал в доступе к геолокации или произошла ошибка
                    console.log('Ошибка геолокации:', error);
                    showGeolocationModal();
                },
                {
                    enableHighAccuracy: true,
                    timeout: 10000, // 10 секунд
                    maximumAge: 60000 // 1 минута
                }
            );
        } else {
            // Браузер не поддерживает геолокацию
            showGeolocationModal();
        }
    }

    // Город по умолчанию (загружается только при явном закрытии модалки)
    function loadDefaultCity() {
        const defaultCity = {
            id: 498817,
            name: "Санкт-Петербург",
            country: "RU",
            temp: 18,
            feels_like: 15,
            description: "Облачно с прояснениями",
            humidity: 78,
            pressure: 1013,
            wind: 3.5,
            icon: "04d",
            coord: {
                lat: 59.94,
                lon: 30.31
            }
        };
        updateUI(defaultCity);
    }

    // Загрузка начального города
    async function loadInitialCity() {
        const currentCity = cityCollection.getCurrentCity();
        if (currentCity) {
            try {
                const forecastData = await loadForecastForCity(currentCity);
                await updateUI(currentCity, forecastData);
            } catch (error) {
                await updateUI(currentCity);
            }
        } else {
            // Запрашиваем геолокацию - если пользователь откажет, покажется модалка
            requestGeolocation();
        }
        
        window.updateCollectionCounter();
    }

    // Запуск приложения
    await loadInitialCity();
    window.updateCollectionCounter();
});