import { StorageManager } from './storage.js';

export class CityCollection {
    constructor() {
        this.collection = StorageManager.getCollection();
        this.currentCity = null;
    }

    async addCity(cityData) {
        try {
            const updated = StorageManager.addCity(cityData);
            this.collection = updated;
            return true;
        } catch (error) {
            throw error;
        }
    }

    removeCity(cityId) {
        const oldLength = this.collection.cities.length;
        this.collection = StorageManager.removeCity(cityId);
        const newLength = this.collection.cities.length;
        
        console.log(`Удаление города ${cityId}: было ${oldLength}, стало ${newLength}`);
        return this.collection;
    }

    nextCity() {
        if (this.collection.cities.length === 0) return null;
        
        this.collection.currentIndex = 
            (this.collection.currentIndex + 1) % this.collection.cities.length;
        StorageManager.setCurrentIndex(this.collection.currentIndex);
        
        return this.getCurrentCity();
    }

    prevCity() {
        if (this.collection.cities.length === 0) return null;
        
        this.collection.currentIndex = 
            (this.collection.currentIndex - 1 + this.collection.cities.length) % this.collection.cities.length;
        StorageManager.setCurrentIndex(this.collection.currentIndex);
        
        return this.getCurrentCity();
    }

    getCurrentCity() {
        if (this.collection.cities.length === 0) return null;
        
        if (this.collection.currentIndex >= this.collection.cities.length) {
            this.collection.currentIndex = 0; // Сбрасываем на первый город
            StorageManager.setCurrentIndex(0);
        }
        
        return this.collection.cities[this.collection.currentIndex];
    }

    getAllCities() {
        return this.collection.cities;
    }

    setCurrentCity(index) {
        if (index >= 0 && index < this.collection.cities.length) {
            this.collection.currentIndex = index;
            StorageManager.setCurrentIndex(index);
        }
    }

    getCitiesCount() {
        return this.collection.cities.length;
    }

    canAddMoreCities() {
        return this.collection.cities.length < 3;
    }

    hasCity(cityId) {
        return this.collection.cities.some(c => c.id === cityId);
    }
}