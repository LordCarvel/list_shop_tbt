# Lista de compras (v1)

Checklist de compras que monta o pedido e envia para um numero de WhatsApp.
Publicado na raiz do GitHub Pages. O sistema de estoque (v2) fica em `../list-shop-tbt`.

## Perfis

Cada loja abre a propria lista com um PIN. Nome, PIN e itens ficam em:

- `src/profiles.js`: nome e PIN de cada perfil
- `src/catalog.js`: itens (`TBT_CATALOG` e `DUMBO_CATALOG`)

O nome da loja e o WhatsApp sao salvos por perfil, em cada aparelho.
O PIN so escolhe a lista: por ser um site estatico, ele nao protege dados sigilosos.

## Scripts

- `npm run dev`
- `npm run build`
- `npm run lint`
