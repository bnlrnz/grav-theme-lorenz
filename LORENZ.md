# Lorenz theme

This repository is a fork of Grav's Quark theme (`getgrav/grav-theme-quark`).
The `main` branch is based on upstream Quark 2.1.9 plus the Lorenz customizations.

## Updating from upstream Quark

```bash
git fetch upstream --tags
git merge <new-upstream-tag>
```

## Theme structure

- `css/custom.css` contains the complete design layer loaded after Quark/Spectre.
- `js/site.js` handles the mobile navigation, header state, gallery lightbox and the
  consent-gated reCAPTCHA loading for the contact form.
- `lorenz.php` provides the `lorenz_gallery` Twig filter that turns the gallery
  markdown (image alt text = caption) into the responsive gallery grid.
- `templates/modular/` contains the landing page modules; `gallery.html.twig`,
  `form.html.twig` and `default.html.twig` cover the subpages.

## Deploy to lorenzjoerg.de

```bash
sudo ./bin/deploy-theme
```

The script copies the theme to `/var/www/grav/user/themes/lorenz` (excluding
`.git` and `bin/`), fixes ownership/permissions, and clears Grav's cache.
Override the site root with `SITE_ROOT=/path/to/grav`.
