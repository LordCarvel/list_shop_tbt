import { useEffect, useState } from 'react'
import {
  HISTORY_DAYS,
  getFrequentCatalogItems,
  hasFrequencyRanking,
  readFrequentItems,
  recordOrder,
} from './orderHistory'
import PinPage from './PinPage'
import { findProfileById } from './profiles'
import './App.css'

const ACTIVE_PROFILE_STORAGE_KEY = 'list-shop-tbt:profile'
const LEGACY_DEFAULT_STORE_NAME = 'TBT'

function createInitialSelections(catalog) {
  return Object.fromEntries(
    catalog.flatMap((category) =>
      category.items.map((item) => [
        item.id,
        {
          quantity: '',
        },
      ]),
    ),
  )
}

function readActiveProfile() {
  try {
    return findProfileById(
      window.sessionStorage.getItem(ACTIVE_PROFILE_STORAGE_KEY),
    )
  } catch {
    return null
  }
}

function storeActiveProfile(profile) {
  try {
    if (profile) {
      window.sessionStorage.setItem(ACTIVE_PROFILE_STORAGE_KEY, profile.id)
    } else {
      window.sessionStorage.removeItem(ACTIVE_PROFILE_STORAGE_KEY)
    }
  } catch {
    return
  }
}

function readStoredContact(profile) {
  const emptyContact = { storeName: profile.defaultStoreName, phone: '' }

  try {
    const raw = window.localStorage.getItem(profile.contactStorageKey)

    if (!raw) {
      return emptyContact
    }

    const parsed = JSON.parse(raw)
    const storeName =
      typeof parsed.storeName === 'string' ? parsed.storeName.trim() : ''

    return {
      storeName:
        storeName && storeName !== LEGACY_DEFAULT_STORE_NAME
          ? storeName
          : profile.defaultStoreName,
      phone: typeof parsed.phone === 'string' ? parsed.phone : '',
    }
  } catch {
    return emptyContact
  }
}

function readSkippedItemIds(storageKey) {
  if (!storageKey) {
    return []
  }

  try {
    const itemIds = JSON.parse(window.localStorage.getItem(storageKey))

    return Array.isArray(itemIds) ? itemIds : []
  } catch {
    return []
  }
}

function normalizePhone(phone) {
  return phone.replace(/\D/g, '')
}

function parseQuantity(quantity) {
  const normalizedQuantity = quantity.trim().replace(',', '.')

  if (!normalizedQuantity) {
    return 0
  }

  const numericQuantity = Number(normalizedQuantity)

  if (!Number.isFinite(numericQuantity) || numericQuantity <= 0) {
    return 0
  }

  return numericQuantity
}

function hasRequestedQuantity(quantity) {
  return parseQuantity(quantity) > 0
}

function formatQuantity(quantity) {
  if (!Number.isFinite(quantity) || quantity <= 0) {
    return ''
  }

  const roundedQuantity = Math.round(quantity * 1000) / 1000

  return (Number.isInteger(roundedQuantity)
    ? String(roundedQuantity)
    : roundedQuantity.toString()
  ).replace('.', ',')
}

function collectRequestedGroups(catalog, selections) {
  return catalog.reduce((groups, category) => {
    const items = category.items.reduce((requestedItems, item) => {
      const selection = selections[item.id]
      const quantity = selection?.quantity?.trim() ?? ''

      if (!hasRequestedQuantity(quantity)) {
        return requestedItems
      }

      requestedItems.push({
        id: item.id,
        name: item.name,
        quantity,
        unit: item.unit ?? '',
      })

      return requestedItems
    }, [])

    if (items.length > 0) {
      groups.push({
        title: category.title,
        items,
      })
    }

    return groups
  }, [])
}

function collectStockGroups(catalog, selections, skippedItemIds) {
  return catalog
    .map((category) => ({
      title: category.title,
      items: category.items
        .filter((item) => !skippedItemIds.includes(item.id))
        .map((item) => ({
          id: item.id,
          name: item.name,
          quantity:
            formatQuantity(parseQuantity(selections[item.id]?.quantity ?? '')) ||
            '0',
          unit: item.unit ?? '',
        })),
    }))
    .filter((group) => group.items.length)
}

function buildWhatsAppMessage(storeName, groups) {
  const lines = [`*LISTA ${storeName.toUpperCase()}*`]

  groups.forEach((group) => {
    lines.push('', `*${group.title}*`)

    group.items.forEach((item) => {
      const quantityLabel = item.unit
        ? `${item.quantity} ${item.unit}`
        : item.quantity

      lines.push(`- ${quantityLabel} ${item.name}`)
    })
  })

  return lines.join('\n')
}

