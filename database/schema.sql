-- FATOOM database schema. MySQL 8+ and MariaDB 10.4+ (XAMPP).
-- All times are UTC. The application shows them in Asia/Riyadh.

CREATE TABLE users (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    role ENUM('admin','visitor') NOT NULL,
    username VARCHAR(60) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    last_login_at DATETIME NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_users_username (username),
    KEY ix_users_role (role)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE site_settings (
    setting_key VARCHAR(60) NOT NULL,
    setting_value TEXT NOT NULL,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (setting_key)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE sections (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    slug VARCHAR(30) NOT NULL,
    title_ar VARCHAR(120) NOT NULL,
    title_en VARCHAR(120) NOT NULL,
    is_enabled TINYINT(1) NOT NULL DEFAULT 1,
    sort_order INT UNSIGNED NOT NULL DEFAULT 0,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_sections_slug (slug)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE section_visits (
    user_id INT UNSIGNED NOT NULL,
    section_id INT UNSIGNED NOT NULL,
    first_visited_at DATETIME NOT NULL,
    PRIMARY KEY (user_id, section_id),
    KEY ix_visits_section (section_id),
    CONSTRAINT fk_visits_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT fk_visits_section FOREIGN KEY (section_id) REFERENCES sections (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE media (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    public_id CHAR(32) NOT NULL,
    kind ENUM('image','audio') NOT NULL,
    storage_name VARCHAR(80) NOT NULL,
    thumb_name VARCHAR(80) NULL,
    title VARCHAR(160) NOT NULL DEFAULT '',
    mime VARCHAR(60) NOT NULL,
    size_bytes INT UNSIGNED NOT NULL,
    width INT UNSIGNED NULL,
    height INT UNSIGNED NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_media_public (public_id),
    KEY ix_media_kind (kind, id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE gallery_categories (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    name VARCHAR(60) NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_category_name (name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE gallery (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    media_id INT UNSIGNED NOT NULL,
    category_id INT UNSIGNED NULL,
    caption VARCHAR(300) NOT NULL DEFAULT '',
    is_favorite TINYINT(1) NOT NULL DEFAULT 0,
    is_active TINYINT(1) NOT NULL DEFAULT 1,
    sort_order INT UNSIGNED NOT NULL DEFAULT 0,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_gallery_media (media_id),
    KEY ix_gallery_order (is_active, sort_order),
    KEY ix_gallery_category (category_id),
    CONSTRAINT fk_gallery_media FOREIGN KEY (media_id) REFERENCES media (id) ON DELETE CASCADE,
    CONSTRAINT fk_gallery_category FOREIGN KEY (category_id) REFERENCES gallery_categories (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- The personal note behind a photograph. It appears when she opens the photograph.
CREATE TABLE memories (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    gallery_id INT UNSIGNED NOT NULL,
    note TEXT NOT NULL,
    happened_on DATE NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_memories_gallery (gallery_id),
    CONSTRAINT fk_memories_gallery FOREIGN KEY (gallery_id) REFERENCES gallery (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE game_questions (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    question VARCHAR(300) NOT NULL,
    is_placeholder TINYINT(1) NOT NULL DEFAULT 0,
    is_active TINYINT(1) NOT NULL DEFAULT 1,
    sort_order INT UNSIGNED NOT NULL DEFAULT 0,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY ix_questions_order (is_active, is_placeholder, sort_order)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE game_answers (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    question_id INT UNSIGNED NOT NULL,
    answer VARCHAR(200) NOT NULL,
    is_correct TINYINT(1) NOT NULL DEFAULT 0,
    sort_order TINYINT UNSIGNED NOT NULL DEFAULT 0,
    PRIMARY KEY (id),
    KEY ix_answers_question (question_id, sort_order),
    CONSTRAINT fk_answers_question FOREIGN KEY (question_id) REFERENCES game_questions (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE game_sessions (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    user_id INT UNSIGNED NULL,
    is_preview TINYINT(1) NOT NULL DEFAULT 0,
    score SMALLINT UNSIGNED NULL,
    total SMALLINT UNSIGNED NOT NULL,
    started_at DATETIME NOT NULL,
    completed_at DATETIME NULL,
    PRIMARY KEY (id),
    KEY ix_game_sessions_user (user_id),
    CONSTRAINT fk_game_sessions_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- One row for each question of a round. answer_id stays NULL until she answers.
CREATE TABLE game_session_answers (
    session_id INT UNSIGNED NOT NULL,
    question_id INT UNSIGNED NOT NULL,
    answer_id INT UNSIGNED NULL,
    is_correct TINYINT(1) NULL,
    PRIMARY KEY (session_id, question_id),
    KEY ix_gsa_question (question_id),
    KEY ix_gsa_answer (answer_id),
    CONSTRAINT fk_gsa_session FOREIGN KEY (session_id) REFERENCES game_sessions (id) ON DELETE CASCADE,
    CONSTRAINT fk_gsa_question FOREIGN KEY (question_id) REFERENCES game_questions (id) ON DELETE CASCADE,
    CONSTRAINT fk_gsa_answer FOREIGN KEY (answer_id) REFERENCES game_answers (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE love_reasons (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    body VARCHAR(600) NOT NULL DEFAULT '',
    is_milestone TINYINT(1) NOT NULL DEFAULT 0,
    is_active TINYINT(1) NOT NULL DEFAULT 1,
    sort_order INT UNSIGNED NOT NULL DEFAULT 0,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY ix_reasons_order (sort_order)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE letters (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    title VARCHAR(160) NOT NULL DEFAULT '',
    body TEXT NOT NULL,
    signature VARCHAR(160) NOT NULL DEFAULT '',
    photo_media_id INT UNSIGNED NULL,
    audio_media_id INT UNSIGNED NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY ix_letters_photo (photo_media_id),
    KEY ix_letters_audio (audio_media_id),
    CONSTRAINT fk_letters_photo FOREIGN KEY (photo_media_id) REFERENCES media (id) ON DELETE SET NULL,
    CONSTRAINT fk_letters_audio FOREIGN KEY (audio_media_id) REFERENCES media (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE surprise_settings (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    is_enabled TINYINT(1) NOT NULL DEFAULT 1,
    unlock_mode ENUM('explore','date','always') NOT NULL DEFAULT 'explore',
    required_sections TINYINT UNSIGNED NOT NULL DEFAULT 6,
    unlock_at DATETIME NULL,
    title VARCHAR(160) NOT NULL DEFAULT '',
    message TEXT NOT NULL,
    photo_media_id INT UNSIGNED NULL,
    audio_media_id INT UNSIGNED NULL,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY ix_surprise_photo (photo_media_id),
    KEY ix_surprise_audio (audio_media_id),
    CONSTRAINT fk_surprise_photo FOREIGN KEY (photo_media_id) REFERENCES media (id) ON DELETE SET NULL,
    CONSTRAINT fk_surprise_audio FOREIGN KEY (audio_media_id) REFERENCES media (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE login_logs (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    scope ENUM('admin','visitor') NOT NULL,
    ip VARCHAR(45) NOT NULL,
    user_agent VARCHAR(255) NOT NULL DEFAULT '',
    success TINYINT(1) NOT NULL DEFAULT 0,
    created_at DATETIME NOT NULL,
    PRIMARY KEY (id),
    KEY ix_login_throttle (scope, success, created_at, ip)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE activity_logs (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    user_id INT UNSIGNED NULL,
    action VARCHAR(200) NOT NULL,
    created_at DATETIME NOT NULL,
    PRIMARY KEY (id),
    KEY ix_activity_created (created_at),
    KEY ix_activity_user (user_id),
    CONSTRAINT fk_activity_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
