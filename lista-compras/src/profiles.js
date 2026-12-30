import { DUMBO_CATALOG, TBT_CATALOG } from './catalog'

// O id vem do nome para o historico continuar valido quando a lista muda de
// ordem. Por isso, nao repita o mesmo nome dentro de uma lista.
function createItemId(name) {
  return name
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

function withItemIds(catalog) {
  return catalog.map((category) => ({
    ...category,
    items: category.items.map((item) => ({
      ...item,
      id: createItemId(item.name),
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
    historyStorageKey: 'list-shop-tbt:orders:gravata',
    catalog: withItemIds(TBT_CATALOG),
  },
  {
    id: 'dumbo',
    pin: '1602',
    name: 'Dumbo Burguers',
    defaultStoreName: 'Dumbo Burguers',
    contactStorageKey: 'list-shop-tbt:contact:dumbo',
    historyStorageKey: 'list-shop-tbt:orders:dumbo',
    // Contagem de estoque: envia quanto tem, inclusive zero, menos os itens
    // marcados com "Nao enviar".
    countsStock: true,
    skippedStorageKey: 'list-shop-tbt:skipped:dumbo',
    catalog: withItemIds(DUMBO_CATALOG),
  },
]

export function findProfileByPin(pin) {
  return PROFILES.find((profile) => profile.pin === pin) ?? null
}

export function findProfileById(profileId) {
  return PROFILES.find((profile) => profile.id === profileId) ?? null
}