function getItemHint(item) {
  if (!item.orderedDays) {
    return 'Quantidade zero fica fora do pedido.'
  }

  return `Pedido em ${item.orderedDays} ${item.orderedDays === 1 ? 'dia' : 'dias'}.`
}

function CategoryCard({
  canClear,
  className = '',
  items,
  onAdjust,
  onClear,
  onToggleSkipped,
  onUpdate,
  selections,
  skippedItemIds,
  status,
  title,
}) {
  return (
    <article className={`category-card${className ? ` ${className}` : ''}`}>
      <header className="category-header">
        <div>
          <h2>{title}</h2>
          <p className="category-status">{status}</p>
        </div>

        {canClear ? (
          <button
            type="button"
            className="mini-button"
            onClick={onClear}
          >
            Zerar
          </button>
        ) : null}
      </header>

      <div className="item-stack">
        {items.map((item) => {
          const quantity = selections[item.id]?.quantity ?? ''
          const numericQuantity = parseQuantity(quantity)
          const isSkipped = skippedItemIds.includes(item.id)
          const isActive = hasRequestedQuantity(quantity) && !isSkipped

          return (
            <div
              key={item.id}
              className={`item-row${isActive ? ' is-active' : ''}${isSkipped ? ' is-skipped' : ''}`}
            >
              <div className="item-copy">
                <div className="item-title-row">
                  <span className="item-name">{item.name}</span>
                  {item.unit ? (
                    <span className="item-unit">{item.unit}</span>
                  ) : null}
                </div>
                {onToggleSkipped ? (
                  <label className="skip-field">
                    <input
                      type="checkbox"
                      aria-label={`Nao enviar ${item.name}`}
                      checked={isSkipped}
                      onChange={() => onToggleSkipped(item.id)}
                    />
                    <span>Nao enviar</span>
                  </label>
                ) : (
                  <span className="item-hint">
                    {isActive
                      ? 'Entrara no pedido final.'
                      : getItemHint(item)}
                  </span>
                )}
              </div>

              <div className="quantity-controls">
                <button
                  type="button"
                  className="quantity-stepper-button"
                  aria-label={`Diminuir quantidade de ${item.name}`}
                  onClick={() => onAdjust(item.id, -1)}
                  disabled={numericQuantity <= 0}
                >
                  -
                </button>

                <input
                  type="text"
                  inputMode="decimal"
                  aria-label={`Quantidade de ${item.name}`}
                  className="quantity-input"
                  placeholder="0"
                  value={quantity}
                  onChange={(event) =>
                    onUpdate(item.id, event.target.value)
                  }
                />

                <button
                  type="button"
                  className="quantity-stepper-button"
                  aria-label={`Aumentar quantidade de ${item.name}`}
                  onClick={() => onAdjust(item.id, 1)}
                >
                  +
                </button>
              </div>
            </div>
          )
        })}
      </div>
    </article>
  )
}

