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
            $html = str_replace("\n", '<br>', $html);
            $out .= $quote ? "<blockquote dir=\"auto\">$html</blockquote>" : "<p dir=\"auto\">$html</p>";
        }
        return $out;
    }
}
