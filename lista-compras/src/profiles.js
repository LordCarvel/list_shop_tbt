import { DUMBO_CATALOG, TBT_CATALOG } from './catalog'

function withItemIds(catalog) {
  return catalog.map((category, categoryIndex) => ({
    ...category,
    items: category.items.map((item, itemIndex) => ({
      ...item,
      id: `category-${categoryIndex}-item-${itemIndex}`,
    })),
  }))
}

// O PIN so escolhe qual lista abrir. Ele fica visivel no codigo do site,
// entao nao serve para proteger informacao sigilosa.
export const PROFILES = [
  {
    id: 'gravata',
    pin: '1914',
    name: 'TBT Gravatá',
    defaultStoreName: 'TBT Gravatá',
    // Chave original da v1: mantem o WhatsApp ja salvo nos celulares.
    contactStorageKey: 'list-shop-tbt:contact',
    catalog: withItemIds(TBT_CATALOG),
  },
  {
    id: 'dumbo',
    pin: '1602',
    name: 'Dumbo Burguers',
    defaultStoreName: 'Dumbo Burguers',
    contactStorageKey: 'list-shop-tbt:contact:dumbo',
    catalog: withItemIds(DUMBO_CATALOG),
  },
]

export function findProfileByPin(pin) {
  return PROFILES.find((profile) => profile.pin === pin) ?? null
}

export function findProfileById(profileId) {
  return PROFILES.find((profile) => profile.id === profileId) ?? null
}
