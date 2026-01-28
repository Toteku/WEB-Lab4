// searchManager.js - улучшенная версия
import { WeatherAPI } from './weatherAPI.js';

export class SearchManager {
    constructor(cityCollection) {
        this.searchModal = null;
        this.cityCollection = cityCollection;
        this.currentCity = null;
        this.searchInput = null;
        this.searchBtn = null;
        this.createSearchModal();
    }

    createSearchModal() {
        this.searchModal = document.createElement('div');
        this.searchModal.className = 'search-modal';
        this.searchModal.innerHTML = `
            <div class="modal-content">
                <div class="modal-header">
                    <h3>Город найден</h3>
                    <button class="close-modal">&times;</button>
                </div>
                <div class="modal-body">
                    <p id="found-city-name"></p>
                    <div class="modal-actions">
                        <button id="go-to-city" class="btn btn-primary">
                            <i class="fas fa-location-arrow"></i> Перейти
                        </button>
                        <button id="add-to-collection" class="btn btn-secondary">
                            <i class="fas fa-plus"></i> В коллекцию
                        </button>
                        <button id="close-modal-btn" class="btn btn-outline">
                            <i class="fas fa-times"></i> Закрыть
                        </button>
                    </div>
                    <div id="collection-info" class="collection-info"></div>
                </div>
            </div>
        `;
        document.body.appendChild(this.searchModal);
        this.bindModalEvents();
        this.createNotificationStyles();
    }

    bindModalEvents() {
        const closeBtns = this.searchModal.querySelectorAll('.close-modal, #close-modal-btn');
        closeBtns.forEach(btn => {
            btn.addEventListener('click', () => this.hideModal());
        });

        this.searchModal.querySelector('#go-to-city').addEventListener('click', () => {
            this.onGoToCity();
        });

        this.searchModal.querySelector('#add-to-collection').addEventListener('click', () => {
            this.onAddToCollection();
        });
    }

