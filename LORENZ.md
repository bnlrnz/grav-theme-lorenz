# Lorenz theme

This repository is a fork of Grav's Quark theme (`getgrav/grav-theme-quark`).
The `main` branch is based on upstream Quark 2.1.9 plus the Lorenz customizations.

## Updating from upstream Quark

```bash
git fetch upstream --tags
git merge <new-upstream-tag>
```

## Deploy to lorenzjoerg.de

```bash
sudo ./bin/deploy-theme
```

The script copies the theme to `/var/www/grav/user/themes/lorenz` (excluding
`.git` and `bin/`), fixes ownership/permissions, and clears Grav's cache.
Override the site root with `SITE_ROOT=/path/to/grav`.
