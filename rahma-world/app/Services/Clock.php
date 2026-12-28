<?php
declare(strict_types=1);

namespace App\Services;

use App\Models\Settings;
use DateTimeImmutable;
use DateTimeZone;

/** All personal dates use Asia/Riyadh. The server clock is the reference, not the phone. */
final class Clock
{
    public static function tz(): DateTimeZone
    {
        return new DateTimeZone('Asia/Riyadh');
    }

    public static function nowMs(): int
    {
        return (int) round(microtime(true) * 1000);
    }

    public static function countdownTarget(): DateTimeImmutable
    {
        return self::parse(Settings::get('countdown_target')) ?? new DateTimeImmutable('2027-01-01 00:00', self::tz());
    }

    /** Accepts "2027-01-01T00:00" or "2027-01-01 00:00" as Riyadh time. */
    public static function parse(string $value): ?DateTimeImmutable
    {
        $value = str_replace('T', ' ', trim($value));
        $d = DateTimeImmutable::createFromFormat('!Y-m-d H:i', $value, self::tz());
        return $d && $d->format('Y-m-d H:i') === $value ? $d : null;
    }

    /** Days until the next birthday. 0 means today. NULL means that no date is set. */
    public static function daysToBirthday(string $date, ?DateTimeImmutable $now = null): ?int
    {
        $b = DateTimeImmutable::createFromFormat('!Y-m-d', $date, self::tz());
        if (!$b || $b->format('Y-m-d') !== $date) {
            return null;
        }
        $today = ($now ?? new DateTimeImmutable('now'))->setTimezone(self::tz())->setTime(0, 0);
        for ($year = (int) $today->format('Y'); ; $year++) {
            $day = $b->format('m-d');
            if ($day === '02-29' && !checkdate(2, 29, $year)) {
                $day = '02-28';
            }
            $next = new DateTimeImmutable("$year-$day", self::tz());
            if ($next >= $today) {
                return (int) $today->diff($next)->days;
            }
        }
    }
}
