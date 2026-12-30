# Lista de compras (v1)

Checklist de compras que monta o pedido e envia para um numero de WhatsApp.
Publicado na raiz do GitHub Pages. O sistema de estoque (v2) fica em `../list-shop-tbt`.

## Perfis

Cada loja abre a propria lista com um PIN. Nome, PIN e itens ficam em:

- `src/profiles.js`: nome e PIN de cada perfil
- `src/catalog.js`: itens (`TBT_CATALOG` e `DUMBO_CATALOG`)

O nome da loja e o WhatsApp sao salvos por perfil, em cada aparelho.
O PIN so escolhe a lista: por ser um site estatico, ele nao protege dados sigilosos.

## Contagem (Dumbo)

Com `countsStock: true` no perfil, a lista informa quanto tem de cada item. Todos
vao na mensagem, inclusive com zero, menos os marcados com "Nao enviar". A
marcacao fica salva no aparelho ate ser desfeita.

## Mais pedidos

Ao tocar em "Enviar no WhatsApp", os itens do pedido entram no historico do
perfil (`src/orderHistory.js`). O topico "Mais pedidos" mostra no topo os 10
itens pedidos em mais dias diferentes nos ultimos 15 dias. Dias mais antigos sao
apagados sozinhos.

O historico fica no `localStorage`, ou seja, cada aparelho tem o seu.

## Scripts

- `npm run dev`
- `npm run build`
- `npm run lint`
