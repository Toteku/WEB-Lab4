const STORAGE_KEY = 'weatherApp_collection';

export class StorageManager {
    static getCollection() {
        const data = localStorage.getItem(STORAGE_KEY);
        return data ? JSON.parse(data) : { cities: [], currentIndex: 0 };
    }

    static saveCollection(collection) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(collection));
    }

    static addCity(city) {
        const collection = this.getCollection();
        if (collection.cities.length >= 3) {
            throw new Error('Максимум 3 города в коллекции');
        }
        
        if (!collection.cities.some(c => c.id === city.id)) {
            collection.cities.push(city);
            this.saveCollection(collection);
        }
        return collection;
    }

    static removeCity(cityId) {
        const collection = this.getCollection();
        const oldLength = collection.cities.length;
        
        collection.cities = collection.cities.filter(city => city.id !== cityId);
        
        if (collection.currentIndex >= collection.cities.length) {
            collection.currentIndex = Math.max(0, collection.cities.length - 1);
        }
        
        this.saveCollection(collection);
        
        console.log(`Удаление города ${cityId}: было ${oldLength}, стало ${collection.cities.length}`);
        return collection;
    }

    static setCurrentIndex(index) {
        const collection = this.getCollection();
        if (index >= 0 && index < collection.cities.length) {
            collection.currentIndex = index;
            this.saveCollection(collection);
        }
        return collection;
    }
}