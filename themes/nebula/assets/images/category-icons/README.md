# Category icons

Drop one icon per category in this folder. The theme picks them up
automatically on the `/categories/` page (information cards on desktop, compact
app grid on mobile).

## Naming

Use the category name as the file name, for example:

```
network.svg
docker.png
media.webp
```

- Matching is case-insensitive (`Docker.svg` also works).
- Spaces may be written as hyphens (`home lab` -> `home-lab.svg`).
- Supported extensions: `svg`, `webp`, `png`, `avif`, `jpg`, `jpeg`, `gif`, `ico`.
- Around 128x128 px is ideal. Square images with transparent backgrounds look
  best; the theme draws its own tinted rounded tile behind them.
- Categories without an icon show a themed folder tile, so the layout never
  breaks while you are still collecting icons.

## Alternative location

Icons can also live in the site (not the theme) at
`assets/images/category-icons/` or `static/images/category-icons/`. The
project-level `assets/` folder is checked before this one.
