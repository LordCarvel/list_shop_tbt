// Historico de pedidos dos ultimos 15 dias, por perfil, salvo no aparelho.
// Para ocupar pouco espaco, cada item aparece uma vez so em `items` e os dias
// guardam apenas a posicao dele nessa lista:
// { items: ['pao', 'carne'], days: { '2026-01-31': [0, 1] } }
export const HISTORY_DAYS = 15

const MAX_FREQUENT_ITEMS = 10

function toIsoDate(date) {
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')

  return `${date.getFullYear()}-${month}-${day}`
}

function getOldestValidDate(today) {
  return toIsoDate(
    new Date(
      today.getFullYear(),
      today.getMonth(),
      today.getDate() - (HISTORY_DAYS - 1),
    ),
  )
}

// Devolve [data, ids dos itens] dos dias que ainda estao dentro do prazo.
function readDays(storageKey, today) {
  try {
    const { items, days } = JSON.parse(window.localStorage.getItem(storageKey))
    const oldestValidDate = getOldestValidDate(today)

    return Object.entries(days)
      .filter(([date]) => date >= oldestValidDate)
      .map(([date, indexes]) => [
        date,
        indexes.map((index) => items[index]).filter(Boolean),
      ])
  } catch {
    return []
  }
}

function writeDays(storageKey, days) {
  const items = [...new Set(days.flatMap(([, itemIds]) => itemIds))]
  const indexByItemId = new Map(items.map((itemId, index) => [itemId, index]))
  const history = {
    items,
    days: Object.fromEntries(
      days.map(([date, itemIds]) => [
        date,
        itemIds.map((itemId) => indexByItemId.get(itemId)),
      ]),
    ),
  }

  try {
    window.localStorage.setItem(storageKey, JSON.stringify(history))
  } catch {
    return
  }
}

export function recordOrder(storageKey, itemIds, today = new Date()) {
  const todayIso = toIsoDate(today)
  const days = new Map(readDays(storageKey, today))

  // Reenviar no mesmo dia nao conta duas vezes.
  days.set(todayIso, [...new Set([...(days.get(todayIso) ?? []), ...itemIds])])
  writeDays(storageKey, [...days])
}

// Mais dias pedidos primeiro; no empate, o pedido mais recente.
export function readFrequentItems(storageKey, today = new Date()) {
  const statsByItemId = new Map()

  readDays(storageKey, today).forEach(([date, itemIds]) => {
    itemIds.forEach((itemId) => {
      const stats = statsByItemId.get(itemId) ?? { itemId, days: 0, lastDate: '' }

      stats.days += 1
      stats.lastDate = date > stats.lastDate ? date : stats.lastDate
      statsByItemId.set(itemId, stats)
    })
  })

  return [...statsByItemId.values()].sort(
    (left, right) =>
      right.days - left.days || right.lastDate.localeCompare(left.lastDate),
  )
}

// Com mais itens empatados em primeiro do que cabem no topo, nao ha ranking.
export function hasFrequencyRanking(frequentItems) {
  return frequentItems[MAX_FREQUENT_ITEMS]?.days !== frequentItems[0]?.days
}

export function getFrequentCatalogItems(catalog, frequentItems) {
  const itemById = new Map(
    catalog.flatMap((category) => category.items.map((item) => [item.id, item])),
  )

  return frequentItems
    .filter(({ itemId }) => itemById.has(itemId))
    .slice(0, MAX_FREQUENT_ITEMS)
    .map(({ itemId, days }) => ({ ...itemById.get(itemId), orderedDays: days }))
}
