<?php
namespace Grav\Theme;

use Grav\Common\Grav;
use Grav\Common\Theme;

class Lorenz extends Theme
{
    public static function getSubscribedEvents()
    {
        return [
            'onThemeInitialized'    => ['onThemeInitialized', 0],
            'onTwigLoader'          => ['onTwigLoader', 0],
            'onTwigInitialized'     => ['onTwigInitialized', 0],
        ];
    }

    public function onThemeInitialized()
    {
    }

    // Add images to twig template paths to allow inclusion of SVG files
    public function onTwigLoader()
    {
        $theme_paths = Grav::instance()['locator']->findResources('theme://images');
        foreach ($theme_paths as $images_path) {
            $this->grav['twig']->addPath($images_path, 'images');
        }
    }

    public function onTwigInitialized()
    {
        $twig = $this->grav['twig'];

        $form_class_variables = [
            'form_button_outer_classes' => 'button-wrapper',
            'form_button_classes' => 'btn',
            'form_errors_classes' => '',
            'form_field_outer_classes' => 'form-group',
            'form_field_outer_label_classes' => 'form-label-wrapper',
            'form_field_label_classes' => 'form-label',
            'form_field_input_classes' => 'form-input',
            'form_field_textarea_classes' => 'form-input',
            'form_field_select_classes' => 'form-select',
            'form_field_radio_classes' => 'form-radio',
            'form_field_checkbox_classes' => 'form-checkbox',
        ];

        $twig->twig_vars = array_merge($twig->twig_vars, $form_class_variables);

        if (isset($twig->twig)) {
            $twig->twig->addFilter(new \Twig\TwigFilter('lorenz_gallery', [$this, 'renderGallery'], ['is_safe' => ['html']]));
        }
    }

    /**
     * Turn the markdown-rendered gallery content into a structured,
     * caption-preserving gallery grid.
     *
     * Input is the normal Grav markdown output:
     *   <h2>Käfer</h2>
     *   <p><a href="..." rel="lightbox"><img alt="Caption" src="..." /></a>...</p>
     * Output keeps the image links (so the lightbox can still open the large
     * image) and adds figure/caption markup.
     */
    public function renderGallery($html)
    {
        if (!is_string($html) || trim($html) === '') {
            return '';
        }

        $previous = libxml_use_internal_errors(true);
        $dom = new \DOMDocument('1.0', 'UTF-8');
        $wrapped = '<!DOCTYPE html><html><head><meta charset="utf-8"></head><body>'
            . '<div id="lorenz-gallery-source">' . $html . '</div></body></html>';
        $dom->loadHTML($wrapped, LIBXML_HTML_NODEFDTD);
        libxml_clear_errors();
        libxml_use_internal_errors($previous);

        $container = $dom->getElementById('lorenz-gallery-source');
        if (!$container) {
            return $html;
        }

        $groups = [];

        foreach ($container->childNodes as $node) {
            if ($node->nodeType === XML_TEXT_NODE) {
                continue;
            }

            if ($node->nodeType !== XML_ELEMENT_NODE) {
                continue;
            }

            $tag = strtolower($node->nodeName);

            if (in_array($tag, ['h2', 'h3', 'h4'], true)) {
                $title = trim(preg_replace('/\s+/u', ' ', $node->textContent));
                if ($title !== '') {
                    $groups[] = ['title' => $title, 'items' => []];
                }
                continue;
            }

            if ($tag === 'p') {
                $anchors = [];
                foreach ($node->getElementsByTagName('a') as $anchor) {
                    if ($anchor->getElementsByTagName('img')->length > 0) {
                        $anchors[] = $anchor;
                    }
                }

                if (!empty($anchors)) {
                    if (empty($groups)) {
                        $groups[] = ['title' => '', 'items' => []];
                    }
                    $groupIndex = count($groups) - 1;

                    foreach ($anchors as $anchor) {
                        $img = $anchor->getElementsByTagName('img')->item(0);
                        if (!$img) {
                            continue;
                        }

                        $src = $anchor->getAttribute('href') ?: $img->getAttribute('src');
                        $thumb = $img->getAttribute('src');
                        if ($src === '' || $thumb === '') {
                            continue;
                        }

                        $caption = trim($img->getAttribute('alt'));
                        $title = trim($img->getAttribute('title'));
                        if ($caption === '') {
                            $caption = $title;
                        }

                        $groups[$groupIndex]['items'][] = [
                            'href'    => $src,
                            'thumb'   => $thumb,
                            'caption' => $caption,
                        ];
                    }
                    continue;
                }

                // Legacy gallery markup uses **Group name** paragraphs.
                $text = trim(preg_replace('/\s+/u', ' ', $node->textContent));
                $strongs = $node->getElementsByTagName('strong');
                if ($text !== '' && $strongs->length === 1
                    && $text === trim(preg_replace('/\s+/u', ' ', $strongs->item(0)->textContent))) {
                    $groups[] = ['title' => $text, 'items' => []];
                }
            }
        }

        $groups = array_values(array_filter($groups, static function ($group) {
            return !empty($group['items']);
        }));

        if (empty($groups)) {
            return $html;
        }

        $esc = static function ($value) {
            return htmlspecialchars((string) $value, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
        };

        $out = '<div class="gallery" data-gallery>';

        // Group navigation when there is more than one group.
        if (count($groups) > 1) {
            $out .= '<nav class="gallery-nav" aria-label="Galeriebereiche">';
            foreach ($groups as $group) {
                $anchor = 'galerie-' . preg_replace('/[^a-z0-9]+/i', '-', strtolower($group['title'] ?: 'bilder'));
                $anchor = trim($anchor, '-');
                $out .= '<a href="#' . $esc($anchor) . '">' . $esc($group['title'] ?: 'Bilder')
                    . ' <span>' . count($group['items']) . '</span></a>';
            }
            $out .= '</nav>';
        }

        foreach ($groups as $group) {
            $anchor = 'galerie-' . preg_replace('/[^a-z0-9]+/i', '-', strtolower($group['title'] ?: 'bilder'));
            $anchor = trim($anchor, '-');
            $out .= '<section class="gallery-group" id="' . $esc($anchor) . '">';
            if ($group['title'] !== '') {
                $out .= '<div class="gallery-group__head"><h2>' . $esc($group['title']) . '</h2>'
                    . '<span>' . count($group['items']) . ' Bilder</span></div>';
            }
            $out .= '<div class="gallery-grid">';
            foreach ($group['items'] as $item) {
                $caption = $item['caption'];
                $out .= '<figure class="gallery-card">'
                    . '<a class="gallery-item" href="' . $esc($item['href']) . '"'
                    . ' data-caption="' . $esc($caption) . '"'
                    . ' aria-label="' . $esc($caption !== '' ? 'Bild vergrößern: ' . $caption : 'Bild vergrößern') . '">'
                    . '<span class="gallery-card__media">'
                    . '<img src="' . $esc($item['thumb']) . '" alt="' . $esc($caption) . '" loading="lazy" decoding="async">'
                    . '</span>'
                    . '<span class="gallery-card__caption">' . $esc($caption) . '</span>'
                    . '</a>'
                    . '</figure>';
            }
            $out .= '</div></section>';
        }

        $out .= '</div>';

        return $out;
    }
}