    // Инициализация поиска (вызывается из lab4.js)
    initSearch(searchInput, searchBtn) {
        this.searchInput = searchInput;
        this.searchBtn = searchBtn;

        // Обработчики поиска
        this.searchBtn.addEventListener('click', () => this.handleSearch());
        this.searchInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.handleSearch();
        });
    }

    // Обработка поиска
    async handleSearch() {
        const query = this.searchInput.value.trim();
        
        if (!query) {
            this.showError('Введите название города');
            return;
        }

        try {
            // Показываем индикатор загрузки
            this.showLoading(true);
            
            const cityData = await WeatherAPI.searchCity(query);
            const forecastData = await WeatherAPI.getWeatherByCoords(
                cityData.coord.lat, 
                cityData.coord.lon
            );
            
            // Сохраняем полные данные
            this.currentCity = {
                ...cityData,
                forecast: forecastData.forecast
            };
            
            this.showModal(cityData);
            
        } catch (error) {
            console.error('Ошибка поиска:', error);
            this.showError('Город не найден. Проверьте название или попробуйте другой город.');
        } finally {
            // Скрываем индикатор загрузки
            this.showLoading(false);
            this.searchInput.value = '';
        }
    }

    // Показать/скрыть индикатор загрузки
    showLoading(show) {
        if (show) {
            this.searchBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i>';
            this.searchBtn.disabled = true;
            this.searchInput.disabled = true;
        } else {
            this.searchBtn.innerHTML = '<i class="fas fa-search"></i>';
            this.searchBtn.disabled = false;
            this.searchInput.disabled = false;
        }
    }

    showModal(cityData) {
        this.currentCity = cityData;
        this.searchModal.querySelector('#found-city-name').textContent = 
            `${cityData.name}, ${cityData.country}`;
        
        // Показываем информацию о коллекции
        this.updateCollectionInfo();
        
        this.searchModal.classList.add('active');
    }

    updateCollectionInfo() {
        const collectionInfo = this.searchModal.querySelector('#collection-info');
        const addBtn = this.searchModal.querySelector('#add-to-collection');
        const citiesCount = this.cityCollection.getCitiesCount();
        
        // Обновляем текст информации
        collectionInfo.textContent = `В коллекции: ${citiesCount}/3 городов`;
        
        if (!this.currentCity) return;
        
        const isInCollection = this.cityCollection.hasCity(this.currentCity.id);
        const canAddMore = this.cityCollection.canAddMoreCities();
        
        if (isInCollection) {
            addBtn.disabled = true;
            addBtn.innerHTML = '<i class="fas fa-check"></i> Уже в коллекции';
            addBtn.classList.add('disabled');
        } else if (!canAddMore) {
            addBtn.disabled = true;
            addBtn.innerHTML = '<i class="fas fa-ban"></i> Коллекция полна';
            addBtn.classList.add('disabled');
        } else {
            addBtn.disabled = false;
            addBtn.innerHTML = '<i class="fas fa-plus"></i> В коллекцию';
            addBtn.classList.remove('disabled');
        }
    }

    hideModal() {
        this.searchModal.classList.remove('active');
    }

    // Улучшенный showError с уведомлением
    showError(message) {
        this.createNotification(message, 'error');
        
        // Также можно добавить вибрацию на мобильных устройствах
        if (navigator.vibrate) {
            navigator.vibrate(100);
        }
    }

    // showSuccess из предыдущей версии
    showSuccess(message) {
        this.createNotification(message, 'success');
    }

    // Создание уведомления
    createNotification(message, type = 'info') {
        const notification = document.createElement('div');
        notification.className = `notification ${type}`;
        notification.innerHTML = `
            <div class="notification-content">
                <i class="${this.getNotificationIcon(type)}"></i>
                <span>${message}</span>
            </div>
        `;
        
        document.body.appendChild(notification);
        
        // Показываем уведомление
        setTimeout(() => {
            notification.classList.add('show');
        }, 10);
        
        // Удаляем через время
        setTimeout(() => {
            notification.classList.remove('show');
            setTimeout(() => {
                if (notification.parentNode) {
                    notification.parentNode.removeChild(notification);
                }
            }, 300);
        }, 3000);
    }

    // Иконки для уведомлений
    getNotificationIcon(type) {
        const icons = {
            'success': 'fas fa-check-circle',
            'error': 'fas fa-exclamation-circle',
            'info': 'fas fa-info-circle',
            'warning': 'fas fa-exclamation-triangle'
        };
        return icons[type] || icons.info;
    }

    // Создание стилей для уведомлений
    createNotificationStyles() {
        if (document.getElementById('notification-styles')) return;
        
        const style = document.createElement('style');
        style.id = 'notification-styles';
        style.textContent = `
            .notification {
                position: fixed;
                top: 20px;
                right: 20px;
                padding: 15px 20px;
                border-radius: 8px;
                box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
                z-index: 2000;
                transform: translateX(120%);
                transition: transform 0.3s ease;
                max-width: 350px;
                display: flex;
                align-items: center;
            }
            
            .notification.show {
                transform: translateX(0);
            }
            
            .notification.success {
                background: #48bb78;
                color: white;
                border-left: 4px solid #38a169;
            }
            
            .notification.error {
                background: #f56565;
                color: white;
                border-left: 4px solid #e53e3e;
            }
            
            .notification.info {
                background: #4299e1;
                color: white;
                border-left: 4px solid #3182ce;
            }
            
            .notification.warning {
                background: #ed8936;
                color: white;
                border-left: 4px solid #dd6b20;
            }
            
            .notification-content {
                display: flex;
                align-items: center;
                gap: 12px;
            }
            
            .notification-content i {
                font-size: 20px;
                flex-shrink: 0;
            }
            
            .notification-content span {
                font-size: 14px;
                line-height: 1.4;
            }
            
            @keyframes slideOutRight {
                from {
                    transform: translateX(0);
                }
                to {
                    transform: translateX(120%);
                }
            }
        `;
        document.head.appendChild(style);
    }

    onGoToCity() {
        this.hideModal();
        if (this.currentCity) {
            window.dispatchEvent(new CustomEvent('citySelected', { 
                detail: this.currentCity 
            }));
        }
    }

    async onAddToCollection() {
        try {
            if (!this.cityCollection.canAddMoreCities()) {
                this.showError('Коллекция полна! Максимум 3 города.');
                return;
            }
            
            if (this.cityCollection.hasCity(this.currentCity.id)) {
                this.showError('Этот город уже есть в коллекции!');
                return;
            }
            
            await this.cityCollection.addCity(this.currentCity);
            
            this.updateCollectionInfo();
            window.dispatchEvent(new Event('collectionUpdated'));
            this.showSuccess('Город добавлен в коллекцию!');
            
        } catch (error) {
            this.showError(error.message);
        }
    }
}