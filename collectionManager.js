export class CollectionManager {
    constructor(cityCollection) {
        this.cityCollection = cityCollection;
        this.modal = null;
        this.currentCityIndex = 0;
    }

    async init() {
        this.createModal();
    }

    createModal() {
        this.modal = document.createElement('div');
        this.modal.className = 'collection-modal';
        this.modal.innerHTML = `
            <div class="collection-modal-content">
                <div class="collection-modal-header">
                    <h3>Мои города</h3>
                    <button class="close-collection-modal">&times;</button>
                </div>
                <div class="collection-modal-body">
                    <div id="collection-list" class="collection-list">
                        <!-- Список городов будет здесь -->
                    </div>
                    <div class="collection-empty" id="collection-empty">
                        <i class="fas fa-city"></i>
                        <p>Коллекция городов пуста</p>
                        <p class="collection-empty-hint">Добавьте города через поиск</p>
                    </div>
                </div>
                <div class="collection-modal-footer">
                    <button id="close-collection-btn" class="btn btn-outline">
                        <i class="fas fa-times"></i> Закрыть
                    </button>
                </div>
            </div>
        `;
        document.body.appendChild(this.modal);
        this.bindModalEvents();
        this.updateCollectionList();
    }

    bindModalEvents() {
        const closeBtns = this.modal.querySelectorAll('.close-collection-modal, #close-collection-btn');
        closeBtns.forEach(btn => {
            btn.addEventListener('click', () => this.hide());
        });

        // Клик вне модального окна закрывает его
        this.modal.addEventListener('click', (e) => {
            if (e.target === this.modal) {
                this.hide();
            }
        });
    }

    updateCollectionList() {
        const collectionList = this.modal.querySelector('#collection-list');
        const emptyMessage = this.modal.querySelector('#collection-empty');
        const cities = this.cityCollection.getAllCities();

        if (cities.length === 0) {
            collectionList.style.display = 'none';
            emptyMessage.style.display = 'flex';
            return;
        }

        collectionList.style.display = 'block';
        emptyMessage.style.display = 'none';
        collectionList.innerHTML = '';

        cities.forEach((city, index) => {
            const cityElement = document.createElement('div');
            cityElement.className = 'collection-city-item';
            if (index === this.cityCollection.collection.currentIndex) {
                cityElement.classList.add('active');
            }

            cityElement.innerHTML = `
                <div class="collection-city-info">
                    <div class="collection-city-name">${city.name}, ${city.country}</div>
                    <div class="collection-city-temp">${city.temp}°C</div>
                </div>
                <div class="collection-city-actions">
                    <button class="collection-city-select" data-index="${index}" title="Выбрать город">
                        <i class="fas fa-location-arrow"></i>
                    </button>
                    <button class="collection-city-remove" data-id="${city.id}" title="Удалить из коллекции">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            `;

            collectionList.appendChild(cityElement);
        });

        this.addCityItemEventListeners();
    }

    addCityItemEventListeners() {
        const selectButtons = this.modal.querySelectorAll('.collection-city-select');
        const removeButtons = this.modal.querySelectorAll('.collection-city-remove');

        selectButtons.forEach(btn => {
            btn.addEventListener('click', (e) => {
                const index = parseInt(e.currentTarget.getAttribute('data-index'));
                this.selectCity(index);
            });
        });

        removeButtons.forEach(btn => {
            btn.addEventListener('click', (e) => {
                const cityId = parseInt(e.currentTarget.getAttribute('data-id'));
                this.removeCity(cityId);
            });
        });
    }

    selectCity(index) {
        this.cityCollection.setCurrentCity(index);
        const city = this.cityCollection.getCurrentCity();
        
        if (city) {
            this.hide();
            window.dispatchEvent(new CustomEvent('citySelected', { detail: city }));
            this.updateCollectionList();
        }
    }

    removeCity(cityId) {
        if (confirm('Удалить город из коллекции?')) {
            this.cityCollection.removeCity(cityId);
            
            window.dispatchEvent(new Event('collectionUpdated'));
            
            if (this.cityCollection.getCitiesCount() === 0) {
                this.hide();
            } else {
                this.updateCollectionList();
            }
        }
    }

    show() {
        this.updateCollectionList();
        this.modal.classList.add('active');
    }

    hide() {
        this.modal.classList.remove('active');
    }
}