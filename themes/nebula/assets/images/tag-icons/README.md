# Tag icons

Drop one icon per tag in this folder. The theme picks them up automatically on
the `/tags/` page and in the sidebar / console tag clouds.

## Naming

Use the tag name as the file name, for example:

```
docker.svg
ubuntu.png
openwrt.webp
```

- Matching is case-insensitive (`Docker.svg` also works).
- Spaces may be written as hyphens (`home assistant` -> `home-assistant.svg`).
- Supported extensions: `svg`, `webp`, `png`, `avif`, `jpg`, `jpeg`, `gif`, `ico`.
- Around 128x128 px is ideal. Square images look best; transparent
  backgrounds are recommended.
- Tags without an icon show a themed hashtag tile, so the layout never
  breaks while you are still collecting icons.

## Alternative location

Icons can also live in the site (not the theme) at
`assets/images/tag-icons/` or `static/images/tag-icons/`. The project-level
`assets/` folder is checked before this one.
