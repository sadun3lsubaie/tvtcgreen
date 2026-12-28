-- RAHMA database schema. MySQL 8+ and MariaDB 10.4+ (XAMPP).
-- All times are UTC. The control panel shows them in Asia/Riyadh.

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

CREATE TABLE environments (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    slug VARCHAR(30) NOT NULL,
    kind ENUM('world','room') NOT NULL,
    title VARCHAR(120) NOT NULL,
    welcome VARCHAR(400) NOT NULL DEFAULT '',
    description VARCHAR(400) NOT NULL DEFAULT '',
    whispers TEXT NOT NULL,
    is_enabled TINYINT(1) NOT NULL DEFAULT 1,
    sort_order INT UNSIGNED NOT NULL DEFAULT 0,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_environment_slug (slug),
    KEY ix_environment_order (kind, is_enabled, sort_order)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- An object in a world. travel_at is the place on the way (0 to 150). pos_x and pos_y are the place on the screen (-100 to 100).
CREATE TABLE locations (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    environment_id INT UNSIGNED NOT NULL,
    slug VARCHAR(40) NOT NULL,
    name VARCHAR(120) NOT NULL,
    object_type VARCHAR(20) NOT NULL,
    travel_at SMALLINT UNSIGNED NOT NULL,
    pos_x TINYINT NOT NULL DEFAULT 0,
    pos_y TINYINT NOT NULL DEFAULT 0,
    is_enabled TINYINT(1) NOT NULL DEFAULT 1,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_location_slug (slug),
    KEY ix_location_environment (environment_id, travel_at),
    CONSTRAINT fk_location_environment FOREIGN KEY (environment_id) REFERENCES environments (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE message_categories (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    name VARCHAR(60) NOT NULL,
    sort_order INT UNSIGNED NOT NULL DEFAULT 0,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_message_category (name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE romantic_messages (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    category_id INT UNSIGNED NULL,
    location_id INT UNSIGNED NULL,
    title VARCHAR(160) NOT NULL DEFAULT '',
    body TEXT NOT NULL,
    presentation ENUM('whisper','letter') NOT NULL DEFAULT 'whisper',
    unlock_after SMALLINT UNSIGNED NOT NULL DEFAULT 0,
    sort_order INT UNSIGNED NOT NULL DEFAULT 0,
    is_active TINYINT(1) NOT NULL DEFAULT 1,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY ix_message_location (location_id, is_active, sort_order),
    KEY ix_message_category (category_id),
    CONSTRAINT fk_message_category FOREIGN KEY (category_id) REFERENCES message_categories (id) ON DELETE SET NULL,
    CONSTRAINT fk_message_location FOREIGN KEY (location_id) REFERENCES locations (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- One rule for each environment. No rule: it is always open.
CREATE TABLE unlock_rules (
    environment_id INT UNSIGNED NOT NULL,
    rule ENUM('count','location') NOT NULL,
    needed SMALLINT UNSIGNED NOT NULL DEFAULT 0,
    location_id INT UNSIGNED NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (environment_id),
    KEY ix_rule_location (location_id),
    CONSTRAINT fk_rule_environment FOREIGN KEY (environment_id) REFERENCES environments (id) ON DELETE CASCADE,
    CONSTRAINT fk_rule_location FOREIGN KEY (location_id) REFERENCES locations (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE discoveries (
    user_id INT UNSIGNED NOT NULL,
    message_id INT UNSIGNED NOT NULL,
    location_id INT UNSIGNED NULL,
    found_at DATETIME NOT NULL,
    PRIMARY KEY (user_id, message_id),
    KEY ix_discovery_message (message_id),
    KEY ix_discovery_location (location_id),
    CONSTRAINT fk_discovery_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT fk_discovery_message FOREIGN KEY (message_id) REFERENCES romantic_messages (id) ON DELETE CASCADE,
    CONSTRAINT fk_discovery_location FOREIGN KEY (location_id) REFERENCES locations (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE visitor_progress (
    user_id INT UNSIGNED NOT NULL,
    environment_id INT UNSIGNED NOT NULL,
    visits INT UNSIGNED NOT NULL DEFAULT 1,
    last_visited_at DATETIME NOT NULL,
    PRIMARY KEY (user_id, environment_id),
    KEY ix_progress_environment (environment_id),
    CONSTRAINT fk_progress_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT fk_progress_environment FOREIGN KEY (environment_id) REFERENCES environments (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE letters (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    title VARCHAR(160) NOT NULL DEFAULT '',
    body MEDIUMTEXT NOT NULL,
    signature VARCHAR(160) NOT NULL DEFAULT '',
    hidden_message TEXT NOT NULL,
    photo_media_id INT UNSIGNED NULL,
    voice_media_id INT UNSIGNED NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY ix_letter_photo (photo_media_id),
    KEY ix_letter_voice (voice_media_id),
    CONSTRAINT fk_letter_photo FOREIGN KEY (photo_media_id) REFERENCES media (id) ON DELETE SET NULL,
    CONSTRAINT fk_letter_voice FOREIGN KEY (voice_media_id) REFERENCES media (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- A sound file for one environment, or for all of them (environment_id is NULL). Without a file, the browser makes the sound.
CREATE TABLE audio_tracks (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    media_id INT UNSIGNED NOT NULL,
    environment_id INT UNSIGNED NULL,
    volume TINYINT UNSIGNED NOT NULL DEFAULT 60,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_track_environment (environment_id),
    KEY ix_track_media (media_id),
    CONSTRAINT fk_track_media FOREIGN KEY (media_id) REFERENCES media (id) ON DELETE CASCADE,
    CONSTRAINT fk_track_environment FOREIGN KEY (environment_id) REFERENCES environments (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
