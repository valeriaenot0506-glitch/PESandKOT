// js/categories-config.js - КОНФИГУРАЦИЯ КАТЕГОРИЙ И ПОДКАТЕГОРИЙ (БЕЗ СМАЙЛИКОВ)

const CATEGORIES_CONFIG = {
    cat: {
        name: 'Кошки',
        icon: 'cat.png',
        subcategories: {
            food: { name: 'Корма', icon: 'food.png', order: 1 },
            wet_food: { name: 'Влажные корма', icon: 'wet-food.png', order: 2 },
            treats: { name: 'Лакомства', icon: 'treats.png', order: 3 },
            toys: { name: 'Игрушки', icon: 'toys.png', order: 4 },
            filler: { name: 'Наполнители', icon: 'filler.png', order: 5 },
            scratching: { name: 'Когтеточки', icon: 'scratching.png', order: 6 },
            houses: { name: 'Домики и лежанки', icon: 'house.png', order: 7 },
            bowls: { name: 'Миски и поилки', icon: 'bowl.png', order: 8 },
            grooming: { name: 'Груминг и уход', icon: 'grooming.png', order: 9 },
            carriers: { name: 'Переноски', icon: 'carrier.png', order: 10 },
            accessories: { name: 'Аксессуары', icon: 'accessories.png', order: 11 },
            medicine: { name: 'Здоровье и витамины', icon: 'medicine.png', order: 12 },
            other: { name: 'Прочее', icon: 'other.png', order: 99 }
        }
    },
    dog: {
        name: 'Собаки',
        icon: 'dog.png',
        subcategories: {
            food: { name: 'Корма', icon: 'food.png', order: 1 },
            wet_food: { name: 'Влажные корма', icon: 'wet-food.png', order: 2 },
            treats: { name: 'Лакомства', icon: 'treats.png', order: 3 },
            toys: { name: 'Игрушки', icon: 'toys.png', order: 4 },
            leashes: { name: 'Поводки и ошейники', icon: 'leash.png', order: 5 },
            beds: { name: 'Лежанки и домики', icon: 'bed.png', order: 6 },
            bowls: { name: 'Миски и поилки', icon: 'bowl.png', order: 7 },
            grooming: { name: 'Груминг и уход', icon: 'grooming.png', order: 8 },
            training: { name: 'Дрессировка', icon: 'training.png', order: 9 },
            clothing: { name: 'Одежда и обувь', icon: 'clothing.png', order: 10 },
            carriers: { name: 'Переноски', icon: 'carrier.png', order: 11 },
            accessories: { name: 'Аксессуары', icon: 'accessories.png', order: 12 },
            medicine: { name: 'Здоровье и витамины', icon: 'medicine.png', order: 13 },
            other: { name: 'Прочее', icon: 'other.png', order: 99 }
        }
    },
    rodent: {
        name: 'Грызуны',
        icon: 'rodent.png',
        subcategories: {
            food: { name: 'Корма', icon: 'food.png', order: 1 },
            treats: { name: 'Лакомства', icon: 'treats.png', order: 2 },
            toys: { name: 'Игрушки', icon: 'toys.png', order: 3 },
            cages: { name: 'Клетки и домики', icon: 'cage.png', order: 4 },
            filler: { name: 'Наполнители', icon: 'filler.png', order: 5 },
            bedding: { name: 'Подстилки', icon: 'bedding.png', order: 6 },
            accessories: { name: 'Аксессуары', icon: 'accessories.png', order: 7 },
            medicine: { name: 'Здоровье', icon: 'medicine.png', order: 8 },
            other: { name: 'Прочее', icon: 'other.png', order: 99 }
        }
    },
    bird: {
        name: 'Птицы',
        icon: 'bird.png',
        subcategories: {
            food: { name: 'Корма', icon: 'food.png', order: 1 },
            treats: { name: 'Лакомства', icon: 'treats.png', order: 2 },
            toys: { name: 'Игрушки', icon: 'toys.png', order: 3 },
            cages: { name: 'Клетки', icon: 'cage.png', order: 4 },
            perches: { name: 'Жердочки', icon: 'perch.png', order: 5 },
            feeders: { name: 'Кормушки и поилки', icon: 'feeder.png', order: 6 },
            accessories: { name: 'Аксессуары', icon: 'accessories.png', order: 7 },
            medicine: { name: 'Здоровье', icon: 'medicine.png', order: 8 },
            other: { name: 'Прочее', icon: 'other.png', order: 99 }
        }
    },
    fish: {
        name: 'Рыбы',
        icon: 'fish.png',
        subcategories: {
            food: { name: 'Корма', icon: 'food.png', order: 1 },
            aquariums: { name: 'Аквариумы', icon: 'aquarium.png', order: 2 },
            filters: { name: 'Фильтры и оборудование', icon: 'filter.png', order: 3 },
            lighting: { name: 'Освещение', icon: 'light.png', order: 4 },
            decorations: { name: 'Декорации', icon: 'decoration.png', order: 5 },
            plants: { name: 'Растения', icon: 'plant.png', order: 6 },
            chemicals: { name: 'Химия и уход', icon: 'chemical.png', order: 7 },
            accessories: { name: 'Аксессуары', icon: 'accessories.png', order: 8 },
            other: { name: 'Прочее', icon: 'other.png', order: 99 }
        }
    }
};

function getSubcategories(petType) {
    if (!CATEGORIES_CONFIG[petType]) return [];
    const subs = CATEGORIES_CONFIG[petType].subcategories;
    return Object.entries(subs).map(([key, value]) => ({
        id: key,
        name: value.name,
        icon: value.icon,
        order: value.order
    })).sort((a, b) => a.order - b.order);
}

function getSubcategoryName(petType, subcategoryId) {
    if (!CATEGORIES_CONFIG[petType]) return 'Прочее';
    const sub = CATEGORIES_CONFIG[petType].subcategories[subcategoryId];
    return sub ? sub.name : 'Прочее';
}

if (typeof window !== 'undefined') {
    window.CATEGORIES_CONFIG = CATEGORIES_CONFIG;
    window.getSubcategories = getSubcategories;
    window.getSubcategoryName = getSubcategoryName;
}