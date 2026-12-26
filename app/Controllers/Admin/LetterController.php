<?php
declare(strict_types=1);

namespace App\Controllers\Admin;

use App\Core\Database as DB;
use App\Core\Request;

final class LetterController extends Controller
{
    public function edit(): void
    {
        $this->page('letter', 'الرسالة', ['letter' => DB::one('SELECT * FROM letters WHERE id=1')]);
    }

    public function save(): void
    {
        // The text is saved before the uploads. An upload problem never loses the letter.
        DB::update('letters', 1, [
            'title' => Request::str('title', 160),
            'body' => Request::str('body', 15000),
            'signature' => Request::str('signature', 160),
        ]);
        \App\Models\Settings::save(['letter_seal' => Request::str('letter_seal', 200)]);
        DB::update('letters', 1, [
            'photo_media_id' => $this->mediaField('photo_media_id', 'image'),
        ]);
        $this->done('/admin/letter', 'حُفظت الرسالة.');
    }
}