function ShoppingList({ profile, onSwitchProfile }) {
  const {
    catalog,
    contactStorageKey,
    countsStock = false,
    historyStorageKey,
    skippedStorageKey,
  } = profile
  const [storeName, setStoreName] = useState(
    () => readStoredContact(profile).storeName,
  )
  const [phone, setPhone] = useState(() => readStoredContact(profile).phone)
  const [frequentItems, setFrequentItems] = useState(() =>
    readFrequentItems(historyStorageKey),
  )
  const [skippedItemIds, setSkippedItemIds] = useState(() =>
    readSkippedItemIds(skippedStorageKey),
  )
  const [search, setSearch] = useState('')
  const [selections, setSelections] = useState(() =>
    createInitialSelections(catalog),
  )

  useEffect(() => {
    try {
      window.localStorage.setItem(
        contactStorageKey,
        JSON.stringify({ storeName, phone }),
      )
    } catch {
      return
    }
  }, [contactStorageKey, storeName, phone])

  useEffect(() => {
    if (!skippedStorageKey) {
      return
    }

    try {
      window.localStorage.setItem(
        skippedStorageKey,
        JSON.stringify(skippedItemIds),
      )
    } catch {
      return
    }
  }, [skippedStorageKey, skippedItemIds])

  const totalItems = catalog.reduce(
    (sum, category) => sum + category.items.length,
    0,
  )
  const query = search.trim().toLowerCase()

  const filteredCatalog = catalog.reduce((categories, category) => {
    const categoryMatches = category.title.toLowerCase().includes(query)
    const visibleItems =
      !query || categoryMatches
        ? category.items
        : category.items.filter((item) =>
            item.name.toLowerCase().includes(query),
          )

    if (visibleItems.length > 0) {
      categories.push({
        ...category,
        visibleItems,
      })
    }

    return categories
  }, [])

  // Na contagem quase tudo e enviado todo dia: sem diferenca entre os itens,
  // nao existe "mais pedido" para mostrar.
  const frequentCatalogItems =
    countsStock && !hasFrequencyRanking(frequentItems)
      ? []
      : getFrequentCatalogItems(catalog, frequentItems)
  const requestedGroups = countsStock
    ? collectStockGroups(catalog, selections, skippedItemIds)
    : collectRequestedGroups(catalog, selections)
  const requestedItemsCount = requestedGroups.reduce(
    (sum, group) => sum + group.items.length,
    0,
  )
  const filledItemsCount = catalog.reduce(
    (sum, category) => sum + countRequested(category.items),
    0,
  )
  const skippedItemsCount = totalItems - requestedItemsCount
  const visibleItemsCount = filteredCatalog.reduce(
    (sum, category) => sum + category.visibleItems.length,
    0,
  )
  const sanitizedPhone = normalizePhone(phone)
  const messagePreview = requestedItemsCount
    ? buildWhatsAppMessage(
        storeName.trim() || profile.defaultStoreName,
        requestedGroups,
      )
    : ''
  const canSend = Boolean(requestedItemsCount && sanitizedPhone)

  function countRequested(items) {
    return items.filter((item) =>
      hasRequestedQuantity(selections[item.id]?.quantity ?? ''),
    ).length
  }

  function getCategoryStatus(items) {
    if (!countsStock) {
      return `${countRequested(items)} itens com quantidade`
    }

    const sentItems = items.filter((item) => !skippedItemIds.includes(item.id))

    return `${sentItems.length} de ${items.length} itens vao na lista`
  }

  function toggleSkipped(itemId) {
    setSkippedItemIds((currentItemIds) =>
      currentItemIds.includes(itemId)
        ? currentItemIds.filter((currentItemId) => currentItemId !== itemId)
        : [...currentItemIds, itemId],
    )
  }

  function updateQuantity(itemId, quantity) {
    setSelections((currentSelections) => ({
      ...currentSelections,
      [itemId]: {
        quantity,
      },
    }))
  }

  function adjustQuantity(itemId, delta) {
    setSelections((currentSelections) => {
      const currentQuantity = parseQuantity(
        currentSelections[itemId]?.quantity ?? '',
      )
      const nextQuantity = Math.max(currentQuantity + delta, 0)

      return {
        ...currentSelections,
        [itemId]: {
          quantity: formatQuantity(nextQuantity),
        },
      }
    })
  }

  function clearCategory(items) {
    setSelections((currentSelections) => {
      const nextSelections = { ...currentSelections }

      items.forEach((item) => {
        nextSelections[item.id] = {
          quantity: '',
        }
      })

      return nextSelections
    })
  }

  function handleResetSelections() {
    setSelections(createInitialSelections(catalog))
  }

  function handleSwitchProfile() {
    if (
      filledItemsCount &&
      !window.confirm('Trocar de perfil apaga as quantidades preenchidas. Continuar?')
    ) {
      return
    }

    onSwitchProfile()
  }

  function handleSendToWhatsApp() {
    if (!sanitizedPhone) {
      window.alert('Informe um numero de WhatsApp com DDD.')
      return
    }

    if (!requestedItemsCount) {
      window.alert(
        countsStock
          ? 'Todos os itens estao marcados para nao enviar.'
          : 'Preencha pelo menos uma quantidade maior que zero.',
      )
      return
    }

    const url = `https://wa.me/${sanitizedPhone}?text=${encodeURIComponent(messagePreview)}`
    window.open(url, '_blank', 'noopener,noreferrer')

    recordOrder(
      historyStorageKey,
      requestedGroups.flatMap((group) => group.items.map((item) => item.id)),
    )
    setFrequentItems(readFrequentItems(historyStorageKey))
  }

  const cardProps = {
    selections,
    skippedItemIds,
    onAdjust: adjustQuantity,
    onToggleSkipped: countsStock ? toggleSkipped : null,
    onUpdate: updateQuantity,
  }

  return (
    <div className="app-shell" data-profile={profile.id}>
      <div className="page-frame">
        <header className="topbar">
          <div className="topbar-copy">
            <div className="topbar-profile">
              <p className="eyebrow">{profile.name}</p>
              <button
                type="button"
                className="mini-button"
                onClick={handleSwitchProfile}
              >
                Trocar perfil
              </button>
            </div>
            <h1>Lista de compras</h1>
            <p className="topbar-note">
              {countsStock
                ? 'Informe quanto tem de cada item. O zero tambem vai na lista. Marque "Nao enviar" no que nao precisa.'
                : 'Use os botoes de + e - ou digite a quantidade. O que for maior que zero entra no pedido.'}
            </p>
          </div>

          <div className="topbar-form">
            <label className="field">
              <span>Loja</span>
              <input
                type="text"
                placeholder="Opcional"
                value={storeName}
                onChange={(event) => setStoreName(event.target.value)}
              />
            </label>

            <label className="field">
              <span>WhatsApp</span>
              <input
                type="tel"
                placeholder="5588999999999"
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
              />
            </label>

            <label className="field">
              <span>Buscar</span>
              <input
                type="search"
                placeholder="Item ou categoria"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </label>
          </div>

          <div className="topbar-meta">
            <span className="meta-chip">
              {requestedItemsCount} itens {countsStock ? 'na lista' : 'no pedido'}
            </span>
            <span className="meta-chip">
              {query
                ? `${visibleItemsCount} resultados`
                : `${totalItems} itens disponiveis`}
            </span>
          </div>
        </header>

        <main className="catalog-grid" aria-label="Categorias da lista">
          {!query && frequentCatalogItems.length ? (
            <CategoryCard
              className="is-frequent"
              title="Mais pedidos"
              status={`Uso diario: os itens mais pedidos nos ultimos ${HISTORY_DAYS} dias`}
              items={frequentCatalogItems}
              canClear={countRequested(frequentCatalogItems) > 0}
              onClear={() => clearCategory(frequentCatalogItems)}
              {...cardProps}
            />
          ) : null}

          {filteredCatalog.length ? (
            filteredCatalog.map((category) => (
              <CategoryCard
                key={category.title}
                title={category.title}
                status={getCategoryStatus(category.items)}
                items={category.visibleItems}
                canClear={countRequested(category.items) > 0}
                onClear={() => clearCategory(category.items)}
                {...cardProps}
              />
            ))
          ) : (
            <section className="empty-state">
              <p className="eyebrow">Sem resultado</p>
              <h2>Nenhum item encontrado.</h2>
              <p>Revise a busca para voltar a ver as categorias.</p>
            </section>
          )}
        </main>

        <footer className="action-bar">
          <div className="action-copy">
            <strong>
              {requestedItemsCount
                ? `${requestedItemsCount} itens prontos para envio`
                : countsStock
                  ? 'Nenhum item na lista'
                  : 'Nenhum item no pedido'}
            </strong>
            <span>
              {skippedItemsCount > 0 && countsStock
                ? `${skippedItemsCount} marcados para nao enviar. `
                : ''}
              {!requestedItemsCount
                ? countsStock
                  ? 'Desmarque os itens que precisam ir na lista.'
                  : 'Preencha as quantidades que precisam ser compradas.'
                : sanitizedPhone
                  ? `Mensagem pronta para ${sanitizedPhone}.`
                  : 'Informe o WhatsApp para liberar o envio.'}
            </span>
          </div>

          <div className="action-buttons">
            <button
              type="button"
              className="ghost-button"
              onClick={handleResetSelections}
              disabled={!filledItemsCount}
            >
              Zerar tudo
            </button>

            <button
              type="button"
              className="primary-button"
              onClick={handleSendToWhatsApp}
              disabled={!canSend}
            >
              Enviar no WhatsApp
            </button>
          </div>
        </footer>
      </div>
    </div>
  )
}

function App() {
  const [profile, setProfile] = useState(readActiveProfile)

  useEffect(() => {
    storeActiveProfile(profile)
    document.title = profile
      ? `Lista de Compras - ${profile.name}`
      : 'Lista de Compras'
  }, [profile])

  if (!profile) {
    return <PinPage onUnlock={setProfile} />
  }

  return (
    <ShoppingList
      key={profile.id}
      profile={profile}
      onSwitchProfile={() => setProfile(null)}
    />
  )
}

export default App
