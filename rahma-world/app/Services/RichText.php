<?php
declare(strict_types=1);

namespace App\Services;

/**
 * Safe formatting. The text is escaped first, so HTML from the editor is never active.
 * **bold**, *italic*, "> " for a quotation, "---" for a divider.
 */
final class RichText
{
    public static function render(string $text): string
    {
        $out = '';
        foreach (preg_split('/\n\s*\n/', trim($text)) ?: [] as $block) {
            $block = trim($block);
            if ($block === '') {
                continue;
            }
            if (preg_match('/^-{3,}$/', $block)) {
                $out .= '<hr>';
                continue;
            }
            $quote = !preg_match('/^(?!>)/m', $block);
            if ($quote) {
                $block = preg_replace('/^>\s?/m', '', $block);
            }
            $html = e($block);
            $html = preg_replace('/\*\*(?=\S)(.+?)(?<=\S)\*\*/us', '<strong>$1</strong>', $html);
            $html = preg_replace('/(?<!\*)\*(?=\S)([^*]+?)(?<=\S)\*(?!\*)/us', '<em>$1</em>', $html);
            if ($quote) { // each line has its own element, so a verse can look like a verse
                $out .= '<blockquote dir="auto"><span>' . str_replace("\n", '</span><span>', $html) . '</span></blockquote>';
                continue;
            }
            // A paragraph that is completely bold is the main sentence of the message.
            $class = preg_match('/^<strong>(?:(?!<\/strong>).)+<\/strong>$/us', $html) ? ' class="loud"' : '';
            $out .= "<p dir=\"auto\"$class>" . str_replace("\n", '<br>', $html) . '</p>';
        }
        return $out;
    }
}
