

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
SET time_zone = "+00:00";
SET FOREIGN_KEY_CHECKS=0;

DROP TABLE IF EXISTS `addresses`;
CREATE TABLE `addresses` (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_id` int NOT NULL,
  `street` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `number` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL,
  `complement` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `neighborhood` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `city` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `state` char(2) COLLATE utf8mb4_unicode_ci NOT NULL,
  `zip_code` varchar(10) COLLATE utf8mb4_unicode_ci NOT NULL,
  `country` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT 'Brasil',
  `is_default` tinyint(1) DEFAULT '0',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `recipient` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `user_id` (`user_id`),
  CONSTRAINT `addresses_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=11 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
INSERT INTO `addresses` (`id`, `user_id`, `street`, `number`, `complement`, `neighborhood`, `city`, `state`, `zip_code`, `country`, `is_default`, `created_at`, `updated_at`, `recipient`) VALUES (9, 8, 'Rua Rodolpho Barban', '228', 'casa', 'Jardim Nova JaÃº', 'JaÃº', 'SP', '17213480', 'Brasil', 0, '2026-01-25 02:12:36', '2026-01-25 02:12:36', 'Ricardo');
INSERT INTO `addresses` (`id`, `user_id`, `street`, `number`, `complement`, `neighborhood`, `city`, `state`, `zip_code`, `country`, `is_default`, `created_at`, `updated_at`, `recipient`) VALUES (10, 10, 'Rua Rodolpho Barban', '228', '', 'Jardim Nova JaÃº', 'JaÃº', 'SP', '17213-480', 'Brasil', 0, '2026-03-21 01:45:57', '2026-03-21 01:45:57', 'Ricardo');

DROP TABLE IF EXISTS `admin_login_2fa_codes`;
CREATE TABLE `admin_login_2fa_codes` (
  `id` int NOT NULL AUTO_INCREMENT,
  `admin_id` int NOT NULL,
  `request_id` varchar(64) COLLATE utf8mb4_unicode_ci NOT NULL,
  `code_hash` varchar(128) COLLATE utf8mb4_unicode_ci NOT NULL,
  `target_email` varchar(150) COLLATE utf8mb4_unicode_ci NOT NULL,
  `ip_address` varchar(64) COLLATE utf8mb4_unicode_ci NOT NULL,
  `user_agent` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `expires_at` datetime NOT NULL,
  `attempts` int NOT NULL DEFAULT '0',
  `consumed_at` datetime DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_admin_2fa_request` (`request_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

DROP TABLE IF EXISTS `admin_sessions`;
CREATE TABLE `admin_sessions` (
  `id` int NOT NULL AUTO_INCREMENT,
  `admin_id` int NOT NULL,
  `session_token` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `device_type` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `browser` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `os` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `ip_address` varchar(45) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `revoked_at` timestamp NULL DEFAULT NULL,
  `expires_at` timestamp NOT NULL,
  `last_active` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `admin_id` (`admin_id`),
  CONSTRAINT `admin_sessions_ibfk_1` FOREIGN KEY (`admin_id`) REFERENCES `admin_users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=106 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
INSERT INTO `admin_sessions` (`id`, `admin_id`, `session_token`, `device_type`, `browser`, `os`, `ip_address`, `revoked_at`, `expires_at`, `last_active`, `created_at`) VALUES (1, 1, '0182c967-658b-4390-bb86-75c48d6d665b', 'Desktop', 'Electron 39.2.7', 'Windows 10', '::1', '2026-03-01 03:32:12', '2026-03-01 05:31:31', '2026-03-01 03:32:12', '2026-03-01 03:31:31');
INSERT INTO `admin_sessions` (`id`, `admin_id`, `session_token`, `device_type`, `browser`, `os`, `ip_address`, `revoked_at`, `expires_at`, `last_active`, `created_at`) VALUES (2, 1, '2227b61e-e490-4c37-9824-158868425583', 'Desktop', 'Electron 39.2.7', 'Windows 10', '::1', NULL, '2026-03-01 05:34:49', '2026-03-01 03:36:38', '2026-03-01 03:34:49');
INSERT INTO `admin_sessions` (`id`, `admin_id`, `session_token`, `device_type`, `browser`, `os`, `ip_address`, `revoked_at`, `expires_at`, `last_active`, `created_at`) VALUES (3, 1, '68bde96c-368a-4bd0-8c73-03f4880d8dc6', 'Desktop', 'Chrome 145.0.0.0', 'Windows 10', '::1', NULL, '2026-03-01 05:37:03', '2026-03-01 03:39:27', '2026-03-01 03:37:03');
INSERT INTO `admin_sessions` (`id`, `admin_id`, `session_token`, `device_type`, `browser`, `os`, `ip_address`, `revoked_at`, `expires_at`, `last_active`, `created_at`) VALUES (4, 1, '525a7879-8e0f-44f6-9bdf-602241f31744', 'Desktop', 'Chrome 145.0.0.0', 'Windows 10', '::1', NULL, '2026-03-01 05:42:50', '2026-03-01 03:42:50', '2026-03-01 03:42:49');
INSERT INTO `admin_sessions` (`id`, `admin_id`, `session_token`, `device_type`, `browser`, `os`, `ip_address`, `revoked_at`, `expires_at`, `last_active`, `created_at`) VALUES (5, 1, 'f073d636-55f1-4239-9a44-a5de6813ea59', 'Desktop', 'Electron 39.2.7', 'Windows 10', '::1', NULL, '2026-03-01 18:04:21', '2026-03-01 16:04:21', '2026-03-01 16:04:21');
INSERT INTO `admin_sessions` (`id`, `admin_id`, `session_token`, `device_type`, `browser`, `os`, `ip_address`, `revoked_at`, `expires_at`, `last_active`, `created_at`) VALUES (6, 1, '2bc8b4ea-8bd8-491c-a46a-43f74a209280', 'Desktop', 'Electron 39.2.7', 'Windows 10', '::1', '2026-03-01 22:24:11', '2026-03-02 00:12:32', '2026-03-01 22:24:11', '2026-03-01 22:12:31');
INSERT INTO `admin_sessions` (`id`, `admin_id`, `session_token`, `device_type`, `browser`, `os`, `ip_address`, `revoked_at`, `expires_at`, `last_active`, `created_at`) VALUES (7, 1, '4f605680-d12d-4e17-8d6b-5081faae4216', 'Desktop', 'Electron 39.2.7', 'Windows 10', '::1', '2026-03-01 22:37:08', '2026-03-02 00:24:27', '2026-03-01 22:37:08', '2026-03-01 22:24:27');
INSERT INTO `admin_sessions` (`id`, `admin_id`, `session_token`, `device_type`, `browser`, `os`, `ip_address`, `revoked_at`, `expires_at`, `last_active`, `created_at`) VALUES (8, 1, '366c9588-82be-4a49-a4aa-89e3a032fabb', 'Desktop', 'Electron 39.2.7', 'Windows 10', '::1', NULL, '2026-03-02 00:37:22', '2026-03-01 22:43:52', '2026-03-01 22:37:21');
INSERT INTO `admin_sessions` (`id`, `admin_id`, `session_token`, `device_type`, `browser`, `os`, `ip_address`, `revoked_at`, `expires_at`, `last_active`, `created_at`) VALUES (9, 1, '86a3248e-d052-4e48-b953-54ee7fffa723', 'Desktop', 'Electron 39.2.7', 'Windows 10', '::1', NULL, '2026-03-02 00:46:03', '2026-03-01 22:48:31', '2026-03-01 22:46:03');
INSERT INTO `admin_sessions` (`id`, `admin_id`, `session_token`, `device_type`, `browser`, `os`, `ip_address`, `revoked_at`, `expires_at`, `last_active`, `created_at`) VALUES (10, 1, 'fca31021-2ad5-4d94-b7e0-336654dd6ec6', 'Desktop', 'Chrome 145.0.0.0', 'Windows 10', '::1', NULL, '2026-03-02 00:46:33', '2026-03-01 22:46:40', '2026-03-01 22:46:32');
INSERT INTO `admin_sessions` (`id`, `admin_id`, `session_token`, `device_type`, `browser`, `os`, `ip_address`, `revoked_at`, `expires_at`, `last_active`, `created_at`) VALUES (11, 1, '9848dd9c-8de9-4cc1-9595-825cf40c31c2', 'Desktop', 'Electron 39.2.7', 'Windows 10', '::1', '2026-03-01 23:57:27', '2026-03-02 01:03:16', '2026-03-01 23:57:27', '2026-03-01 23:03:15');
INSERT INTO `admin_sessions` (`id`, `admin_id`, `session_token`, `device_type`, `browser`, `os`, `ip_address`, `revoked_at`, `expires_at`, `last_active`, `created_at`) VALUES (12, 1, '74e836c2-9945-4fe3-97c2-2d78b78c59ea', 'Desktop', 'Electron 39.2.7', 'Windows 10', '::1', '2026-03-02 01:00:49', '2026-03-02 02:51:17', '2026-03-02 01:00:49', '2026-03-02 00:51:17');
INSERT INTO `admin_sessions` (`id`, `admin_id`, `session_token`, `device_type`, `browser`, `os`, `ip_address`, `revoked_at`, `expires_at`, `last_active`, `created_at`) VALUES (13, 1, 'c50d3966-d3ef-4a39-8e27-30ba1948d3e4', 'Desktop', 'Electron 39.2.7', 'Windows 10', '::1', '2026-03-02 01:18:12', '2026-03-02 03:01:16', '2026-03-02 01:18:12', '2026-03-02 01:01:16');
INSERT INTO `admin_sessions` (`id`, `admin_id`, `session_token`, `device_type`, `browser`, `os`, `ip_address`, `revoked_at`, `expires_at`, `last_active`, `created_at`) VALUES (14, 1, '3865f09b-198d-4e29-b223-376b480d7064', 'Desktop', 'Electron 39.2.7', 'Windows 10', '::1', NULL, '2026-03-02 03:18:30', '2026-03-02 01:18:32', '2026-03-02 01:18:30');
INSERT INTO `admin_sessions` (`id`, `admin_id`, `session_token`, `device_type`, `browser`, `os`, `ip_address`, `revoked_at`, `expires_at`, `last_active`, `created_at`) VALUES (15, 1, 'be581902-ff15-4cf4-8a84-d31a8f005d61', 'Desktop', 'Electron 39.2.7', 'Windows 10', '::1', NULL, '2026-03-02 03:21:16', '2026-03-02 02:39:30', '2026-03-02 01:21:15');
INSERT INTO `admin_sessions` (`id`, `admin_id`, `session_token`, `device_type`, `browser`, `os`, `ip_address`, `revoked_at`, `expires_at`, `last_active`, `created_at`) VALUES (16, 1, 'edee6681-71a1-48fc-8cc2-e8f931ad61d1', 'Desktop', 'Electron 39.2.7', 'Windows 10', '::1', NULL, '2026-03-02 05:28:38', '2026-03-02 04:17:31', '2026-03-02 03:28:38');
INSERT INTO `admin_sessions` (`id`, `admin_id`, `session_token`, `device_type`, `browser`, `os`, `ip_address`, `revoked_at`, `expires_at`, `last_active`, `created_at`) VALUES (17, 1, '27e54a97-7d95-42de-a03d-00ef0c970a3e', 'Desktop', 'Electron 39.2.7', 'Windows 10', '::1', NULL, '2026-03-03 01:55:10', '2026-03-03 00:43:17', '2026-03-02 23:55:10');
INSERT INTO `admin_sessions` (`id`, `admin_id`, `session_token`, `device_type`, `browser`, `os`, `ip_address`, `revoked_at`, `expires_at`, `last_active`, `created_at`) VALUES (18, 1, '41c0f0ea-b2a3-4e2e-a3a9-7d913360036f', 'Desktop', 'Electron 39.2.7', 'Windows 10', '::1', '2026-03-03 01:25:38', '2026-03-03 03:12:14', '2026-03-03 01:25:38', '2026-03-03 01:12:14');
INSERT INTO `admin_sessions` (`id`, `admin_id`, `session_token`, `device_type`, `browser`, `os`, `ip_address`, `revoked_at`, `expires_at`, `last_active`, `created_at`) VALUES (19, 1, '0308dbae-f5c4-414e-aba6-6a10a270e5e5', 'Desktop', 'Electron 39.2.7', 'Windows 10', '::1', NULL, '2026-03-03 03:26:12', '2026-03-03 01:47:59', '2026-03-03 01:26:12');
INSERT INTO `admin_sessions` (`id`, `admin_id`, `session_token`, `device_type`, `browser`, `os`, `ip_address`, `revoked_at`, `expires_at`, `last_active`, `created_at`) VALUES (20, 1, '3eeec5a7-de6a-44e7-a8eb-435d5da3753b', 'Desktop', 'Electron 39.2.7', 'Windows 10', '::1', NULL, '2026-03-03 04:50:18', '2026-03-03 02:51:57', '2026-03-03 02:50:17');
INSERT INTO `admin_sessions` (`id`, `admin_id`, `session_token`, `device_type`, `browser`, `os`, `ip_address`, `revoked_at`, `expires_at`, `last_active`, `created_at`) VALUES (21, 1, 'c901b239-4e07-4e41-8014-45f945ae58d7', 'Desktop', 'Electron 39.2.7', 'Windows 10', '::1', NULL, '2026-03-03 04:54:46', '2026-03-03 03:24:20', '2026-03-03 02:54:46');
INSERT INTO `admin_sessions` (`id`, `admin_id`, `session_token`, `device_type`, `browser`, `os`, `ip_address`, `revoked_at`, `expires_at`, `last_active`, `created_at`) VALUES (22, 1, '84fe4803-7892-448a-a78f-ed164dd3c17e', 'Desktop', 'Chrome 145.0.0.0', 'Linux ', '::1', NULL, '2026-03-03 05:10:10', '2026-03-03 03:29:29', '2026-03-03 03:10:09');
INSERT INTO `admin_sessions` (`id`, `admin_id`, `session_token`, `device_type`, `browser`, `os`, `ip_address`, `revoked_at`, `expires_at`, `last_active`, `created_at`) VALUES (23, 1, '82aa8012-2b25-48f5-bde2-70649bbc34c4', 'mobile', 'Mobile Chrome 145.0.0.0', 'Android 10', '::1', NULL, '2026-03-04 00:14:19', '2026-03-03 22:23:51', '2026-03-03 22:14:19');
INSERT INTO `admin_sessions` (`id`, `admin_id`, `session_token`, `device_type`, `browser`, `os`, `ip_address`, `revoked_at`, `expires_at`, `last_active`, `created_at`) VALUES (24, 1, '6448b85d-7041-4deb-a749-7501dcc0852d', 'Desktop', 'Electron 39.2.7', 'Windows 10', '::1', NULL, '2026-03-04 00:16:20', '2026-03-03 22:25:27', '2026-03-03 22:16:19');
INSERT INTO `admin_sessions` (`id`, `admin_id`, `session_token`, `device_type`, `browser`, `os`, `ip_address`, `revoked_at`, `expires_at`, `last_active`, `created_at`) VALUES (25, 1, 'c0f76d26-91b6-4549-8bd9-d43032883fed', 'Desktop', 'Electron 39.2.7', 'Windows 10', '::1', NULL, '2026-03-04 02:21:08', '2026-03-04 00:21:23', '2026-03-04 00:21:07');
INSERT INTO `admin_sessions` (`id`, `admin_id`, `session_token`, `device_type`, `browser`, `os`, `ip_address`, `revoked_at`, `expires_at`, `last_active`, `created_at`) VALUES (26, 1, '86c77101-c6b4-48e2-91ec-e70629f49101', 'Desktop', 'Electron 39.2.7', 'Windows 10', '::1', NULL, '2026-03-04 02:45:28', '2026-03-04 00:52:31', '2026-03-04 00:45:27');
INSERT INTO `admin_sessions` (`id`, `admin_id`, `session_token`, `device_type`, `browser`, `os`, `ip_address`, `revoked_at`, `expires_at`, `last_active`, `created_at`) VALUES (27, 1, '6be6c6f5-1d15-4139-8e48-51ed88e922cc', 'Desktop', 'Electron 39.2.7', 'Windows 10', '::1', NULL, '2026-03-04 02:54:24', '2026-03-04 01:01:27', '2026-03-04 00:54:24');
INSERT INTO `admin_sessions` (`id`, `admin_id`, `session_token`, `device_type`, `browser`, `os`, `ip_address`, `revoked_at`, `expires_at`, `last_active`, `created_at`) VALUES (28, 1, '5064481a-c208-46ee-a5b4-d3f4718227fa', 'Desktop', 'Electron 39.2.7', 'Windows 10', '::1', NULL, '2026-03-04 05:15:26', '2026-03-04 03:21:06', '2026-03-04 03:15:26');
INSERT INTO `admin_sessions` (`id`, `admin_id`, `session_token`, `device_type`, `browser`, `os`, `ip_address`, `revoked_at`, `expires_at`, `last_active`, `created_at`) VALUES (29, 1, 'ff8fa0ea-73db-4527-a0e3-b5443f5836ad', 'Desktop', 'Electron 39.2.7', 'Windows 10', '::1', NULL, '2026-03-06 02:38:17', '2026-03-06 01:36:20', '2026-03-06 00:38:17');
INSERT INTO `admin_sessions` (`id`, `admin_id`, `session_token`, `device_type`, `browser`, `os`, `ip_address`, `revoked_at`, `expires_at`, `last_active`, `created_at`) VALUES (30, 1, '22d14749-4ea1-4e5c-8001-60fe2cbb7677', 'Desktop', 'Electron 39.2.7', 'Windows 10', '::1', NULL, '2026-03-06 03:40:28', '2026-03-06 01:40:29', '2026-03-06 01:40:27');
INSERT INTO `admin_sessions` (`id`, `admin_id`, `session_token`, `device_type`, `browser`, `os`, `ip_address`, `revoked_at`, `expires_at`, `last_active`, `created_at`) VALUES (31, 1, 'f49f401f-06b6-4f28-a048-da7259a19d7f', 'Desktop', 'Electron 39.2.7', 'Windows 10', '::1', NULL, '2026-03-06 03:44:00', '2026-03-06 02:27:00', '2026-03-06 01:44:00');
INSERT INTO `admin_sessions` (`id`, `admin_id`, `session_token`, `device_type`, `browser`, `os`, `ip_address`, `revoked_at`, `expires_at`, `last_active`, `created_at`) VALUES (32, 1, 'e925adac-7bfb-4427-8efc-2055c86cc7aa', 'Desktop', 'Electron 39.2.7', 'Windows 10', '::1', NULL, '2026-03-06 04:29:04', '2026-03-06 02:40:08', '2026-03-06 02:29:03');
INSERT INTO `admin_sessions` (`id`, `admin_id`, `session_token`, `device_type`, `browser`, `os`, `ip_address`, `revoked_at`, `expires_at`, `last_active`, `created_at`) VALUES (33, 1, 'a73e0de4-3a72-440a-9031-cba4533f4879', 'Desktop', 'Electron 39.2.7', 'Windows 10', '::1', NULL, '2026-03-07 23:23:57', '2026-03-07 22:51:22', '2026-03-07 21:23:56');
INSERT INTO `admin_sessions` (`id`, `admin_id`, `session_token`, `device_type`, `browser`, `os`, `ip_address`, `revoked_at`, `expires_at`, `last_active`, `created_at`) VALUES (34, 1, '973dca2a-0477-4d6b-bb6f-398ff15156e9', 'Desktop', 'Chrome 145.0.0.0', 'Windows 10', '::1', '2026-03-07 21:47:40', '2026-03-07 23:40:10', '2026-03-07 21:47:40', '2026-03-07 21:40:09');
INSERT INTO `admin_sessions` (`id`, `admin_id`, `session_token`, `device_type`, `browser`, `os`, `ip_address`, `revoked_at`, `expires_at`, `last_active`, `created_at`) VALUES (35, 1, '4dc6ab80-cbf4-4178-812a-749b22c6a5a3', 'Desktop', 'Electron 39.2.7', 'Windows 10', '::1', '2026-03-07 23:55:13', '2026-03-08 01:28:28', '2026-03-07 23:55:13', '2026-03-07 23:28:28');
INSERT INTO `admin_sessions` (`id`, `admin_id`, `session_token`, `device_type`, `browser`, `os`, `ip_address`, `revoked_at`, `expires_at`, `last_active`, `created_at`) VALUES (36, 1, '1f9f6c2e-f82a-4f47-ab4f-48fc8845adc0', 'Desktop', 'Electron 39.2.7', 'Windows 10', '::1', '2026-03-07 23:55:46', '2026-03-08 01:55:25', '2026-03-07 23:55:46', '2026-03-07 23:55:25');
INSERT INTO `admin_sessions` (`id`, `admin_id`, `session_token`, `device_type`, `browser`, `os`, `ip_address`, `revoked_at`, `expires_at`, `last_active`, `created_at`) VALUES (37, 1, '1dca1d06-07de-4904-93e9-6272b877a93f', 'Desktop', 'Electron 39.2.7', 'Windows 10', '::1', '2026-03-08 00:40:01', '2026-03-08 02:00:38', '2026-03-08 00:40:01', '2026-03-08 00:00:37');
INSERT INTO `admin_sessions` (`id`, `admin_id`, `session_token`, `device_type`, `browser`, `os`, `ip_address`, `revoked_at`, `expires_at`, `last_active`, `created_at`) VALUES (38, 1, '5b1e835e-82f9-4f3d-907d-27ef5f32a635', 'Desktop', 'Electron 39.2.7', 'Windows 10', '::1', NULL, '2026-03-08 02:40:22', '2026-03-08 00:55:54', '2026-03-08 00:40:22');
INSERT INTO `admin_sessions` (`id`, `admin_id`, `session_token`, `device_type`, `browser`, `os`, `ip_address`, `revoked_at`, `expires_at`, `last_active`, `created_at`) VALUES (39, 1, 'd9150a27-44cd-46b6-b3ed-2002fb07eefd', 'Desktop', 'Chrome 145.0.0.0', 'Windows 10', '::1', NULL, '2026-03-08 03:05:11', '2026-03-08 01:05:18', '2026-03-08 01:05:10');
INSERT INTO `admin_sessions` (`id`, `admin_id`, `session_token`, `device_type`, `browser`, `os`, `ip_address`, `revoked_at`, `expires_at`, `last_active`, `created_at`) VALUES (40, 1, 'c952d690-211d-4ba1-9a12-89d3629846ad', 'Desktop', 'Electron 39.2.7', 'Windows 10', '::1', '2026-03-08 01:56:18', '2026-03-08 03:20:14', '2026-03-08 01:56:18', '2026-03-08 01:20:14');
INSERT INTO `admin_sessions` (`id`, `admin_id`, `session_token`, `device_type`, `browser`, `os`, `ip_address`, `revoked_at`, `expires_at`, `last_active`, `created_at`) VALUES (41, 1, 'c6dd34b3-db35-402e-bcb4-506057b03524', 'Desktop', 'Electron 39.2.7', 'Windows 10', '::1', NULL, '2026-03-08 03:56:34', '2026-03-08 01:59:17', '2026-03-08 01:56:33');
INSERT INTO `admin_sessions` (`id`, `admin_id`, `session_token`, `device_type`, `browser`, `os`, `ip_address`, `revoked_at`, `expires_at`, `last_active`, `created_at`) VALUES (42, 1, '6767687f-0a3c-461c-b7c9-7d1dc79022bc', 'Desktop', 'Electron 39.2.7', 'Windows 10', '::1', NULL, '2026-03-08 04:31:08', '2026-03-08 02:41:21', '2026-03-08 02:31:07');
INSERT INTO `admin_sessions` (`id`, `admin_id`, `session_token`, `device_type`, `browser`, `os`, `ip_address`, `revoked_at`, `expires_at`, `last_active`, `created_at`) VALUES (43, 1, 'b64377a6-1551-454d-8604-274a95a9940b', 'Desktop', 'Electron 39.2.7', 'Windows 10', '::1', NULL, '2026-03-08 04:43:27', '2026-03-08 02:51:52', '2026-03-08 02:43:26');
INSERT INTO `admin_sessions` (`id`, `admin_id`, `session_token`, `device_type`, `browser`, `os`, `ip_address`, `revoked_at`, `expires_at`, `last_active`, `created_at`) VALUES (44, 1, '6ba503ca-1c6f-467c-9ab1-33d7ed67549b', 'Desktop', 'Electron 39.2.7', 'Windows 10', '::1', '2026-03-09 01:44:21', '2026-03-09 03:35:46', '2026-03-09 01:44:21', '2026-03-09 01:35:45');
INSERT INTO `admin_sessions` (`id`, `admin_id`, `session_token`, `device_type`, `browser`, `os`, `ip_address`, `revoked_at`, `expires_at`, `last_active`, `created_at`) VALUES (45, 1, 'fccd79f1-1f80-4694-894f-faba91a004bb', 'Desktop', 'Electron 39.2.7', 'Windows 10', '::1', NULL, '2026-03-09 03:44:39', '2026-03-09 03:16:26', '2026-03-09 01:44:39');
INSERT INTO `admin_sessions` (`id`, `admin_id`, `session_token`, `device_type`, `browser`, `os`, `ip_address`, `revoked_at`, `expires_at`, `last_active`, `created_at`) VALUES (46, 1, 'c23b0704-a230-4455-8b78-4fbddbc98f0e', 'Desktop', 'Electron 39.2.7', 'Windows 10', '::1', '2026-03-10 02:21:56', '2026-03-10 02:22:39', '2026-03-10 02:21:56', '2026-03-10 00:22:38');
INSERT INTO `admin_sessions` (`id`, `admin_id`, `session_token`, `device_type`, `browser`, `os`, `ip_address`, `revoked_at`, `expires_at`, `last_active`, `created_at`) VALUES (47, 1, '105c0829-9171-4c06-91e0-8b9e55cd8550', 'Desktop', 'Electron 39.2.7', 'Windows 10', '::1', '2026-03-10 02:43:29', '2026-03-10 04:25:06', '2026-03-10 02:43:29', '2026-03-10 02:25:06');
INSERT INTO `admin_sessions` (`id`, `admin_id`, `session_token`, `device_type`, `browser`, `os`, `ip_address`, `revoked_at`, `expires_at`, `last_active`, `created_at`) VALUES (48, 1, 'f0016c17-2446-410a-ae71-779a019b7e5e', 'Desktop', 'Electron 39.2.7', 'Windows 10', '::1', NULL, '2026-03-10 04:47:21', '2026-03-10 03:30:07', '2026-03-10 02:47:20');
INSERT INTO `admin_sessions` (`id`, `admin_id`, `session_token`, `device_type`, `browser`, `os`, `ip_address`, `revoked_at`, `expires_at`, `last_active`, `created_at`) VALUES (49, 1, 'bd95b418-6e5e-4221-9300-c4a017159f32', 'Desktop', 'Electron 39.2.7', 'Windows 10', '::1', NULL, '2026-03-11 02:18:59', '2026-03-11 00:40:37', '2026-03-11 00:18:59');
INSERT INTO `admin_sessions` (`id`, `admin_id`, `session_token`, `device_type`, `browser`, `os`, `ip_address`, `revoked_at`, `expires_at`, `last_active`, `created_at`) VALUES (50, 1, 'ab6f328d-4eeb-4664-9874-550154cbc9a5', 'Desktop', 'Electron 39.2.7', 'Windows 10', '::1', '2026-03-12 00:56:19', '2026-03-12 01:43:05', '2026-03-12 00:56:19', '2026-03-11 23:43:05');
INSERT INTO `admin_sessions` (`id`, `admin_id`, `session_token`, `device_type`, `browser`, `os`, `ip_address`, `revoked_at`, `expires_at`, `last_active`, `created_at`) VALUES (51, 1, '8a103734-f4ca-4bbb-ae8f-0d57be611cf5', 'Desktop', 'Electron 39.2.7', 'Windows 10', '::1', '2026-03-12 00:57:32', '2026-03-12 02:56:52', '2026-03-12 00:57:32', '2026-03-12 00:56:51');
INSERT INTO `admin_sessions` (`id`, `admin_id`, `session_token`, `device_type`, `browser`, `os`, `ip_address`, `revoked_at`, `expires_at`, `last_active`, `created_at`) VALUES (52, 1, 'f78d9002-7468-41ad-836d-045a20b88434', 'Desktop', 'Electron 39.2.7', 'Windows 10', '::1', NULL, '2026-03-12 03:01:43', '2026-03-12 01:31:57', '2026-03-12 01:01:43');
INSERT INTO `admin_sessions` (`id`, `admin_id`, `session_token`, `device_type`, `browser`, `os`, `ip_address`, `revoked_at`, `expires_at`, `last_active`, `created_at`) VALUES (53, 1, '81898493-1023-4411-8ae1-8bfa5c5ce966', 'Desktop', 'Electron 39.2.7', 'Windows 10', '::1', NULL, '2026-03-12 16:42:45', '2026-03-12 14:48:50', '2026-03-12 14:42:44');
INSERT INTO `admin_sessions` (`id`, `admin_id`, `session_token`, `device_type`, `browser`, `os`, `ip_address`, `revoked_at`, `expires_at`, `last_active`, `created_at`) VALUES (54, 1, '6759b03a-1611-4e05-95e7-9a07b872b508', 'Desktop', 'Chrome 145.0.0.0', 'Windows 10', '::1', NULL, '2026-03-12 16:43:06', '2026-03-12 15:08:37', '2026-03-12 14:43:05');
INSERT INTO `admin_sessions` (`id`, `admin_id`, `session_token`, `device_type`, `browser`, `os`, `ip_address`, `revoked_at`, `expires_at`, `last_active`, `created_at`) VALUES (55, 1, 'c0d9ff8c-185c-4511-8431-1f8ca73e6c1c', 'Desktop', 'Electron 39.2.7', 'Windows 10', '::1', NULL, '2026-03-12 17:56:49', '2026-03-12 15:56:52', '2026-03-12 15:56:49');
INSERT INTO `admin_sessions` (`id`, `admin_id`, `session_token`, `device_type`, `browser`, `os`, `ip_address`, `revoked_at`, `expires_at`, `last_active`, `created_at`) VALUES (56, 1, 'b5cb3833-57e3-47fa-8005-db72b30cff90', 'Desktop', 'Electron 39.2.7', 'Windows 10', '::1', NULL, '2026-03-13 00:51:06', '2026-03-12 22:54:34', '2026-03-12 22:51:05');
INSERT INTO `admin_sessions` (`id`, `admin_id`, `session_token`, `device_type`, `browser`, `os`, `ip_address`, `revoked_at`, `expires_at`, `last_active`, `created_at`) VALUES (57, 1, '1bde02cc-cb01-412f-a329-b6837e48b2a3', 'Desktop', 'Electron 39.2.7', 'Windows 10', '::1', NULL, '2026-03-13 02:51:38', '2026-03-13 00:53:45', '2026-03-13 00:51:38');
INSERT INTO `admin_sessions` (`id`, `admin_id`, `session_token`, `device_type`, `browser`, `os`, `ip_address`, `revoked_at`, `expires_at`, `last_active`, `created_at`) VALUES (58, 1, '75ceb10e-de3b-4cc8-a13a-12f8a9c146aa', 'Desktop', 'Electron 39.2.7', 'Windows 10', '::1', '2026-03-13 01:22:29', '2026-03-13 02:55:07', '2026-03-13 01:22:29', '2026-03-13 00:55:07');
INSERT INTO `admin_sessions` (`id`, `admin_id`, `session_token`, `device_type`, `browser`, `os`, `ip_address`, `revoked_at`, `expires_at`, `last_active`, `created_at`) VALUES (59, 1, '7db00b91-6710-47e2-a5d6-85847f26bf16', 'Desktop', 'Electron 39.2.7', 'Windows 10', '::1', '2026-03-13 01:24:40', '2026-03-13 03:22:41', '2026-03-13 01:24:40', '2026-03-13 01:22:40');
INSERT INTO `admin_sessions` (`id`, `admin_id`, `session_token`, `device_type`, `browser`, `os`, `ip_address`, `revoked_at`, `expires_at`, `last_active`, `created_at`) VALUES (60, 1, 'c5affd92-c0ed-49d6-a286-e7511bb8cd09', 'Desktop', 'Electron 39.2.7', 'Windows 10', '::1', NULL, '2026-03-14 04:27:26', '2026-03-14 02:36:26', '2026-03-14 02:27:26');
INSERT INTO `admin_sessions` (`id`, `admin_id`, `session_token`, `device_type`, `browser`, `os`, `ip_address`, `revoked_at`, `expires_at`, `last_active`, `created_at`) VALUES (61, 1, 'a9c0ac67-326c-42ff-ab9e-1affe2f5154e', 'Desktop', 'Chrome 146.0.0.0', 'Windows 10', '::1', NULL, '2026-03-15 03:27:33', '2026-03-15 01:28:06', '2026-03-15 01:27:33');
INSERT INTO `admin_sessions` (`id`, `admin_id`, `session_token`, `device_type`, `browser`, `os`, `ip_address`, `revoked_at`, `expires_at`, `last_active`, `created_at`) VALUES (62, 1, '7e60c1db-faaa-4212-ac20-35bf3068c074', 'Desktop', 'Electron 39.2.7', 'Windows 10', '::1', NULL, '2026-03-15 03:29:22', '2026-03-15 01:30:27', '2026-03-15 01:29:22');
INSERT INTO `admin_sessions` (`id`, `admin_id`, `session_token`, `device_type`, `browser`, `os`, `ip_address`, `revoked_at`, `expires_at`, `last_active`, `created_at`) VALUES (63, 1, 'e07a96d8-d2a3-494c-ade2-b8d413258a0d', 'Desktop', 'Electron 39.2.7', 'Windows 10', '::1', NULL, '2026-03-17 03:54:32', '2026-03-17 02:21:38', '2026-03-17 01:54:31');
INSERT INTO `admin_sessions` (`id`, `admin_id`, `session_token`, `device_type`, `browser`, `os`, `ip_address`, `revoked_at`, `expires_at`, `last_active`, `created_at`) VALUES (64, 1, '84d2d5c0-ab40-4861-8ea3-e30a2dafd7ba', 'Desktop', 'Electron 39.2.7', 'Windows 10', '::1', NULL, '2026-03-18 05:03:20', '2026-03-18 03:33:01', '2026-03-18 03:03:20');
INSERT INTO `admin_sessions` (`id`, `admin_id`, `session_token`, `device_type`, `browser`, `os`, `ip_address`, `revoked_at`, `expires_at`, `last_active`, `created_at`) VALUES (65, 1, 'fbbad303-ec03-40be-8f2f-2988fc90ef2e', 'Desktop', 'Electron 39.2.7', 'Windows 10', '::1', NULL, '2026-03-19 00:55:07', '2026-03-19 00:38:21', '2026-03-18 22:55:06');
INSERT INTO `admin_sessions` (`id`, `admin_id`, `session_token`, `device_type`, `browser`, `os`, `ip_address`, `revoked_at`, `expires_at`, `last_active`, `created_at`) VALUES (66, 1, '1b162ec9-3ec3-45d4-a194-09cab19290ec', 'Desktop', 'Chrome 146.0.0.0', 'Windows 10', '::1', NULL, '2026-03-20 02:20:19', '2026-03-20 00:21:15', '2026-03-20 00:20:19');
INSERT INTO `admin_sessions` (`id`, `admin_id`, `session_token`, `device_type`, `browser`, `os`, `ip_address`, `revoked_at`, `expires_at`, `last_active`, `created_at`) VALUES (67, 1, 'fdbdc0aa-288c-4b7b-ab50-e698c43a412d', 'Desktop', 'Chrome 146.0.0.0', 'Windows 10', '::1', NULL, '2026-03-21 03:53:17', '2026-03-21 02:25:54', '2026-03-21 01:53:17');
INSERT INTO `admin_sessions` (`id`, `admin_id`, `session_token`, `device_type`, `browser`, `os`, `ip_address`, `revoked_at`, `expires_at`, `last_active`, `created_at`) VALUES (68, 1, '12b43df6-303d-489b-97a2-bcf133fb409b', 'Desktop', 'Electron 39.2.7', 'Windows 10', '::1', NULL, '2026-03-21 04:06:50', '2026-03-21 03:03:23', '2026-03-21 02:06:49');
INSERT INTO `admin_sessions` (`id`, `admin_id`, `session_token`, `device_type`, `browser`, `os`, `ip_address`, `revoked_at`, `expires_at`, `last_active`, `created_at`) VALUES (69, 1, 'c93bb492-fb8c-4861-83c6-571473904bf8', 'Desktop', 'Electron 39.2.7', 'Windows 10', '::1', NULL, '2026-03-21 23:21:56', '2026-03-21 23:20:47', '2026-03-21 21:21:55');
INSERT INTO `admin_sessions` (`id`, `admin_id`, `session_token`, `device_type`, `browser`, `os`, `ip_address`, `revoked_at`, `expires_at`, `last_active`, `created_at`) VALUES (70, 1, '96cc3d55-c768-4c5e-b2c1-f5d07cfb3b21', 'Desktop', 'Chrome 146.0.0.0', 'Windows 10', '::1', NULL, '2026-03-22 03:30:53', '2026-03-22 01:31:12', '2026-03-22 01:30:53');
INSERT INTO `admin_sessions` (`id`, `admin_id`, `session_token`, `device_type`, `browser`, `os`, `ip_address`, `revoked_at`, `expires_at`, `last_active`, `created_at`) VALUES (71, 1, '7be9d0ac-c61b-4808-bf5b-5c1a85f54da3', 'Desktop', 'Electron 39.2.7', 'Windows 10', '::1', NULL, '2026-03-24 02:40:17', '2026-03-24 00:46:37', '2026-03-24 00:40:17');
INSERT INTO `admin_sessions` (`id`, `admin_id`, `session_token`, `device_type`, `browser`, `os`, `ip_address`, `revoked_at`, `expires_at`, `last_active`, `created_at`) VALUES (72, 1, '411b2a98-11f7-47fb-a58c-899cc37c53c5', 'Desktop', 'Chrome 146.0.0.0', 'Windows 10', '::1', NULL, '2026-03-24 02:47:27', '2026-03-24 00:49:17', '2026-03-24 00:47:26');
INSERT INTO `admin_sessions` (`id`, `admin_id`, `session_token`, `device_type`, `browser`, `os`, `ip_address`, `revoked_at`, `expires_at`, `last_active`, `created_at`) VALUES (73, 1, '7eb76e0d-9e44-4bbb-8397-34bf84d8aec9', 'Desktop', 'Electron 39.2.7', 'Windows 10', '::1', NULL, '2026-03-29 22:41:16', '2026-03-29 20:44:06', '2026-03-29 20:41:16');
INSERT INTO `admin_sessions` (`id`, `admin_id`, `session_token`, `device_type`, `browser`, `os`, `ip_address`, `revoked_at`, `expires_at`, `last_active`, `created_at`) VALUES (74, 1, '36f87933-718c-418e-a1b8-c8266c127d1e', 'Desktop', 'Electron 39.2.7', 'Windows 10', '::1', NULL, '2026-04-18 18:51:47', '2026-04-18 16:53:13', '2026-04-18 16:51:46');
INSERT INTO `admin_sessions` (`id`, `admin_id`, `session_token`, `device_type`, `browser`, `os`, `ip_address`, `revoked_at`, `expires_at`, `last_active`, `created_at`) VALUES (75, 1, 'be41e8e5-5194-43a4-a72d-4836806cb059', 'Desktop', 'Electron 39.2.7', 'Windows 10', '::1', '2026-04-18 19:08:52', '2026-04-18 20:37:27', '2026-04-18 19:08:52', '2026-04-18 18:37:27');
INSERT INTO `admin_sessions` (`id`, `admin_id`, `session_token`, `device_type`, `browser`, `os`, `ip_address`, `revoked_at`, `expires_at`, `last_active`, `created_at`) VALUES (76, 1, '567f3552-3cb6-4c52-a1b1-2c53e2cbfa32', 'Desktop', 'Electron 39.2.7', 'Windows 10', '::1', NULL, '2026-04-18 21:32:56', '2026-04-18 21:31:09', '2026-04-18 19:32:55');
INSERT INTO `admin_sessions` (`id`, `admin_id`, `session_token`, `device_type`, `browser`, `os`, `ip_address`, `revoked_at`, `expires_at`, `last_active`, `created_at`) VALUES (77, 1, 'd65cc5a6-5a02-4367-aeda-694075237642', 'Desktop', 'Chrome 147.0.0.0', 'Windows 10', '::1', NULL, '2026-04-18 22:12:33', '2026-04-18 20:12:36', '2026-04-18 20:12:33');
INSERT INTO `admin_sessions` (`id`, `admin_id`, `session_token`, `device_type`, `browser`, `os`, `ip_address`, `revoked_at`, `expires_at`, `last_active`, `created_at`) VALUES (78, 1, 'b6df7747-6920-4abc-9291-995b85703343', 'Desktop', 'Electron 39.2.7', 'Windows 10', '::1', NULL, '2026-04-18 23:40:38', '2026-04-18 21:59:12', '2026-04-18 21:40:38');
INSERT INTO `admin_sessions` (`id`, `admin_id`, `session_token`, `device_type`, `browser`, `os`, `ip_address`, `revoked_at`, `expires_at`, `last_active`, `created_at`) VALUES (79, 1, '7650d9f3-8b67-4192-997f-37af681c879a', 'Desktop', 'Electron 39.2.7', 'Windows 10', '::1', NULL, '2026-04-19 00:26:53', '2026-04-18 22:46:13', '2026-04-18 22:26:52');
INSERT INTO `admin_sessions` (`id`, `admin_id`, `session_token`, `device_type`, `browser`, `os`, `ip_address`, `revoked_at`, `expires_at`, `last_active`, `created_at`) VALUES (80, 1, '83b99d07-f0c9-4e62-8d65-02734c174f67', 'Desktop', 'Electron 39.2.7', 'Windows 10', '::1', NULL, '2026-04-21 03:55:56', '2026-04-21 03:32:44', '2026-04-21 01:55:55');
INSERT INTO `admin_sessions` (`id`, `admin_id`, `session_token`, `device_type`, `browser`, `os`, `ip_address`, `revoked_at`, `expires_at`, `last_active`, `created_at`) VALUES (81, 1, 'e4f8ff2c-f5a2-4e57-8051-85e612eac1ec', 'Desktop', 'Chrome 147.0.0.0', 'Windows 10', '::1', NULL, '2026-04-21 15:07:11', '2026-04-21 13:07:16', '2026-04-21 13:07:11');
INSERT INTO `admin_sessions` (`id`, `admin_id`, `session_token`, `device_type`, `browser`, `os`, `ip_address`, `revoked_at`, `expires_at`, `last_active`, `created_at`) VALUES (82, 1, 'ceb0108d-23fa-4c0b-a55e-bd44a43bf68e', 'Desktop', 'Electron 39.2.7', 'Windows 10', '::1', NULL, '2026-04-21 15:08:37', '2026-04-21 15:00:10', '2026-04-21 13:08:37');
INSERT INTO `admin_sessions` (`id`, `admin_id`, `session_token`, `device_type`, `browser`, `os`, `ip_address`, `revoked_at`, `expires_at`, `last_active`, `created_at`) VALUES (83, 1, 'ba323954-0ebc-40c4-ae15-6fda5f78b6db', 'Desktop', 'Electron 39.2.7', 'Windows 10', '::1', NULL, '2026-04-21 17:11:01', '2026-04-21 17:10:46', '2026-04-21 15:11:00');
INSERT INTO `admin_sessions` (`id`, `admin_id`, `session_token`, `device_type`, `browser`, `os`, `ip_address`, `revoked_at`, `expires_at`, `last_active`, `created_at`) VALUES (84, 1, 'a787cc1a-494a-4b98-a7a6-e035ac642624', 'Desktop', 'Electron 39.2.7', 'Windows 10', '::1', NULL, '2026-04-21 19:12:21', '2026-04-21 19:10:38', '2026-04-21 17:12:21');
INSERT INTO `admin_sessions` (`id`, `admin_id`, `session_token`, `device_type`, `browser`, `os`, `ip_address`, `revoked_at`, `expires_at`, `last_active`, `created_at`) VALUES (85, 1, 'a2f22d4b-ed0e-4b1e-a39f-25d416828a2d', 'Desktop', 'Electron 39.2.7', 'Windows 10', '::1', NULL, '2026-04-21 21:13:03', '2026-04-21 20:39:46', '2026-04-21 19:13:03');
INSERT INTO `admin_sessions` (`id`, `admin_id`, `session_token`, `device_type`, `browser`, `os`, `ip_address`, `revoked_at`, `expires_at`, `last_active`, `created_at`) VALUES (86, 1, '7b3763a5-76e3-4d4c-8274-cbc57455af98', 'Desktop', 'Electron 39.2.7', 'Windows 10', '::1', NULL, '2026-04-21 23:23:45', '2026-04-21 23:08:50', '2026-04-21 21:23:44');
INSERT INTO `admin_sessions` (`id`, `admin_id`, `session_token`, `device_type`, `browser`, `os`, `ip_address`, `revoked_at`, `expires_at`, `last_active`, `created_at`) VALUES (87, 1, '2dc35fb6-9136-4823-9032-5d6aca435cc3', 'Desktop', 'Electron 39.2.7', 'Windows 10', '::1', NULL, '2026-04-22 01:51:43', '2026-04-22 00:12:25', '2026-04-21 23:51:43');
INSERT INTO `admin_sessions` (`id`, `admin_id`, `session_token`, `device_type`, `browser`, `os`, `ip_address`, `revoked_at`, `expires_at`, `last_active`, `created_at`) VALUES (88, 1, '6e627ee8-b56b-4d14-8063-fb8fa20d6518', 'Desktop', 'Electron 39.2.7', 'Windows 10', '::1', NULL, '2026-04-22 04:15:05', '2026-04-22 03:13:03', '2026-04-22 02:15:04');
INSERT INTO `admin_sessions` (`id`, `admin_id`, `session_token`, `device_type`, `browser`, `os`, `ip_address`, `revoked_at`, `expires_at`, `last_active`, `created_at`) VALUES (89, 1, 'fd805dd0-0ebf-4663-a461-d2bf8ea181a4', 'Desktop', 'Electron 39.2.7', 'Windows 10', '::1', NULL, '2026-04-23 00:26:51', '2026-04-22 22:33:27', '2026-04-22 22:26:50');
INSERT INTO `admin_sessions` (`id`, `admin_id`, `session_token`, `device_type`, `browser`, `os`, `ip_address`, `revoked_at`, `expires_at`, `last_active`, `created_at`) VALUES (90, 1, 'ee5172f4-c5da-482a-a1b4-099400c2366f', 'Desktop', 'Electron 39.2.7', 'Windows 10', '::1', NULL, '2026-04-23 02:45:16', '2026-04-23 02:42:32', '2026-04-23 00:45:15');
INSERT INTO `admin_sessions` (`id`, `admin_id`, `session_token`, `device_type`, `browser`, `os`, `ip_address`, `revoked_at`, `expires_at`, `last_active`, `created_at`) VALUES (91, 1, 'ba392436-0698-4d7c-a46e-453bd64c108a', 'Desktop', 'Electron 39.2.7', 'Windows 10', '::1', NULL, '2026-04-23 04:53:42', '2026-04-23 03:13:58', '2026-04-23 02:53:42');
INSERT INTO `admin_sessions` (`id`, `admin_id`, `session_token`, `device_type`, `browser`, `os`, `ip_address`, `revoked_at`, `expires_at`, `last_active`, `created_at`) VALUES (92, 1, 'ba7262dd-3450-4a4b-a5db-0282b7f23d0d', 'Desktop', 'Electron 39.2.7', 'Windows 10', '::1', '2026-04-24 02:57:35', '2026-04-24 03:25:07', '2026-04-24 02:57:35', '2026-04-24 01:25:07');
INSERT INTO `admin_sessions` (`id`, `admin_id`, `session_token`, `device_type`, `browser`, `os`, `ip_address`, `revoked_at`, `expires_at`, `last_active`, `created_at`) VALUES (93, 1, '9aaad13a-abe6-4885-b140-e236188346d4', 'Desktop', 'Electron 39.2.7', 'Windows 10', '::1', NULL, '2026-04-24 04:57:51', '2026-04-24 03:00:01', '2026-04-24 02:57:50');
INSERT INTO `admin_sessions` (`id`, `admin_id`, `session_token`, `device_type`, `browser`, `os`, `ip_address`, `revoked_at`, `expires_at`, `last_active`, `created_at`) VALUES (94, 1, '906ee7ba-750d-42c1-b41f-95c904d56b80', 'Desktop', 'Electron 39.2.7', 'Windows 10', '::1', NULL, '2026-04-24 16:59:00', '2026-04-24 15:16:11', '2026-04-24 14:59:00');
INSERT INTO `admin_sessions` (`id`, `admin_id`, `session_token`, `device_type`, `browser`, `os`, `ip_address`, `revoked_at`, `expires_at`, `last_active`, `created_at`) VALUES (95, 1, '1d5deca3-db34-413d-98e6-a97886c9a429', 'Desktop', 'Electron 39.2.7', 'Windows 10', '::1', NULL, '2026-04-25 02:35:08', '2026-04-25 01:54:40', '2026-04-25 00:35:08');
INSERT INTO `admin_sessions` (`id`, `admin_id`, `session_token`, `device_type`, `browser`, `os`, `ip_address`, `revoked_at`, `expires_at`, `last_active`, `created_at`) VALUES (96, 1, '727c7d48-0f7e-4961-8f38-76788b6681d3', 'Desktop', 'Electron 39.2.7', 'Windows 10', '::1', NULL, '2026-04-25 04:16:49', '2026-04-25 03:09:27', '2026-04-25 02:16:49');
INSERT INTO `admin_sessions` (`id`, `admin_id`, `session_token`, `device_type`, `browser`, `os`, `ip_address`, `revoked_at`, `expires_at`, `last_active`, `created_at`) VALUES (97, 1, '05b66661-2821-466b-af48-0fc77d5ff72b', 'Desktop', 'Electron 39.2.7', 'Windows 10', '::1', NULL, '2026-04-26 00:58:58', '2026-04-25 23:37:32', '2026-04-25 22:58:57');
INSERT INTO `admin_sessions` (`id`, `admin_id`, `session_token`, `device_type`, `browser`, `os`, `ip_address`, `revoked_at`, `expires_at`, `last_active`, `created_at`) VALUES (98, 1, '4dc5ef48-dfbb-4a7c-9af6-904d6ce3c6d6', 'Desktop', 'Electron 39.2.7', 'Windows 10', '::1', NULL, '2026-04-26 04:08:23', '2026-04-26 02:34:32', '2026-04-26 02:08:22');
INSERT INTO `admin_sessions` (`id`, `admin_id`, `session_token`, `device_type`, `browser`, `os`, `ip_address`, `revoked_at`, `expires_at`, `last_active`, `created_at`) VALUES (99, 1, 'c930bd24-4e56-4d1d-82e2-f68b14952e2c', 'Desktop', 'Electron 39.2.7', 'Windows 10', '::1', NULL, '2026-04-26 05:30:35', '2026-04-26 03:40:07', '2026-04-26 03:30:35');
INSERT INTO `admin_sessions` (`id`, `admin_id`, `session_token`, `device_type`, `browser`, `os`, `ip_address`, `revoked_at`, `expires_at`, `last_active`, `created_at`) VALUES (100, 1, '3f88fa18-e80a-43a7-9fd7-5486cc788dbe', 'Desktop', 'Electron 39.2.7', 'Windows 10', '::1', NULL, '2026-04-27 03:33:24', '2026-04-27 01:40:10', '2026-04-27 01:33:24');
INSERT INTO `admin_sessions` (`id`, `admin_id`, `session_token`, `device_type`, `browser`, `os`, `ip_address`, `revoked_at`, `expires_at`, `last_active`, `created_at`) VALUES (101, 1, '5740a567-bacb-4e2d-8a6a-b1d75595d22e', 'Desktop', 'Electron 39.2.7', 'Windows 10', '::1', NULL, '2026-04-28 01:44:00', '2026-04-27 23:52:12', '2026-04-27 23:44:00');
INSERT INTO `admin_sessions` (`id`, `admin_id`, `session_token`, `device_type`, `browser`, `os`, `ip_address`, `revoked_at`, `expires_at`, `last_active`, `created_at`) VALUES (102, 1, 'b221de8d-373f-492c-8af0-c1608446ebfe', 'Desktop', 'Electron 39.2.7', 'Windows 10', '::1', NULL, '2026-04-28 02:19:58', '2026-04-28 00:26:41', '2026-04-28 00:19:57');
INSERT INTO `admin_sessions` (`id`, `admin_id`, `session_token`, `device_type`, `browser`, `os`, `ip_address`, `revoked_at`, `expires_at`, `last_active`, `created_at`) VALUES (103, 1, '47bf0bef-7d16-415f-aed4-93998c3a203c', 'Desktop', 'Electron 39.2.7', 'Windows 10', '::1', NULL, '2026-04-29 01:38:19', '2026-04-29 01:01:14', '2026-04-28 23:38:18');
INSERT INTO `admin_sessions` (`id`, `admin_id`, `session_token`, `device_type`, `browser`, `os`, `ip_address`, `revoked_at`, `expires_at`, `last_active`, `created_at`) VALUES (104, 1, 'ae67e19c-efcf-4ffc-897d-05d75ceb28d7', 'Desktop', 'Electron 39.2.7', 'Windows 10', '::1', NULL, '2026-04-30 01:58:39', '2026-04-30 01:25:01', '2026-04-29 23:58:38');
INSERT INTO `admin_sessions` (`id`, `admin_id`, `session_token`, `device_type`, `browser`, `os`, `ip_address`, `revoked_at`, `expires_at`, `last_active`, `created_at`) VALUES (105, 1, 'c8018f34-4cf5-44cc-a2c8-85b00692e6e1', 'Desktop', 'Electron 39.2.7', 'Windows 10', '::1', NULL, '2026-04-30 22:31:00', '2026-04-30 21:28:11', '2026-04-30 20:31:00');

DROP TABLE IF EXISTS `admin_trusted_ips`;
CREATE TABLE `admin_trusted_ips` (
  `id` int NOT NULL AUTO_INCREMENT,
  `admin_id` int NOT NULL,
  `ip_address` varchar(64) COLLATE utf8mb4_unicode_ci NOT NULL,
  `label` varchar(120) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `last_used_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_admin_trusted_ip` (`admin_id`,`ip_address`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
INSERT INTO `admin_trusted_ips` (`id`, `admin_id`, `ip_address`, `label`, `is_active`, `created_at`, `last_used_at`) VALUES (1, 1, '::1', 'initial-trusted-ip', 1, '2026-04-18 19:32:55', '2026-04-30 20:31:00');

DROP TABLE IF EXISTS `admin_users`;
CREATE TABLE `admin_users` (
  `id` int NOT NULL AUTO_INCREMENT,
  `name` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `email` varchar(150) COLLATE utf8mb4_unicode_ci NOT NULL,
  `password_hash` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `role` enum('superadmin','editor','support') COLLATE utf8mb4_unicode_ci DEFAULT 'editor',
  `is_active` tinyint(1) DEFAULT '1',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `email` (`email`)
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
INSERT INTO `admin_users` (`id`, `name`, `email`, `password_hash`, `role`, `is_active`, `created_at`, `updated_at`) VALUES (1, 'Ricardo', 'admin@bibimix.com', '$2b$10$vWYck1r5mqK4A1qOyANv2emBB8nlYeLucVnKSg8Q0eyK2gK8.S2vO', 'superadmin', 1, '2025-12-31 03:02:39', '2026-03-02 00:59:38');
INSERT INTO `admin_users` (`id`, `name`, `email`, `password_hash`, `role`, `is_active`, `created_at`, `updated_at`) VALUES (2, 'Ricardo', 'rg14silva@gmail.om', '$2b$10$PxpNum8fBzaDMq0miDHb4ezILwbCEIa4.Uhw2ZSGPXArl8ocqO7Gm', 'editor', 1, '2026-02-21 01:50:42', '2026-03-03 02:55:11');

DROP TABLE IF EXISTS `answer_feedbacks`;
CREATE TABLE `answer_feedbacks` (
  `id` int NOT NULL AUTO_INCREMENT,
  `answer_id` int NOT NULL,
  `user_id` int NOT NULL,
  `vote` enum('UP','DOWN') COLLATE utf8mb4_unicode_ci NOT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `unique_user_answer` (`answer_id`,`user_id`),
  KEY `user_id` (`user_id`),
  CONSTRAINT `answer_feedbacks_ibfk_1` FOREIGN KEY (`answer_id`) REFERENCES `product_answers` (`id`) ON DELETE CASCADE,
  CONSTRAINT `answer_feedbacks_ibfk_2` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=9 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

DROP TABLE IF EXISTS `antifraud_checks`;
CREATE TABLE `antifraud_checks` (
  `id` int NOT NULL AUTO_INCREMENT,
  `order_id` int DEFAULT NULL,
  `user_id` int DEFAULT NULL,
  `ip_address` varchar(45) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `country_code` varchar(2) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `cpf` varchar(14) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `payment_token_hash` char(64) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `payment_method` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `amount` decimal(10,2) DEFAULT NULL,
  `status` enum('APPROVED','BLOCKED') COLLATE utf8mb4_unicode_ci NOT NULL,
  `reasons` json DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=10 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
INSERT INTO `antifraud_checks` (`id`, `order_id`, `user_id`, `ip_address`, `country_code`, `cpf`, `payment_token_hash`, `payment_method`, `amount`, `status`, `reasons`, `created_at`) VALUES (3, NULL, NULL, '::1', NULL, NULL, NULL, 'pix', '10.00', 'APPROVED', NULL, '2026-03-21 01:46:58');
INSERT INTO `antifraud_checks` (`id`, `order_id`, `user_id`, `ip_address`, `country_code`, `cpf`, `payment_token_hash`, `payment_method`, `amount`, `status`, `reasons`, `created_at`) VALUES (6, NULL, NULL, '::1', NULL, '19119119100', NULL, 'pix', '10.00', 'APPROVED', NULL, '2026-03-21 01:54:47');
INSERT INTO `antifraud_checks` (`id`, `order_id`, `user_id`, `ip_address`, `country_code`, `cpf`, `payment_token_hash`, `payment_method`, `amount`, `status`, `reasons`, `created_at`) VALUES (9, 10, 8, '::1', NULL, '35277938877', NULL, 'pix', '26.03', 'APPROVED', NULL, '2026-03-21 02:04:48');

DROP TABLE IF EXISTS `audit_logs`;
CREATE TABLE `audit_logs` (
  `id` int NOT NULL AUTO_INCREMENT,
  `admin_id` int DEFAULT NULL,
  `action` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `details` text COLLATE utf8mb4_unicode_ci,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `admin_id` (`admin_id`),
  CONSTRAINT `audit_logs_ibfk_1` FOREIGN KEY (`admin_id`) REFERENCES `admin_users` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB AUTO_INCREMENT=19 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
INSERT INTO `audit_logs` (`id`, `admin_id`, `action`, `details`, `created_at`) VALUES (5, NULL, 'ADMIN_LOGIN_SUCCESS', '{"adminId":1,"email":"admin@bibimix.com","ipAddress":"::1","userAgent":"Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Trae/1.107.1 Chrome/142.0.7444.235 Electron/39.2.7 Safari/537.36"}', '2026-03-02 03:28:38');
INSERT INTO `audit_logs` (`id`, `admin_id`, `action`, `details`, `created_at`) VALUES (6, NULL, 'ADMIN_LOGIN_SUCCESS', '{"adminId":1,"email":"admin@bibimix.com","ipAddress":"::1","userAgent":"Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Trae/1.107.1 Chrome/142.0.7444.235 Electron/39.2.7 Safari/537.36"}', '2026-03-02 23:55:10');
INSERT INTO `audit_logs` (`id`, `admin_id`, `action`, `details`, `created_at`) VALUES (10, NULL, 'ANTIFRAUD_CHECK', '{"userId":null,"ipAddress":"::1","countryCode":null,"cpf":"","amount":10,"paymentMethod":"pix","reasons":[],"signals":{"hourlyCount":0}}', '2026-03-21 01:46:58');
INSERT INTO `audit_logs` (`id`, `admin_id`, `action`, `details`, `created_at`) VALUES (11, NULL, 'ANTIFRAUD_CHECK', '{"userId":10,"ipAddress":"::1","countryCode":null,"cpf":"*******8878","amount":58.07,"paymentMethod":"pix","reasons":[],"signals":{"hourlyCount":0,"cpfUsageDifferentUser":0}}', '2026-03-21 01:51:59');
INSERT INTO `audit_logs` (`id`, `admin_id`, `action`, `details`, `created_at`) VALUES (12, NULL, 'ANTIFRAUD_CHECK', '{"userId":10,"ipAddress":"::1","countryCode":null,"cpf":"*******8878","amount":58.07,"paymentMethod":"pix","reasons":[],"signals":{"hourlyCount":0,"cpfUsageDifferentUser":0}}', '2026-03-21 01:52:19');
INSERT INTO `audit_logs` (`id`, `admin_id`, `action`, `details`, `created_at`) VALUES (13, NULL, 'ANTIFRAUD_CHECK', '{"userId":null,"ipAddress":"::1","countryCode":null,"cpf":"*******9100","amount":10,"paymentMethod":"pix","reasons":[],"signals":{"hourlyCount":1,"cpfUsageDifferentUser":0,"patternAvgAmount":10}}', '2026-03-21 01:54:47');
INSERT INTO `audit_logs` (`id`, `admin_id`, `action`, `details`, `created_at`) VALUES (14, NULL, 'ANTIFRAUD_CHECK', '{"userId":10,"ipAddress":"::1","countryCode":null,"cpf":"*******8878","amount":58.07,"paymentMethod":"pix","reasons":[],"signals":{"hourlyCount":0,"cpfUsageDifferentUser":0}}', '2026-03-21 01:58:37');
INSERT INTO `audit_logs` (`id`, `admin_id`, `action`, `details`, `created_at`) VALUES (15, NULL, 'ANTIFRAUD_CHECK', '{"userId":10,"ipAddress":"::1","countryCode":null,"cpf":"*******8878","amount":58.07,"paymentMethod":"pix","reasons":[],"signals":{"hourlyCount":0,"cpfUsageDifferentUser":0}}', '2026-03-21 01:58:53');
INSERT INTO `audit_logs` (`id`, `admin_id`, `action`, `details`, `created_at`) VALUES (16, NULL, 'ANTIFRAUD_CHECK', '{"userId":8,"ipAddress":"::1","countryCode":null,"cpf":"*******8877","amount":26.03,"paymentMethod":"pix","reasons":[],"signals":{"hourlyCount":0,"cpfUsageDifferentUser":0}}', '2026-03-21 02:04:48');
INSERT INTO `audit_logs` (`id`, `admin_id`, `action`, `details`, `created_at`) VALUES (17, NULL, 'ORDER_CREATED', '{"orderId":10,"userId":8,"amount":26.03,"paymentMethod":"pix","ipAddress":"::1","userAgent":"Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Trae/1.107.1 Chrome/142.0.7444.235 Electron/39.2.7 Safari/537.36"}', '2026-03-21 02:04:49');
INSERT INTO `audit_logs` (`id`, `admin_id`, `action`, `details`, `created_at`) VALUES (18, NULL, 'ORDER_PAYMENT_STATUS', '{"orderId":10,"userId":8,"status":"pending","transactionId":151288907936,"ipAddress":"::1","userAgent":"Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Trae/1.107.1 Chrome/142.0.7444.235 Electron/39.2.7 Safari/537.36"}', '2026-03-21 02:04:49');

DROP TABLE IF EXISTS `banners`;
CREATE TABLE `banners` (
  `id` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `title` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `image` varchar(500) COLLATE utf8mb4_unicode_ci NOT NULL,
  `active` tinyint(1) DEFAULT '1',
  `gradient` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `bg_gradient` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `link_type` varchar(20) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `link_value` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `media_type` varchar(20) COLLATE utf8mb4_unicode_ci DEFAULT 'image',
  `video_url` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `poster_url` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `duration` int DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
INSERT INTO `banners` (`id`, `title`, `image`, `active`, `gradient`, `bg_gradient`, `created_at`, `updated_at`, `link_type`, `link_value`, `media_type`, `video_url`, `poster_url`, `duration`) VALUES ('1773874619374', 'video', '', 0, 'from-sky-500 via-theme-primary to-pink-500', 'from-sky-50 via-theme-primary/10 to-pink-50', '2026-03-18 22:56:59', '2026-04-23 01:17:50', 'category', '1', 'video', '/uploads/banners/banner-video-1773874574389-450765350.mp4', '/uploads/banners/banner-1773874600977-410897995.webp', 6);
INSERT INTO `banners` (`id`, `title`, `image`, `active`, `gradient`, `bg_gradient`, `created_at`, `updated_at`, `link_type`, `link_value`, `media_type`, `video_url`, `poster_url`, `duration`) VALUES ('1776907099327', '1', '/uploads/banners/banner-1776907094190-272819125.webp', 1, 'from-sky-500 via-theme-primary to-pink-500', 'from-sky-50 via-theme-primary/10 to-pink-50', '2026-04-23 01:18:19', '2026-04-23 01:18:19', 'none', NULL, 'image', NULL, NULL, 5);
INSERT INTO `banners` (`id`, `title`, `image`, `active`, `gradient`, `bg_gradient`, `created_at`, `updated_at`, `link_type`, `link_value`, `media_type`, `video_url`, `poster_url`, `duration`) VALUES ('1776907111607', '2', '/uploads/banners/banner-1776907109744-889252295.webp', 1, 'from-sky-500 via-theme-primary to-pink-500', 'from-sky-50 via-theme-primary/10 to-pink-50', '2026-04-23 01:18:31', '2026-04-23 01:18:31', 'none', NULL, 'image', NULL, NULL, 5);
INSERT INTO `banners` (`id`, `title`, `image`, `active`, `gradient`, `bg_gradient`, `created_at`, `updated_at`, `link_type`, `link_value`, `media_type`, `video_url`, `poster_url`, `duration`) VALUES ('1776907121908', '3', '/uploads/banners/banner-1776907119484-192169260.webp', 1, 'from-sky-500 via-theme-primary to-pink-500', 'from-sky-50 via-theme-primary/10 to-pink-50', '2026-04-23 01:18:41', '2026-04-23 01:18:41', 'none', NULL, 'image', NULL, NULL, 5);
INSERT INTO `banners` (`id`, `title`, `image`, `active`, `gradient`, `bg_gradient`, `created_at`, `updated_at`, `link_type`, `link_value`, `media_type`, `video_url`, `poster_url`, `duration`) VALUES ('1776907134043', '4', '/uploads/banners/banner-1776907129688-302955344.webp', 1, 'from-sky-500 via-theme-primary to-pink-500', 'from-sky-50 via-theme-primary/10 to-pink-50', '2026-04-23 01:18:54', '2026-04-23 01:18:54', 'none', NULL, 'image', NULL, NULL, 5);

DROP TABLE IF EXISTS `brands`;
CREATE TABLE `brands` (
  `id` int NOT NULL AUTO_INCREMENT,
  `name` varchar(120) COLLATE utf8mb4_unicode_ci NOT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `name` (`name`)
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
INSERT INTO `brands` (`id`, `name`, `created_at`, `updated_at`) VALUES (1, 'Ricardo', '2026-02-28 20:36:27', '2026-02-28 20:48:47');
INSERT INTO `brands` (`id`, `name`, `created_at`, `updated_at`) VALUES (2, 'Gomes', '2026-02-28 20:42:47', '2026-02-28 20:42:47');

DROP TABLE IF EXISTS `cart_items`;
CREATE TABLE `cart_items` (
  `id` int NOT NULL AUTO_INCREMENT,
  `cart_id` int NOT NULL,
  `product_id` int NOT NULL,
  `quantity` int DEFAULT '1',
  `price_snapshot` decimal(10,2) NOT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `cart_id` (`cart_id`),
  KEY `product_id` (`product_id`),
  CONSTRAINT `cart_items_ibfk_1` FOREIGN KEY (`cart_id`) REFERENCES `carts` (`id`) ON DELETE CASCADE,
  CONSTRAINT `cart_items_ibfk_2` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

DROP TABLE IF EXISTS `carts`;
CREATE TABLE `carts` (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_id` int NOT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `user_id` (`user_id`),
  CONSTRAINT `carts_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

DROP TABLE IF EXISTS `cashback_rules`;
CREATE TABLE `cashback_rules` (
  `id` int NOT NULL AUTO_INCREMENT,
  `name` varchar(255) NOT NULL,
  `type` enum('PERCENTUAL','VALOR_FIXO') NOT NULL,
  `value` decimal(10,2) NOT NULL,
  `min_order_value` decimal(10,2) DEFAULT '0.00',
  `start_at` date NOT NULL,
  `end_at` date NOT NULL,
  `status` enum('active','inactive') DEFAULT 'active',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
INSERT INTO `cashback_rules` (`id`, `name`, `type`, `value`, `min_order_value`, `start_at`, `end_at`, `status`, `created_at`) VALUES (3, 'cashback10', 'PERCENTUAL', '10.00', '3.00', '2026-01-31 03:00:00', '2027-02-03 03:00:00', 'active', '2026-01-31 21:05:15');

DROP TABLE IF EXISTS `categories`;
CREATE TABLE `categories` (
  `id` int NOT NULL AUTO_INCREMENT,
  `name` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `slug` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `is_active` tinyint(1) DEFAULT '1',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `slug` (`slug`)
) ENGINE=InnoDB AUTO_INCREMENT=8 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
INSERT INTO `categories` (`id`, `name`, `slug`, `is_active`, `created_at`, `updated_at`) VALUES (1, 'Brinquedos', '1', 1, '2025-12-31 03:02:39', '2026-03-01 00:58:07');
INSERT INTO `categories` (`id`, `name`, `slug`, `is_active`, `created_at`, `updated_at`) VALUES (2, 'Roupas', '2', 1, '2025-12-31 03:02:39', '2026-03-01 00:58:07');
INSERT INTO `categories` (`id`, `name`, `slug`, `is_active`, `created_at`, `updated_at`) VALUES (4, 'EletrÃ´nicos', '4', 1, '2025-12-31 03:02:39', '2026-03-01 00:58:07');
INSERT INTO `categories` (`id`, `name`, `slug`, `is_active`, `created_at`, `updated_at`) VALUES (5, 'Educacional', '5', 1, '2025-12-31 03:02:39', '2026-03-01 00:58:07');
INSERT INTO `categories` (`id`, `name`, `slug`, `is_active`, `created_at`, `updated_at`) VALUES (6, 'PromoÃ§Ãµes', '6', 1, '2025-12-31 03:02:39', '2026-03-01 00:58:07');
INSERT INTO `categories` (`id`, `name`, `slug`, `is_active`, `created_at`, `updated_at`) VALUES (7, 'jorge armani', '7', 1, '2026-04-21 02:10:25', '2026-04-21 02:10:25');

DROP TABLE IF EXISTS `commission_rates`;
CREATE TABLE `commission_rates` (
  `id` int NOT NULL AUTO_INCREMENT,
  `platform` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `rate_key` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `label` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `value` decimal(10,4) NOT NULL DEFAULT '0.0000',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `unique_commission_rate` (`platform`,`rate_key`)
) ENGINE=InnoDB AUTO_INCREMENT=8 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
INSERT INTO `commission_rates` (`id`, `platform`, `rate_key`, `label`, `value`, `created_at`, `updated_at`) VALUES (1, 'site', 'gatewayFee', 'Gateway (%)', '4.9900', '2026-03-06 01:35:20', '2026-03-06 01:35:20');
INSERT INTO `commission_rates` (`id`, `platform`, `rate_key`, `label`, `value`, `created_at`, `updated_at`) VALUES (2, 'shopee', 'monthlyCampaignRate', 'Campanhas Mensais (%)', '3.5000', '2026-03-06 01:35:20', '2026-03-06 01:35:20');
INSERT INTO `commission_rates` (`id`, `platform`, `rate_key`, `label`, `value`, `created_at`, `updated_at`) VALUES (3, 'mercadolivre', 'commissionClassic', 'ComissÃ£o Classic (%)', '12.0000', '2026-03-06 01:35:20', '2026-03-06 01:35:20');
INSERT INTO `commission_rates` (`id`, `platform`, `rate_key`, `label`, `value`, `created_at`, `updated_at`) VALUES (4, 'mercadolivre', 'commissionPremium', 'ComissÃ£o Premium (%)', '17.0000', '2026-03-06 01:35:20', '2026-03-06 01:35:20');
INSERT INTO `commission_rates` (`id`, `platform`, `rate_key`, `label`, `value`, `created_at`, `updated_at`) VALUES (5, 'amazon', 'referralFee', 'ComissÃ£o (%)', '15.0000', '2026-03-06 01:35:20', '2026-03-06 01:35:20');
INSERT INTO `commission_rates` (`id`, `platform`, `rate_key`, `label`, `value`, `created_at`, `updated_at`) VALUES (6, 'tiktok', 'commission', 'ComissÃ£o (%)', '6.0000', '2026-03-06 01:35:20', '2026-03-06 01:35:20');
INSERT INTO `commission_rates` (`id`, `platform`, `rate_key`, `label`, `value`, `created_at`, `updated_at`) VALUES (7, 'tiktok', 'affiliateCommission', 'ComissÃ£o Afiliado (%)', '10.0000', '2026-03-06 01:35:20', '2026-03-06 01:35:20');

DROP TABLE IF EXISTS `contact_messages`;
CREATE TABLE `contact_messages` (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_id` int DEFAULT NULL,
  `name` varchar(120) COLLATE utf8mb4_unicode_ci NOT NULL,
  `email` varchar(150) COLLATE utf8mb4_unicode_ci NOT NULL,
  `phone` varchar(20) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `subject` varchar(120) COLLATE utf8mb4_unicode_ci NOT NULL,
  `message` text COLLATE utf8mb4_unicode_ci NOT NULL,
  `status` enum('NEW','OPEN','CLOSED') COLLATE utf8mb4_unicode_ci DEFAULT 'NEW',
  `ip_address` varchar(45) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `user_agent` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `user_id` (`user_id`),
  CONSTRAINT `contact_messages_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
INSERT INTO `contact_messages` (`id`, `user_id`, `name`, `email`, `phone`, `subject`, `message`, `status`, `ip_address`, `user_agent`, `created_at`, `updated_at`) VALUES (2, NULL, 'Ricardo', 'rg142silva4@gmail.com', NULL, 'duvida_produto', 'tire essa duvida sobre o produto x', 'NEW', '::1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Trae/1.107.1 Chrome/142.0.7444.235 Electron/39.2.7 Safari/537.36', '2026-02-25 02:22:25', '2026-02-25 02:23:00');
INSERT INTO `contact_messages` (`id`, `user_id`, `name`, `email`, `phone`, `subject`, `message`, `status`, `ip_address`, `user_agent`, `created_at`, `updated_at`) VALUES (3, NULL, 'Ricardo', 'seu@gmail.com', NULL, 'duvida_produto', 'preciso tirar uma duvida', 'NEW', '::1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Trae/1.107.1 Chrome/142.0.7444.235 Electron/39.2.7 Safari/537.36', '2026-02-27 01:10:38', '2026-02-27 01:10:38');

DROP TABLE IF EXISTS `coupon_categories`;
CREATE TABLE `coupon_categories` (
  `coupon_id` int NOT NULL,
  `category_id` int NOT NULL,
  PRIMARY KEY (`coupon_id`,`category_id`),
  CONSTRAINT `coupon_categories_ibfk_1` FOREIGN KEY (`coupon_id`) REFERENCES `coupons` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

DROP TABLE IF EXISTS `coupon_products`;
CREATE TABLE `coupon_products` (
  `coupon_id` int NOT NULL,
  `product_id` int NOT NULL,
  PRIMARY KEY (`coupon_id`,`product_id`),
  KEY `product_id` (`product_id`),
  CONSTRAINT `coupon_products_ibfk_1` FOREIGN KEY (`coupon_id`) REFERENCES `coupons` (`id`) ON DELETE CASCADE,
  CONSTRAINT `coupon_products_ibfk_2` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

DROP TABLE IF EXISTS `coupon_usages`;
CREATE TABLE `coupon_usages` (
  `id` int NOT NULL AUTO_INCREMENT,
  `coupon_id` int NOT NULL,
  `user_id` int NOT NULL,
  `order_id` int NOT NULL,
  `discount_value` decimal(10,2) NOT NULL,
  `used_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `coupon_id` (`coupon_id`),
  KEY `user_id` (`user_id`),
  KEY `order_id` (`order_id`),
  CONSTRAINT `coupon_usages_ibfk_1` FOREIGN KEY (`coupon_id`) REFERENCES `coupons` (`id`) ON DELETE CASCADE,
  CONSTRAINT `coupon_usages_ibfk_2` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  CONSTRAINT `coupon_usages_ibfk_3` FOREIGN KEY (`order_id`) REFERENCES `orders` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

DROP TABLE IF EXISTS `coupons`;
CREATE TABLE `coupons` (
  `id` int NOT NULL AUTO_INCREMENT,
  `code` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `type` enum('PERCENTUAL','VALOR_FIXO','FRETE_GRATIS') COLLATE utf8mb4_unicode_ci NOT NULL,
  `value` decimal(10,2) NOT NULL,
  `min_order_value` decimal(10,2) DEFAULT '0.00',
  `max_discount` decimal(10,2) DEFAULT NULL,
  `start_at` datetime NOT NULL,
  `end_at` datetime NOT NULL,
  `usage_limit` int DEFAULT NULL,
  `usage_per_user` int DEFAULT '1',
  `stackable` tinyint(1) DEFAULT '0',
  `status` enum('active','inactive') COLLATE utf8mb4_unicode_ci DEFAULT 'active',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `code` (`code`)
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
INSERT INTO `coupons` (`id`, `code`, `type`, `value`, `min_order_value`, `max_discount`, `start_at`, `end_at`, `usage_limit`, `usage_per_user`, `stackable`, `status`, `created_at`, `updated_at`) VALUES (1, 'AMOR30', 'PERCENTUAL', '30.00', '0.02', '50.00', '2026-01-31 03:00:00', '2026-03-20 03:00:00', 1, 1, 0, 'active', '2026-01-31 21:10:10', '2026-03-20 00:21:14');

DROP TABLE IF EXISTS `extra_costs`;
CREATE TABLE `extra_costs` (
  `id` int NOT NULL AUTO_INCREMENT,
  `name` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `value` decimal(10,2) NOT NULL DEFAULT '0.00',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `unique_extra_cost_name` (`name`)
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
INSERT INTO `extra_costs` (`id`, `name`, `value`, `created_at`, `updated_at`) VALUES (1, 'CAIXA', '2.00', '2026-02-17 01:00:40', '2026-02-17 01:00:40');
INSERT INTO `extra_costs` (`id`, `name`, `value`, `created_at`, `updated_at`) VALUES (3, 'MIMO', '1.00', '2026-02-17 01:16:07', '2026-02-17 01:16:07');

DROP TABLE IF EXISTS `mercadolivre_category_commissions`;
CREATE TABLE `mercadolivre_category_commissions` (
  `id` int NOT NULL AUTO_INCREMENT,
  `name` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `commission_classic` decimal(5,2) NOT NULL DEFAULT '0.00',
  `commission_premium` decimal(5,2) NOT NULL DEFAULT '0.00',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `name` (`name`)
) ENGINE=InnoDB AUTO_INCREMENT=151 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
INSERT INTO `mercadolivre_category_commissions` (`id`, `name`, `commission_classic`, `commission_premium`, `created_at`, `updated_at`) VALUES (1, 'AcessÃ³rios para VeÃ­culos', '12.00', '17.00', '2026-03-06 02:05:21', '2026-03-06 02:05:21');
INSERT INTO `mercadolivre_category_commissions` (`id`, `name`, `commission_classic`, `commission_premium`, `created_at`, `updated_at`) VALUES (2, 'Agro', '11.50', '16.50', '2026-03-06 02:05:21', '2026-03-06 02:05:21');
INSERT INTO `mercadolivre_category_commissions` (`id`, `name`, `commission_classic`, `commission_premium`, `created_at`, `updated_at`) VALUES (3, 'Alimentos e Bebidas', '14.00', '19.00', '2026-03-06 02:05:21', '2026-03-06 02:05:21');
INSERT INTO `mercadolivre_category_commissions` (`id`, `name`, `commission_classic`, `commission_premium`, `created_at`, `updated_at`) VALUES (4, 'Antiguidades e ColeÃ§Ãµes', '11.50', '16.50', '2026-03-06 02:05:21', '2026-03-06 02:05:21');
INSERT INTO `mercadolivre_category_commissions` (`id`, `name`, `commission_classic`, `commission_premium`, `created_at`, `updated_at`) VALUES (5, 'Arte, Papelaria e Armarinho', '11.50', '16.50', '2026-03-06 02:05:21', '2026-03-06 02:05:21');
INSERT INTO `mercadolivre_category_commissions` (`id`, `name`, `commission_classic`, `commission_premium`, `created_at`, `updated_at`) VALUES (6, 'BebÃªs', '14.00', '19.00', '2026-03-06 02:05:21', '2026-03-06 02:05:21');
INSERT INTO `mercadolivre_category_commissions` (`id`, `name`, `commission_classic`, `commission_premium`, `created_at`, `updated_at`) VALUES (7, 'Beleza e Cuidado Pessoal', '14.00', '19.00', '2026-03-06 02:05:21', '2026-03-06 02:19:19');
INSERT INTO `mercadolivre_category_commissions` (`id`, `name`, `commission_classic`, `commission_premium`, `created_at`, `updated_at`) VALUES (8, 'Brinquedos e Hobbies', '11.50', '16.50', '2026-03-06 02:05:21', '2026-03-06 02:05:21');
INSERT INTO `mercadolivre_category_commissions` (`id`, `name`, `commission_classic`, `commission_premium`, `created_at`, `updated_at`) VALUES (9, 'CalÃ§ados, Roupas e Bolsas', '14.00', '19.00', '2026-03-06 02:05:21', '2026-03-06 02:05:21');
INSERT INTO `mercadolivre_category_commissions` (`id`, `name`, `commission_classic`, `commission_premium`, `created_at`, `updated_at`) VALUES (10, 'CÃ¢meras e AcessÃ³rios', '11.00', '16.00', '2026-03-06 02:05:21', '2026-03-06 02:05:21');
INSERT INTO `mercadolivre_category_commissions` (`id`, `name`, `commission_classic`, `commission_premium`, `created_at`, `updated_at`) VALUES (11, 'Casa, MÃ³veis e DecoraÃ§Ã£o', '11.50', '16.50', '2026-03-06 02:05:21', '2026-03-06 02:05:21');
INSERT INTO `mercadolivre_category_commissions` (`id`, `name`, `commission_classic`, `commission_premium`, `created_at`, `updated_at`) VALUES (12, 'ConstruÃ§Ã£o', '11.50', '16.50', '2026-03-06 02:05:21', '2026-03-06 02:05:21');
INSERT INTO `mercadolivre_category_commissions` (`id`, `name`, `commission_classic`, `commission_premium`, `created_at`, `updated_at`) VALUES (13, 'EletrodomÃ©sticos', '11.00', '16.00', '2026-03-06 02:05:21', '2026-03-06 02:05:21');
INSERT INTO `mercadolivre_category_commissions` (`id`, `name`, `commission_classic`, `commission_premium`, `created_at`, `updated_at`) VALUES (14, 'EletrÃ´nicos, Ãudio e VÃ­deo', '13.00', '18.00', '2026-03-06 02:05:21', '2026-03-06 02:05:21');
INSERT INTO `mercadolivre_category_commissions` (`id`, `name`, `commission_classic`, `commission_premium`, `created_at`, `updated_at`) VALUES (15, 'Esportes e Fitness', '14.00', '19.00', '2026-03-06 02:05:21', '2026-03-06 02:05:21');
INSERT INTO `mercadolivre_category_commissions` (`id`, `name`, `commission_classic`, `commission_premium`, `created_at`, `updated_at`) VALUES (16, 'Games', '13.00', '18.00', '2026-03-06 02:05:21', '2026-03-06 02:05:21');
INSERT INTO `mercadolivre_category_commissions` (`id`, `name`, `commission_classic`, `commission_premium`, `created_at`, `updated_at`) VALUES (17, 'InformÃ¡tica (Celulares, Notebooks)', '11.00', '16.00', '2026-03-06 02:05:21', '2026-03-06 02:05:21');
INSERT INTO `mercadolivre_category_commissions` (`id`, `name`, `commission_classic`, `commission_premium`, `created_at`, `updated_at`) VALUES (18, 'IndÃºstria e ComÃ©rcio', '12.00', '17.00', '2026-03-06 02:05:21', '2026-03-06 02:05:21');
INSERT INTO `mercadolivre_category_commissions` (`id`, `name`, `commission_classic`, `commission_premium`, `created_at`, `updated_at`) VALUES (19, 'Instrumentos Musicais', '11.50', '16.50', '2026-03-06 02:05:21', '2026-03-06 02:05:21');
INSERT INTO `mercadolivre_category_commissions` (`id`, `name`, `commission_classic`, `commission_premium`, `created_at`, `updated_at`) VALUES (20, 'Joias e RelÃ³gios', '12.50', '17.50', '2026-03-06 02:05:21', '2026-03-06 02:05:21');
INSERT INTO `mercadolivre_category_commissions` (`id`, `name`, `commission_classic`, `commission_premium`, `created_at`, `updated_at`) VALUES (21, 'Livros, Revistas e Comics', '12.00', '17.00', '2026-03-06 02:05:21', '2026-03-06 02:05:21');
INSERT INTO `mercadolivre_category_commissions` (`id`, `name`, `commission_classic`, `commission_premium`, `created_at`, `updated_at`) VALUES (22, 'MÃºsica, Filmes e Seriados', '12.00', '17.00', '2026-03-06 02:05:21', '2026-03-06 02:05:21');
INSERT INTO `mercadolivre_category_commissions` (`id`, `name`, `commission_classic`, `commission_premium`, `created_at`, `updated_at`) VALUES (23, 'Pet Shop', '12.50', '17.50', '2026-03-06 02:05:21', '2026-03-06 02:05:21');
INSERT INTO `mercadolivre_category_commissions` (`id`, `name`, `commission_classic`, `commission_premium`, `created_at`, `updated_at`) VALUES (24, 'SaÃºde', '12.00', '17.00', '2026-03-06 02:05:21', '2026-03-06 02:05:21');
INSERT INTO `mercadolivre_category_commissions` (`id`, `name`, `commission_classic`, `commission_premium`, `created_at`, `updated_at`) VALUES (25, 'Outros', '12.00', '17.00', '2026-03-06 02:05:21', '2026-03-06 02:05:21');

DROP TABLE IF EXISTS `mercadolivre_commissions`;
CREATE TABLE `mercadolivre_commissions` (
  `id` int NOT NULL,
  `commission_classic` decimal(5,2) NOT NULL DEFAULT '0.00',
  `commission_premium` decimal(5,2) NOT NULL DEFAULT '0.00',
  `fixed_fee` decimal(10,2) NOT NULL DEFAULT '0.00',
  `free_shipping_threshold` decimal(10,2) NOT NULL DEFAULT '0.00',
  `shipping_coparticipation` decimal(10,2) NOT NULL DEFAULT '0.00',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
INSERT INTO `mercadolivre_commissions` (`id`, `commission_classic`, `commission_premium`, `fixed_fee`, `free_shipping_threshold`, `shipping_coparticipation`, `created_at`, `updated_at`) VALUES (1, '14.00', '19.00', '0.00', '79.00', '0.00', '2026-03-06 01:53:48', '2026-03-06 01:57:44');

DROP TABLE IF EXISTS `newsletter_campaigns`;
CREATE TABLE `newsletter_campaigns` (
  `id` int NOT NULL AUTO_INCREMENT,
  `subject` varchar(255) NOT NULL,
  `content` text NOT NULL,
  `sent_at` timestamp NULL DEFAULT NULL,
  `total_recipients` int DEFAULT '0',
  `success_count` int DEFAULT '0',
  `failed_count` int DEFAULT '0',
  `status` varchar(20) DEFAULT 'sent',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
INSERT INTO `newsletter_campaigns` (`id`, `subject`, `content`, `sent_at`, `total_recipients`, `success_count`, `failed_count`, `status`, `created_at`) VALUES (1, 'promoÃ§Ã£o', 'teste de promoÃ§Ã£o', NULL, 0, 0, 0, 'draft', '2026-01-24 23:25:41');

DROP TABLE IF EXISTS `order_cancellations`;
CREATE TABLE `order_cancellations` (
  `id` int NOT NULL AUTO_INCREMENT,
  `order_id` int NOT NULL,
  `requested_by` enum('CUSTOMER','SELLER','SYSTEM') NOT NULL,
  `reason_code` varchar(50) NOT NULL,
  `reason_text` text,
  `status` enum('REQUESTED','APPROVED','REJECTED') DEFAULT 'REQUESTED',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `approved_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `order_id` (`order_id`),
  CONSTRAINT `order_cancellations_ibfk_1` FOREIGN KEY (`order_id`) REFERENCES `orders` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=8 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
INSERT INTO `order_cancellations` (`id`, `order_id`, `requested_by`, `reason_code`, `reason_text`, `status`, `created_at`, `approved_at`) VALUES (6, 2, 'CUSTOMER', 'CUSTOMER_CHANGED_MIND', '', 'APPROVED', '2026-02-01 17:34:00', '2026-02-01 17:34:00');
INSERT INTO `order_cancellations` (`id`, `order_id`, `requested_by`, `reason_code`, `reason_text`, `status`, `created_at`, `approved_at`) VALUES (7, 1, 'CUSTOMER', 'CUSTOMER_CHANGED_MIND', '', 'APPROVED', '2026-02-01 21:03:04', '2026-02-01 21:03:04');

DROP TABLE IF EXISTS `order_deletions`;
CREATE TABLE `order_deletions` (
  `id` int NOT NULL AUTO_INCREMENT,
  `order_id` int NOT NULL,
  `requested_by` enum('ADMIN','SYSTEM') NOT NULL,
  `reason_code` varchar(50) NOT NULL,
  `reason_text` text,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `order_id` (`order_id`),
  CONSTRAINT `order_deletions_ibfk_1` FOREIGN KEY (`order_id`) REFERENCES `orders` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
INSERT INTO `order_deletions` (`id`, `order_id`, `requested_by`, `reason_code`, `reason_text`, `created_at`) VALUES (1, 2, 'ADMIN', 'TEST_ORDER', '', '2026-02-01 18:14:41');
INSERT INTO `order_deletions` (`id`, `order_id`, `requested_by`, `reason_code`, `reason_text`, `created_at`) VALUES (2, 1, 'ADMIN', 'TEST_ORDER', '', '2026-02-01 21:04:07');
INSERT INTO `order_deletions` (`id`, `order_id`, `requested_by`, `reason_code`, `reason_text`, `created_at`) VALUES (3, 3, 'ADMIN', 'TEST_ORDER', '', '2026-02-25 01:28:55');

DROP TABLE IF EXISTS `order_items`;
CREATE TABLE `order_items` (
  `id` int NOT NULL AUTO_INCREMENT,
  `order_id` int NOT NULL,
  `product_id` int DEFAULT NULL,
  `quantity` int NOT NULL,
  `price_snapshot` decimal(10,2) NOT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `order_id` (`order_id`),
  KEY `product_id` (`product_id`),
  CONSTRAINT `order_items_ibfk_1` FOREIGN KEY (`order_id`) REFERENCES `orders` (`id`) ON DELETE CASCADE,
  CONSTRAINT `order_items_ibfk_2` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB AUTO_INCREMENT=13 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
INSERT INTO `order_items` (`id`, `order_id`, `product_id`, `quantity`, `price_snapshot`, `created_at`) VALUES (1, 1, NULL, 1, '0.02', '2026-01-31 11:29:55');
INSERT INTO `order_items` (`id`, `order_id`, `product_id`, `quantity`, `price_snapshot`, `created_at`) VALUES (2, 2, NULL, 1, '0.02', '2026-01-31 13:13:11');
INSERT INTO `order_items` (`id`, `order_id`, `product_id`, `quantity`, `price_snapshot`, `created_at`) VALUES (3, 3, NULL, 1, '5.00', '2026-02-01 19:15:41');
INSERT INTO `order_items` (`id`, `order_id`, `product_id`, `quantity`, `price_snapshot`, `created_at`) VALUES (12, 10, 12, 1, '13.76', '2026-03-21 02:04:48');

DROP TABLE IF EXISTS `order_logs`;
CREATE TABLE `order_logs` (
  `id` int NOT NULL AUTO_INCREMENT,
  `order_id` int NOT NULL,
  `action` varchar(50) NOT NULL,
  `actor` enum('USER','SYSTEM','ADMIN') NOT NULL,
  `payload` json DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `order_id` (`order_id`),
  CONSTRAINT `order_logs_ibfk_1` FOREIGN KEY (`order_id`) REFERENCES `orders` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
INSERT INTO `order_logs` (`id`, `order_id`, `action`, `actor`, `payload`, `created_at`) VALUES (1, 2, 'CANCEL_APPROVED', 'SYSTEM', NULL, '2026-02-01 17:34:00');
INSERT INTO `order_logs` (`id`, `order_id`, `action`, `actor`, `payload`, `created_at`) VALUES (2, 2, 'ORDER_DELETED', 'ADMIN', NULL, '2026-02-01 18:14:41');
INSERT INTO `order_logs` (`id`, `order_id`, `action`, `actor`, `payload`, `created_at`) VALUES (3, 1, 'CANCEL_APPROVED', 'SYSTEM', NULL, '2026-02-01 21:03:04');
INSERT INTO `order_logs` (`id`, `order_id`, `action`, `actor`, `payload`, `created_at`) VALUES (4, 1, 'ORDER_DELETED', 'ADMIN', NULL, '2026-02-01 21:04:07');
INSERT INTO `order_logs` (`id`, `order_id`, `action`, `actor`, `payload`, `created_at`) VALUES (5, 3, 'ORDER_DELETED', 'ADMIN', NULL, '2026-02-25 01:28:55');

DROP TABLE IF EXISTS `orders`;
CREATE TABLE `orders` (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_id` int NOT NULL,
  `address_id` int DEFAULT NULL,
  `total_amount` decimal(10,2) NOT NULL,
  `status` enum('pending','paid','processing','shipped','delivered','completed','canceled','cancel_requested','cancel_approved','cancel_rejected','refunded','return_requested','return_approved','return_received') COLLATE utf8mb4_unicode_ci DEFAULT 'pending',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `shipping_method` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `shipping_cost` decimal(10,2) DEFAULT '0.00',
  `discount_amount` decimal(10,2) DEFAULT '0.00',
  `subtotal_amount` decimal(10,2) DEFAULT '0.00',
  `coupon_id` int DEFAULT NULL,
  `cashback_earned` decimal(10,2) DEFAULT '0.00',
  `deleted_at` timestamp NULL DEFAULT NULL,
  `deleted_by` enum('SYSTEM','ADMIN') COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `delete_reason_code` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `is_archived` tinyint(1) DEFAULT '0',
  `archived_at` timestamp NULL DEFAULT NULL,
  `is_test` tinyint(1) DEFAULT '0',
  PRIMARY KEY (`id`),
  KEY `user_id` (`user_id`),
  KEY `address_id` (`address_id`),
  CONSTRAINT `orders_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`),
  CONSTRAINT `orders_ibfk_2` FOREIGN KEY (`address_id`) REFERENCES `addresses` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=11 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
INSERT INTO `orders` (`id`, `user_id`, `address_id`, `total_amount`, `status`, `created_at`, `updated_at`, `shipping_method`, `shipping_cost`, `discount_amount`, `subtotal_amount`, `coupon_id`, `cashback_earned`, `deleted_at`, `deleted_by`, `delete_reason_code`, `is_archived`, `archived_at`, `is_test`) VALUES (1, 8, NULL, '0.02', 'canceled', '2026-01-31 11:29:55', '2026-02-01 21:04:07', NULL, '0.00', '0.00', '0.00', NULL, '0.00', '2026-02-01 21:04:07', 'ADMIN', 'TEST_ORDER', 0, NULL, 0);
INSERT INTO `orders` (`id`, `user_id`, `address_id`, `total_amount`, `status`, `created_at`, `updated_at`, `shipping_method`, `shipping_cost`, `discount_amount`, `subtotal_amount`, `coupon_id`, `cashback_earned`, `deleted_at`, `deleted_by`, `delete_reason_code`, `is_archived`, `archived_at`, `is_test`) VALUES (2, 8, NULL, '0.02', 'canceled', '2026-01-31 13:13:11', '2026-02-01 18:14:41', NULL, '0.00', '0.00', '0.00', NULL, '0.00', '2026-02-01 18:14:41', 'ADMIN', 'TEST_ORDER', 0, NULL, 0);
INSERT INTO `orders` (`id`, `user_id`, `address_id`, `total_amount`, `status`, `created_at`, `updated_at`, `shipping_method`, `shipping_cost`, `discount_amount`, `subtotal_amount`, `coupon_id`, `cashback_earned`, `deleted_at`, `deleted_by`, `delete_reason_code`, `is_archived`, `archived_at`, `is_test`) VALUES (3, 8, 9, '18.25', 'pending', '2026-02-01 19:15:41', '2026-02-25 01:28:55', 'Correios SEDEX', '14.75', '1.50', '18.25', NULL, '0.00', '2026-02-25 01:28:55', 'ADMIN', 'TEST_ORDER', 0, NULL, 0);
INSERT INTO `orders` (`id`, `user_id`, `address_id`, `total_amount`, `status`, `created_at`, `updated_at`, `shipping_method`, `shipping_cost`, `discount_amount`, `subtotal_amount`, `coupon_id`, `cashback_earned`, `deleted_at`, `deleted_by`, `delete_reason_code`, `is_archived`, `archived_at`, `is_test`) VALUES (10, 8, 9, '26.03', 'pending', '2026-03-21 02:04:48', '2026-03-21 02:04:48', 'Correios SEDEX', '12.27', '0.00', '13.76', NULL, '0.00', NULL, NULL, NULL, 0, NULL, 0);

DROP TABLE IF EXISTS `payments`;
CREATE TABLE `payments` (
  `id` int NOT NULL AUTO_INCREMENT,
  `order_id` int NOT NULL,
  `payment_method` enum('pix','credit_card','boleto') COLLATE utf8mb4_unicode_ci NOT NULL,
  `payment_status` enum('pending','approved','failed','refunded','cancelled') COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `transaction_id` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `paid_at` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `order_id` (`order_id`),
  CONSTRAINT `payments_ibfk_1` FOREIGN KEY (`order_id`) REFERENCES `orders` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
INSERT INTO `payments` (`id`, `order_id`, `payment_method`, `payment_status`, `transaction_id`, `paid_at`, `created_at`) VALUES (1, 1, 'pix', 'cancelled', '144225922846', NULL, '2026-01-31 11:29:56');
INSERT INTO `payments` (`id`, `order_id`, `payment_method`, `payment_status`, `transaction_id`, `paid_at`, `created_at`) VALUES (2, 2, 'pix', 'cancelled', '144235078604', NULL, '2026-01-31 13:13:13');
INSERT INTO `payments` (`id`, `order_id`, `payment_method`, `payment_status`, `transaction_id`, `paid_at`, `created_at`) VALUES (3, 3, 'pix', 'pending', '143721289165', NULL, '2026-02-01 19:15:42');
INSERT INTO `payments` (`id`, `order_id`, `payment_method`, `payment_status`, `transaction_id`, `paid_at`, `created_at`) VALUES (4, 10, 'pix', 'pending', '151288907936', NULL, '2026-03-21 02:04:49');

DROP TABLE IF EXISTS `product_answers`;
CREATE TABLE `product_answers` (
  `id` int NOT NULL AUTO_INCREMENT,
  `question_id` int NOT NULL,
  `answered_by` int DEFAULT NULL,
  `answer` text COLLATE utf8mb4_unicode_ci NOT NULL,
  `status` enum('PUBLISHED','DRAFT') COLLATE utf8mb4_unicode_ci DEFAULT 'PUBLISHED',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `helpful_up_count` int DEFAULT '0',
  `helpful_down_count` int DEFAULT '0',
  PRIMARY KEY (`id`),
  KEY `question_id` (`question_id`),
  KEY `answered_by` (`answered_by`),
  CONSTRAINT `product_answers_ibfk_1` FOREIGN KEY (`question_id`) REFERENCES `product_questions` (`id`) ON DELETE CASCADE,
  CONSTRAINT `product_answers_ibfk_2` FOREIGN KEY (`answered_by`) REFERENCES `admin_users` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB AUTO_INCREMENT=8 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
INSERT INTO `product_answers` (`id`, `question_id`, `answered_by`, `answer`, `status`, `created_at`, `updated_at`, `helpful_up_count`, `helpful_down_count`) VALUES (7, 17, 1, 'rghsrthsrtarharhara', 'PUBLISHED', '2026-03-04 03:16:27', '2026-03-04 03:16:27', 0, 0);

DROP TABLE IF EXISTS `product_images`;
CREATE TABLE `product_images` (
  `id` int NOT NULL AUTO_INCREMENT,
  `product_id` int NOT NULL,
  `image_path` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `alt_text` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `is_main` tinyint(1) DEFAULT '0',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `thumb_path` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `product_id` (`product_id`),
  CONSTRAINT `product_images_ibfk_1` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=126 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
INSERT INTO `product_images` (`id`, `product_id`, `image_path`, `alt_text`, `is_main`, `created_at`, `thumb_path`) VALUES (110, 11, '/uploads/products/accessories/kit-lapis-de-boca-e-gloss-hello-mini-y-376-1/kit-lapis-de-boca-e-gloss-hello-mini-y-376-1-1771286076430-8650260.webp', NULL, 1, '2026-02-28 13:42:51', '/uploads/products/accessories/kit-lapis-de-boca-e-gloss-hello-mini-y-376-1/kit-lapis-de-boca-e-gloss-hello-mini-y-376-1-1771286076430-8650260-thumb.webp');
INSERT INTO `product_images` (`id`, `product_id`, `image_path`, `alt_text`, `is_main`, `created_at`, `thumb_path`) VALUES (118, 12, '/uploads/products/accessories/cola-para-cilios-posticos-macrilan-transparente/cola-para-cilios-posticos-macrilan-transparente-1771288151656-718511351.webp', NULL, 1, '2026-03-01 01:14:58', '/uploads/products/accessories/cola-para-cilios-posticos-macrilan-transparente/cola-para-cilios-posticos-macrilan-transparente-1771288151656-718511351-thumb.webp');
INSERT INTO `product_images` (`id`, `product_id`, `image_path`, `alt_text`, `is_main`, `created_at`, `thumb_path`) VALUES (119, 9, '/uploads/products/1/conjunto-com-8-pinceis-multifuncionais-de-maquiagem-multicor-variado/conjunto-com-8-pinceis-multifuncionais-de-maquiagem-multicor-variado-1776541368575-330401162.webp', NULL, 1, '2026-04-18 19:42:58', '/uploads/products/1/conjunto-com-8-pinceis-multifuncionais-de-maquiagem-multicor-variado/conjunto-com-8-pinceis-multifuncionais-de-maquiagem-multicor-variado-1776541368575-330401162-thumb.webp');
INSERT INTO `product_images` (`id`, `product_id`, `image_path`, `alt_text`, `is_main`, `created_at`, `thumb_path`) VALUES (120, 8, '/uploads/products/1/gloss-blow-ruby-rose/gloss-blow-ruby-rose-1776541421099-80493220.webp', NULL, 1, '2026-04-18 19:45:38', '/uploads/products/1/gloss-blow-ruby-rose/gloss-blow-ruby-rose-1776541421099-80493220-thumb.webp');
INSERT INTO `product_images` (`id`, `product_id`, `image_path`, `alt_text`, `is_main`, `created_at`, `thumb_path`) VALUES (125, 14, '/uploads/products/accessories/cola-para-cilios-posticos-macrilan-transparente/cola-para-cilios-posticos-macrilan-transparente-1771288151656-718511351.webp', NULL, 1, '2026-04-28 00:21:05', '/uploads/products/accessories/cola-para-cilios-posticos-macrilan-transparente/cola-para-cilios-posticos-macrilan-transparente-1771288151656-718511351-thumb.webp');

DROP TABLE IF EXISTS `product_questions`;
CREATE TABLE `product_questions` (
  `id` int NOT NULL AUTO_INCREMENT,
  `product_id` int NOT NULL,
  `user_id` int NOT NULL,
  `question` text COLLATE utf8mb4_unicode_ci NOT NULL,
  `status` enum('PENDING','PUBLISHED','REJECTED') COLLATE utf8mb4_unicode_ci DEFAULT 'PENDING',
  `is_public` tinyint(1) DEFAULT '1',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `product_id` (`product_id`),
  KEY `user_id` (`user_id`),
  CONSTRAINT `product_questions_ibfk_1` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`) ON DELETE CASCADE,
  CONSTRAINT `product_questions_ibfk_2` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=18 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
INSERT INTO `product_questions` (`id`, `product_id`, `user_id`, `question`, `status`, `is_public`, `created_at`, `updated_at`) VALUES (17, 11, 10, 'quanto custa isso ?', 'PENDING', 1, '2026-02-27 01:23:02', '2026-03-19 00:37:41');

DROP TABLE IF EXISTS `product_reviews`;
CREATE TABLE `product_reviews` (
  `id` int NOT NULL AUTO_INCREMENT,
  `product_id` int NOT NULL,
  `user_id` int NOT NULL,
  `order_id` int NOT NULL,
  `rating` int NOT NULL,
  `title` varchar(255) DEFAULT NULL,
  `comment` text,
  `status` enum('PENDING','APPROVED','REJECTED') DEFAULT 'PENDING',
  `is_verified` tinyint(1) DEFAULT '1',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `unique_review` (`product_id`,`user_id`,`order_id`),
  KEY `user_id` (`user_id`),
  KEY `order_id` (`order_id`),
  CONSTRAINT `product_reviews_ibfk_1` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`),
  CONSTRAINT `product_reviews_ibfk_2` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`),
  CONSTRAINT `product_reviews_ibfk_3` FOREIGN KEY (`order_id`) REFERENCES `orders` (`id`),
  CONSTRAINT `product_reviews_chk_1` CHECK ((`rating` between 1 and 5))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

DROP TABLE IF EXISTS `product_videos`;
CREATE TABLE `product_videos` (
  `id` int NOT NULL AUTO_INCREMENT,
  `product_id` int NOT NULL,
  `video_url` text NOT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `product_id` (`product_id`),
  CONSTRAINT `product_videos_ibfk_1` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=48 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
INSERT INTO `product_videos` (`id`, `product_id`, `video_url`, `created_at`) VALUES (45, 12, 'https://www.youtube.com/watch?v=GkW5jpPfaC0', '2026-03-01 01:14:58');
INSERT INTO `product_videos` (`id`, `product_id`, `video_url`, `created_at`) VALUES (47, 14, 'https://www.youtube.com/watch?v=GkW5jpPfaC0', '2026-04-28 00:21:05');

DROP TABLE IF EXISTS `products`;
CREATE TABLE `products` (
  `id` int NOT NULL AUTO_INCREMENT,
  `category_id` int DEFAULT NULL,
  `name` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `slug` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `description` text COLLATE utf8mb4_unicode_ci,
  `specs` json DEFAULT NULL,
  `video_url` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `price` decimal(10,2) NOT NULL,
  `promotional_price` decimal(10,2) DEFAULT NULL,
  `stock` int DEFAULT '0',
  `sku` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `is_active` tinyint(1) DEFAULT '1',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `weight` decimal(10,3) DEFAULT NULL COMMENT 'Peso em kg',
  `width` decimal(10,2) DEFAULT NULL COMMENT 'Largura em cm',
  `height` decimal(10,2) DEFAULT NULL COMMENT 'Altura em cm',
  `depth` decimal(10,2) DEFAULT NULL COMMENT 'Profundidade em cm',
  `origin` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT 'Origem do produto',
  `product_type` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT 'standard' COMMENT 'Tipo do produto',
  `shipping_category` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT 'normal' COMMENT 'Categoria de frete',
  `fiscal_class` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT 'Classe Fiscal do produto',
  `rating_avg` decimal(3,2) DEFAULT '0.00',
  `rating_count` int DEFAULT '0',
  `supplier_price` decimal(10,2) DEFAULT NULL COMMENT 'PreÃ§o de Custo/Fornecedor',
  `brand` varchar(120) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `brand_id` int DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `slug` (`slug`),
  UNIQUE KEY `sku` (`sku`),
  KEY `category_id` (`category_id`),
  CONSTRAINT `products_ibfk_1` FOREIGN KEY (`category_id`) REFERENCES `categories` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB AUTO_INCREMENT=15 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
INSERT INTO `products` (`id`, `category_id`, `name`, `slug`, `description`, `specs`, `video_url`, `price`, `promotional_price`, `stock`, `sku`, `is_active`, `created_at`, `updated_at`, `weight`, `width`, `height`, `depth`, `origin`, `product_type`, `shipping_category`, `fiscal_class`, `rating_avg`, `rating_count`, `supplier_price`, `brand`, `brand_id`) VALUES (8, 1, 'Gloss Blow Ruby Rose', 'gloss-blow-ruby-rose-1771273865316', '', NULL, NULL, '26.59', NULL, 36, 'BBM-000008', 1, '2026-02-16 20:31:05', '2026-02-28 14:16:46', NULL, NULL, NULL, NULL, '', 'standard', 'normal', 'normal', '0.00', 0, '7.70', NULL, NULL);
INSERT INTO `products` (`id`, `category_id`, `name`, `slug`, `description`, `specs`, `video_url`, `price`, `promotional_price`, `stock`, `sku`, `is_active`, `created_at`, `updated_at`, `weight`, `width`, `height`, `depth`, `origin`, `product_type`, `shipping_category`, `fiscal_class`, `rating_avg`, `rating_count`, `supplier_price`, `brand`, `brand_id`) VALUES (9, 1, 'Conjunto Com 8 PincÃ©is Multifuncionais De Maquiagem Multicor Variado', 'conjunto-com-8-pincis-multifuncionais-de-maquiagem-multicor-variado-1771274108217', '', NULL, NULL, '32.90', NULL, 12, 'BBM-000009', 1, '2026-02-16 20:35:08', '2026-02-28 14:16:38', NULL, NULL, NULL, NULL, '', 'standard', 'normal', 'normal', '0.00', 0, '9.60', NULL, NULL);
INSERT INTO `products` (`id`, `category_id`, `name`, `slug`, `description`, `specs`, `video_url`, `price`, `promotional_price`, `stock`, `sku`, `is_active`, `created_at`, `updated_at`, `weight`, `width`, `height`, `depth`, `origin`, `product_type`, `shipping_category`, `fiscal_class`, `rating_avg`, `rating_count`, `supplier_price`, `brand`, `brand_id`) VALUES (10, 1, 'kit lÃ¡pis de olho e mascara de cÃ­lios City Girls', 'kit-lpis-de-olho-e-mascara-de-clios-city-girls-1771274332470', '', NULL, NULL, '27.90', NULL, 24, 'BBM-000010', 1, '2026-02-16 20:38:52', '2026-02-28 14:16:32', NULL, NULL, NULL, NULL, '', 'standard', 'normal', 'normal', '0.00', 0, '11.20', NULL, NULL);
INSERT INTO `products` (`id`, `category_id`, `name`, `slug`, `description`, `specs`, `video_url`, `price`, `promotional_price`, `stock`, `sku`, `is_active`, `created_at`, `updated_at`, `weight`, `width`, `height`, `depth`, `origin`, `product_type`, `shipping_category`, `fiscal_class`, `rating_avg`, `rating_count`, `supplier_price`, `brand`, `brand_id`) VALUES (11, 5, 'Kit lÃ¡pis de Boca e Gloss Hello mini y-376-1', 'kit-lpis-de-boca-e-gloss-hello-mini-y-376-1-1771274976847', '', NULL, NULL, '15.90', NULL, 24, 'BBM-000011', 1, '2026-02-16 20:49:36', '2026-02-28 18:57:02', NULL, NULL, NULL, NULL, '', 'standard', 'normal', 'normal', '0.00', 0, '7.50', NULL, NULL);
INSERT INTO `products` (`id`, `category_id`, `name`, `slug`, `description`, `specs`, `video_url`, `price`, `promotional_price`, `stock`, `sku`, `is_active`, `created_at`, `updated_at`, `weight`, `width`, `height`, `depth`, `origin`, `product_type`, `shipping_category`, `fiscal_class`, `rating_avg`, `rating_count`, `supplier_price`, `brand`, `brand_id`) VALUES (12, 5, 'Cola para cÃ­lios postiÃ§os macrilan transparente', 'cola-para-clios-postios-macrilan-transparente-1771275160822', '', NULL, NULL, '13.76', NULL, 12, 'BBM-000012', 1, '2026-02-16 20:52:40', '2026-02-28 20:57:33', NULL, NULL, NULL, NULL, '', 'standard', 'normal', 'normal', '0.00', 0, '8.00', 'RIcardo', 1);
INSERT INTO `products` (`id`, `category_id`, `name`, `slug`, `description`, `specs`, `video_url`, `price`, `promotional_price`, `stock`, `sku`, `is_active`, `created_at`, `updated_at`, `weight`, `width`, `height`, `depth`, `origin`, `product_type`, `shipping_category`, `fiscal_class`, `rating_avg`, `rating_count`, `supplier_price`, `brand`, `brand_id`) VALUES (14, 5, 'produto ficticio', 'produto-ficticio-1777335621387', '', NULL, NULL, '13.76', NULL, 12, 'BBM-019035', 1, '2026-04-28 00:20:21', '2026-04-28 00:21:05', NULL, NULL, NULL, NULL, '', 'standard', 'normal', 'normal', '0.00', 0, '8.00', NULL, 1);

DROP TABLE IF EXISTS `qa_logs`;
CREATE TABLE `qa_logs` (
  `id` int NOT NULL AUTO_INCREMENT,
  `entity` enum('QUESTION','ANSWER') COLLATE utf8mb4_unicode_ci NOT NULL,
  `entity_id` int NOT NULL,
  `action` enum('CREATE','PUBLISH','REJECT','DELETE','UPDATE','FEEDBACK_UP','FEEDBACK_DOWN','FEEDBACK_REMOVE') COLLATE utf8mb4_unicode_ci NOT NULL,
  `actor_id` int NOT NULL,
  `actor_type` enum('USER','ADMIN') COLLATE utf8mb4_unicode_ci NOT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=42 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
INSERT INTO `qa_logs` (`id`, `entity`, `entity_id`, `action`, `actor_id`, `actor_type`, `created_at`) VALUES (1, 'QUESTION', 4, 'CREATE', 8, 'USER', '2026-02-02 00:17:00');
INSERT INTO `qa_logs` (`id`, `entity`, `entity_id`, `action`, `actor_id`, `actor_type`, `created_at`) VALUES (2, 'ANSWER', 2, 'CREATE', 1, 'ADMIN', '2026-02-02 00:26:18');
INSERT INTO `qa_logs` (`id`, `entity`, `entity_id`, `action`, `actor_id`, `actor_type`, `created_at`) VALUES (3, 'ANSWER', 2, 'FEEDBACK_UP', 8, 'USER', '2026-02-02 01:29:12');
INSERT INTO `qa_logs` (`id`, `entity`, `entity_id`, `action`, `actor_id`, `actor_type`, `created_at`) VALUES (4, 'ANSWER', 2, 'FEEDBACK_REMOVE', 8, 'USER', '2026-02-02 01:29:13');
INSERT INTO `qa_logs` (`id`, `entity`, `entity_id`, `action`, `actor_id`, `actor_type`, `created_at`) VALUES (5, 'ANSWER', 2, 'FEEDBACK_UP', 8, 'USER', '2026-02-02 01:29:14');
INSERT INTO `qa_logs` (`id`, `entity`, `entity_id`, `action`, `actor_id`, `actor_type`, `created_at`) VALUES (6, 'ANSWER', 2, 'FEEDBACK_REMOVE', 8, 'USER', '2026-02-02 01:29:16');
INSERT INTO `qa_logs` (`id`, `entity`, `entity_id`, `action`, `actor_id`, `actor_type`, `created_at`) VALUES (7, 'ANSWER', 2, 'FEEDBACK_UP', 8, 'USER', '2026-02-02 01:29:17');
INSERT INTO `qa_logs` (`id`, `entity`, `entity_id`, `action`, `actor_id`, `actor_type`, `created_at`) VALUES (8, 'ANSWER', 2, 'FEEDBACK_REMOVE', 8, 'USER', '2026-02-02 01:29:18');
INSERT INTO `qa_logs` (`id`, `entity`, `entity_id`, `action`, `actor_id`, `actor_type`, `created_at`) VALUES (9, 'ANSWER', 2, 'FEEDBACK_DOWN', 8, 'USER', '2026-02-02 01:29:18');
INSERT INTO `qa_logs` (`id`, `entity`, `entity_id`, `action`, `actor_id`, `actor_type`, `created_at`) VALUES (10, 'ANSWER', 2, 'FEEDBACK_REMOVE', 8, 'USER', '2026-02-02 01:29:20');
INSERT INTO `qa_logs` (`id`, `entity`, `entity_id`, `action`, `actor_id`, `actor_type`, `created_at`) VALUES (11, 'ANSWER', 2, 'FEEDBACK_DOWN', 8, 'USER', '2026-02-02 01:29:22');
INSERT INTO `qa_logs` (`id`, `entity`, `entity_id`, `action`, `actor_id`, `actor_type`, `created_at`) VALUES (12, 'ANSWER', 2, 'FEEDBACK_UP', 8, 'USER', '2026-02-02 01:29:23');
INSERT INTO `qa_logs` (`id`, `entity`, `entity_id`, `action`, `actor_id`, `actor_type`, `created_at`) VALUES (13, 'QUESTION', 4, 'UPDATE', 1, 'ADMIN', '2026-02-02 01:31:19');
INSERT INTO `qa_logs` (`id`, `entity`, `entity_id`, `action`, `actor_id`, `actor_type`, `created_at`) VALUES (14, 'ANSWER', 2, 'UPDATE', 1, 'ADMIN', '2026-02-02 01:32:02');
INSERT INTO `qa_logs` (`id`, `entity`, `entity_id`, `action`, `actor_id`, `actor_type`, `created_at`) VALUES (15, 'QUESTION', 5, 'CREATE', 8, 'USER', '2026-02-02 01:32:45');
INSERT INTO `qa_logs` (`id`, `entity`, `entity_id`, `action`, `actor_id`, `actor_type`, `created_at`) VALUES (16, 'ANSWER', 3, 'CREATE', 1, 'ADMIN', '2026-02-02 01:38:10');
INSERT INTO `qa_logs` (`id`, `entity`, `entity_id`, `action`, `actor_id`, `actor_type`, `created_at`) VALUES (17, 'ANSWER', 3, 'FEEDBACK_DOWN', 8, 'USER', '2026-02-02 01:38:29');
INSERT INTO `qa_logs` (`id`, `entity`, `entity_id`, `action`, `actor_id`, `actor_type`, `created_at`) VALUES (19, 'QUESTION', 7, 'CREATE', 8, 'USER', '2026-02-02 01:40:26');
INSERT INTO `qa_logs` (`id`, `entity`, `entity_id`, `action`, `actor_id`, `actor_type`, `created_at`) VALUES (22, 'QUESTION', 7, 'UPDATE', 1, 'ADMIN', '2026-02-02 01:51:31');
INSERT INTO `qa_logs` (`id`, `entity`, `entity_id`, `action`, `actor_id`, `actor_type`, `created_at`) VALUES (23, 'QUESTION', 5, 'UPDATE', 1, 'ADMIN', '2026-02-02 01:51:36');
INSERT INTO `qa_logs` (`id`, `entity`, `entity_id`, `action`, `actor_id`, `actor_type`, `created_at`) VALUES (24, 'QUESTION', 7, 'REJECT', 1, 'ADMIN', '2026-02-02 01:52:37');
INSERT INTO `qa_logs` (`id`, `entity`, `entity_id`, `action`, `actor_id`, `actor_type`, `created_at`) VALUES (25, 'QUESTION', 7, 'UPDATE', 1, 'ADMIN', '2026-02-02 01:52:58');
INSERT INTO `qa_logs` (`id`, `entity`, `entity_id`, `action`, `actor_id`, `actor_type`, `created_at`) VALUES (26, 'QUESTION', 9, 'CREATE', 8, 'USER', '2026-02-02 02:01:23');
INSERT INTO `qa_logs` (`id`, `entity`, `entity_id`, `action`, `actor_id`, `actor_type`, `created_at`) VALUES (27, 'QUESTION', 10, 'CREATE', 8, 'USER', '2026-02-02 02:01:26');
INSERT INTO `qa_logs` (`id`, `entity`, `entity_id`, `action`, `actor_id`, `actor_type`, `created_at`) VALUES (28, 'QUESTION', 11, 'CREATE', 8, 'USER', '2026-02-02 02:01:36');
INSERT INTO `qa_logs` (`id`, `entity`, `entity_id`, `action`, `actor_id`, `actor_type`, `created_at`) VALUES (29, 'QUESTION', 12, 'CREATE', 8, 'USER', '2026-02-02 02:01:39');
INSERT INTO `qa_logs` (`id`, `entity`, `entity_id`, `action`, `actor_id`, `actor_type`, `created_at`) VALUES (31, 'QUESTION', 14, 'CREATE', 8, 'USER', '2026-02-02 02:01:46');
INSERT INTO `qa_logs` (`id`, `entity`, `entity_id`, `action`, `actor_id`, `actor_type`, `created_at`) VALUES (32, 'QUESTION', 15, 'CREATE', 8, 'USER', '2026-02-02 02:01:57');
INSERT INTO `qa_logs` (`id`, `entity`, `entity_id`, `action`, `actor_id`, `actor_type`, `created_at`) VALUES (33, 'QUESTION', 16, 'CREATE', 8, 'USER', '2026-02-02 02:02:11');
INSERT INTO `qa_logs` (`id`, `entity`, `entity_id`, `action`, `actor_id`, `actor_type`, `created_at`) VALUES (34, 'ANSWER', 4, 'CREATE', 1, 'ADMIN', '2026-02-03 03:34:35');
INSERT INTO `qa_logs` (`id`, `entity`, `entity_id`, `action`, `actor_id`, `actor_type`, `created_at`) VALUES (35, 'ANSWER', 5, 'CREATE', 1, 'ADMIN', '2026-02-03 03:34:47');
INSERT INTO `qa_logs` (`id`, `entity`, `entity_id`, `action`, `actor_id`, `actor_type`, `created_at`) VALUES (36, 'ANSWER', 6, 'CREATE', 1, 'ADMIN', '2026-02-03 03:35:52');
INSERT INTO `qa_logs` (`id`, `entity`, `entity_id`, `action`, `actor_id`, `actor_type`, `created_at`) VALUES (37, 'QUESTION', 17, 'CREATE', 10, 'USER', '2026-02-27 01:23:02');
INSERT INTO `qa_logs` (`id`, `entity`, `entity_id`, `action`, `actor_id`, `actor_type`, `created_at`) VALUES (38, 'QUESTION', 17, 'REJECT', 1, 'ADMIN', '2026-02-27 01:28:18');
INSERT INTO `qa_logs` (`id`, `entity`, `entity_id`, `action`, `actor_id`, `actor_type`, `created_at`) VALUES (39, 'QUESTION', 17, 'UPDATE', 1, 'ADMIN', '2026-02-27 01:28:28');
INSERT INTO `qa_logs` (`id`, `entity`, `entity_id`, `action`, `actor_id`, `actor_type`, `created_at`) VALUES (40, 'ANSWER', 7, 'CREATE', 1, 'ADMIN', '2026-03-04 03:16:27');
INSERT INTO `qa_logs` (`id`, `entity`, `entity_id`, `action`, `actor_id`, `actor_type`, `created_at`) VALUES (41, 'QUESTION', 17, 'UPDATE', 1, 'ADMIN', '2026-03-19 00:37:41');

DROP TABLE IF EXISTS `refunds`;
CREATE TABLE `refunds` (
  `id` int NOT NULL AUTO_INCREMENT,
  `order_id` int NOT NULL,
  `amount` decimal(10,2) NOT NULL,
  `method` varchar(50) NOT NULL,
  `status` enum('REQUESTED','PAID') DEFAULT 'REQUESTED',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `order_id` (`order_id`),
  CONSTRAINT `refunds_ibfk_1` FOREIGN KEY (`order_id`) REFERENCES `orders` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

DROP TABLE IF EXISTS `review_logs`;
CREATE TABLE `review_logs` (
  `id` int NOT NULL AUTO_INCREMENT,
  `review_id` int NOT NULL,
  `action` enum('CREATE','APPROVE','REJECT','UPDATE','DELETE_REQUEST') NOT NULL,
  `actor` enum('USER','ADMIN') NOT NULL,
  `notes` text,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `review_id` (`review_id`),
  CONSTRAINT `review_logs_ibfk_1` FOREIGN KEY (`review_id`) REFERENCES `product_reviews` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

DROP TABLE IF EXISTS `review_media`;
CREATE TABLE `review_media` (
  `id` int NOT NULL AUTO_INCREMENT,
  `review_id` int NOT NULL,
  `type` enum('IMAGE','VIDEO') NOT NULL,
  `url` varchar(255) NOT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `review_id` (`review_id`),
  CONSTRAINT `review_media_ibfk_1` FOREIGN KEY (`review_id`) REFERENCES `product_reviews` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

DROP TABLE IF EXISTS `saved_simulations`;
CREATE TABLE `saved_simulations` (
  `id` int NOT NULL AUTO_INCREMENT,
  `name` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `data` json NOT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=12 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

DROP TABLE IF EXISTS `search_trends`;
CREATE TABLE `search_trends` (
  `id` int NOT NULL AUTO_INCREMENT,
  `term` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `count` int DEFAULT '0',
  `active` tinyint(1) DEFAULT '1',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
INSERT INTO `search_trends` (`id`, `term`, `count`, `active`, `created_at`, `updated_at`) VALUES (1, 'Boneca Reborn', 150, 1, '2026-02-25 03:03:32', '2026-02-25 03:03:32');
INSERT INTO `search_trends` (`id`, `term`, `count`, `active`, `created_at`, `updated_at`) VALUES (2, 'Carrinho de Controle Remoto', 120, 1, '2026-02-25 03:03:32', '2026-02-25 03:03:32');
INSERT INTO `search_trends` (`id`, `term`, `count`, `active`, `created_at`, `updated_at`) VALUES (3, 'Lego', 100, 1, '2026-02-25 03:03:32', '2026-02-25 03:03:32');
INSERT INTO `search_trends` (`id`, `term`, `count`, `active`, `created_at`, `updated_at`) VALUES (4, 'Bicicleta Infantil', 80, 1, '2026-02-25 03:03:32', '2026-02-25 03:03:32');

DROP TABLE IF EXISTS `shipping_methods`;
CREATE TABLE `shipping_methods` (
  `id` int NOT NULL AUTO_INCREMENT,
  `name` varchar(255) NOT NULL,
  `active` tinyint(1) DEFAULT '1',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=28 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

DROP TABLE IF EXISTS `shipping_rules`;
CREATE TABLE `shipping_rules` (
  `id` int NOT NULL AUTO_INCREMENT,
  `rule_type` enum('weight','volume','region') NOT NULL,
  `criteria` varchar(255) NOT NULL,
  `method_name` varchar(255) NOT NULL,
  `price` decimal(10,2) NOT NULL DEFAULT '0.00',
  `api_service` varchar(50) DEFAULT 'manual',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=7 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
INSERT INTO `shipping_rules` (`id`, `rule_type`, `criteria`, `method_name`, `price`, `api_service`, `created_at`) VALUES (6, 'weight', '30', '', '0.00', 'melhor_envio', '2026-03-17 02:04:34');

DROP TABLE IF EXISTS `shipping_settings`;
CREATE TABLE `shipping_settings` (
  `id` int NOT NULL AUTO_INCREMENT,
  `free_shipping_enabled` tinyint(1) DEFAULT '0',
  `free_shipping_threshold` decimal(10,2) DEFAULT '0.00',
  `pickup_enabled` tinyint(1) DEFAULT '0',
  `pickup_cost` decimal(10,2) DEFAULT '0.00',
  `pickup_label` varchar(255) DEFAULT 'Retirada em Loja',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `melhor_envio_enabled` tinyint(1) DEFAULT '0',
  `melhor_envio_token` text,
  `origin_cep` varchar(20) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=15 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
INSERT INTO `shipping_settings` (`id`, `free_shipping_enabled`, `free_shipping_threshold`, `pickup_enabled`, `pickup_cost`, `pickup_label`, `created_at`, `melhor_envio_enabled`, `melhor_envio_token`, `origin_cep`) VALUES (14, 0, '299.00', 1, '0.00', 'Retirada em Loja', '2026-03-17 02:04:34', 1, 'eyJ0eXAiOiJKV1QiLCJhbGciOiJSUzI1NiJ9.eyJhdWQiOiIxIiwianRpIjoiZmJiYTY4MzFkMmVmMDJkNGI1ZTNhMjk2NDEyYTcwMDM4M2RkNGQzNjk1YmE2NWQxMjUzMjFhZDU1NmM3Njk2ZDcyZjc3MzcwY2Y3OWRiZmIiLCJpYXQiOjE3Njk0Nzk0NjQuMzkwMTEyLCJuYmYiOjE3Njk0Nzk0NjQuMzkwMTE0LCJleHAiOjE4MDEwMTU0NjQuMzc5NDMyLCJzdWIiOiJhMGVlZTJhMy1lOGU0LTQ1ODAtOTYyMC01NjM4ODI2ZTcxOWUiLCJzY29wZXMiOlsic2hpcHBpbmctY2FsY3VsYXRlIl19.jFKkpMWbR6Gmd1HGJyF9B0utkgB0S6hAwHBczWmigUDMh7RlUWldCkqvkNHbgHdMKmMC9wAA8FhEmebrW8FSz8wVAouV-Vwgq5cJhHliwL0cGztWcck2jXRKvPplODsXCYnZ-pF8q768qrX--6E8L-MX7PwPsTXYwLMSfx5tIYGUtozGYL-_xIciRYeFOVmZh2bfgHncvQbPEwJlrXGbqYYp9JDlC-49RSACilgyvrd9lb_35unGijr-0FqnPUGYrRDdd3C2t-wC-SwLfR-XTg-wph9UD6UqQhboUxOUpTaawp-etLN9sXnx43kyX5UdBS6B_pDWt4w3DZet9U9ZAYyA7iHOQ0b8F37Eq8azTRZWvcPmhX096NRWK874qQN4IYjYydRRmAbKDCfki7_aHz9b2HcS7FA5TfdBypiVzyCQlUM-mhrG3c0uPKp0Z1Zh-4Mm2s7ImskZ5E9tEIV90tyBfBn7j9nfPL95aberZt6YnnEnNGBZx8B1JgmDmojQ--7zdTu0yP1nLpsCQwId0HcVL7t63b4NlfFriPfRRWOdG14ger-132kQE7g6ZhvtBHQOcfXslMfyOYlQCBCEnqm7KhOM1wqWx7igPtYWEV4fJ3lIql9BnGZImHLfFyudNyNXrUObIcJQ97hzypd5ZY8hjd_68vBbHg6W0QozzA8', '17213-480');

DROP TABLE IF EXISTS `site_settings`;
CREATE TABLE `site_settings` (
  `id` int NOT NULL AUTO_INCREMENT,
  `smtp_host` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `smtp_port` int DEFAULT NULL,
  `smtp_user` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `smtp_pass` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `smtp_secure` tinyint(1) DEFAULT '0',
  `email_from` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `newsletter_smtp_host` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `newsletter_smtp_port` int DEFAULT NULL,
  `newsletter_smtp_user` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `newsletter_smtp_pass` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `newsletter_smtp_secure` tinyint(1) DEFAULT '0',
  `newsletter_email_from` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `mp_public_key` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `mp_access_token` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `orders_smtp_host` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `orders_smtp_port` int DEFAULT NULL,
  `orders_smtp_user` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `orders_smtp_pass` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `orders_smtp_secure` tinyint(1) DEFAULT '0',
  `orders_email_from` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `orders_notification_email` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `header_logo` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `header_background` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `nav_background` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `footer_logo` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `top_bar_items` text COLLATE utf8mb4_unicode_ci,
  `nav_items` text COLLATE utf8mb4_unicode_ci,
  `nav_hidden_ids` text COLLATE utf8mb4_unicode_ci,
  `header_frieze` text COLLATE utf8mb4_unicode_ci,
  `scrollbar` json DEFAULT NULL,
  `footer_background` json DEFAULT NULL,
  `footer_text_color` varchar(20) COLLATE utf8mb4_unicode_ci DEFAULT '#ffffff',
  `instagram_icon` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `tiktok_icon` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `youtube_icon` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `shopee_icon` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `mercadolivre_icon` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `amazon_icon` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `home_button_effects` text COLLATE utf8mb4_unicode_ci,
  `search_bar_style` text COLLATE utf8mb4_unicode_ci,
  `header_stars_effect` text COLLATE utf8mb4_unicode_ci,
  `main_background` json DEFAULT NULL,
  `titles_style` json DEFAULT NULL,
  `theme_colors` json DEFAULT NULL,
  `site_name` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT 'BibiMix',
  `contact_email` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT 'contato@bibimix.com.br',
  `google_oauth_enabled` tinyint(1) NOT NULL DEFAULT '1',
  `google_client_id` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `google_support_email` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `google_allowed_domain` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `maintenance_enabled` tinyint(1) NOT NULL DEFAULT '0',
  `maintenance_title` varchar(180) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `maintenance_message` text COLLATE utf8mb4_unicode_ci,
  `maintenance_estimated_end` datetime DEFAULT NULL,
  `maintenance_show_contact` tinyint(1) NOT NULL DEFAULT '1',
  `maintenance_contact_email` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `maintenance_contact_phone` varchar(60) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `maintenance_cta_label` varchar(120) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `maintenance_cta_url` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `maintenance_schedule_enabled` tinyint(1) NOT NULL DEFAULT '0',
  `maintenance_window_start` datetime DEFAULT NULL,
  `maintenance_window_end` datetime DEFAULT NULL,
  `maintenance_ip_whitelist` text COLLATE utf8mb4_unicode_ci,
  `instagram_url` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `tiktok_url` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `youtube_url` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `shopee_url` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `mercadolivre_url` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `amazon_url` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `category_showcases` text COLLATE utf8mb4_unicode_ci,
  `home_loose_cards_enabled` tinyint(1) NOT NULL DEFAULT '1',
  `browser_tab_text` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `product_add_button_mode` varchar(20) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
INSERT INTO `site_settings` (`id`, `smtp_host`, `smtp_port`, `smtp_user`, `smtp_pass`, `smtp_secure`, `email_from`, `created_at`, `updated_at`, `newsletter_smtp_host`, `newsletter_smtp_port`, `newsletter_smtp_user`, `newsletter_smtp_pass`, `newsletter_smtp_secure`, `newsletter_email_from`, `mp_public_key`, `mp_access_token`, `orders_smtp_host`, `orders_smtp_port`, `orders_smtp_user`, `orders_smtp_pass`, `orders_smtp_secure`, `orders_email_from`, `orders_notification_email`, `header_logo`, `header_background`, `nav_background`, `footer_logo`, `top_bar_items`, `nav_items`, `nav_hidden_ids`, `header_frieze`, `scrollbar`, `footer_background`, `footer_text_color`, `instagram_icon`, `tiktok_icon`, `youtube_icon`, `shopee_icon`, `mercadolivre_icon`, `amazon_icon`, `home_button_effects`, `search_bar_style`, `header_stars_effect`, `main_background`, `titles_style`, `theme_colors`, `site_name`, `contact_email`, `google_oauth_enabled`, `google_client_id`, `google_support_email`, `google_allowed_domain`, `maintenance_enabled`, `maintenance_title`, `maintenance_message`, `maintenance_estimated_end`, `maintenance_show_contact`, `maintenance_contact_email`, `maintenance_contact_phone`, `maintenance_cta_label`, `maintenance_cta_url`, `maintenance_schedule_enabled`, `maintenance_window_start`, `maintenance_window_end`, `maintenance_ip_whitelist`, `instagram_url`, `tiktok_url`, `youtube_url`, `shopee_url`, `mercadolivre_url`, `amazon_url`, `category_showcases`, `home_loose_cards_enabled`, `browser_tab_text`, `product_add_button_mode`) VALUES (1, 'smtp.gmail.com', 587, 'contato142silva@gmail.com', 'lgiw zxki mxut djhk', 1, 'contato142silva@gmail.com', '2026-01-24 14:01:03', '2026-04-30 20:31:20', '', 587, '', 'Rg$142857', 0, '', 'TEST-facc1e53-ffd5-45de-bdb2-dcff8ecb95e4', 'TEST-8358997986141146-012821-cd28bb4ffe0964492534b8d22034773b-3139137634', '', 587, '', NULL, 0, '', '', '/uploads/visual/headerlogo-1777082075787-755327525.avif', '{"type":"gradient","solid":"#feecdb","gradientFrom":"#5f4202","gradientTo":"#898e6b","image":"/uploads/visual/headerbackground-1776826776585-260869205.webp","menuHeightPx":90}', '{"type":"gradient","solid":"#000000","gradientFrom":"#5f4202","gradientTo":"#898e6b","image":"","iconSize":38,"textSize":12,"heightPx":40,"contentMode":"text_only"}', '', '{"enabled":true,"items":[],"background":{"type":"avif","solid":"#dc2626","gradientFrom":"#dc2626","gradientTo":"#f97316","backgroundFit":"contain","backgroundScale":100,"scaleByViewport":false,"scaleViewportBreakpoint":1023,"image":"/uploads/visual/topbar-background-1776913864585-684828197.avif","mobileImage":"/uploads/visual/topbar-background-mobile-1776994335498-574435754.avif","mobileBreakpoint":600,"slides":[],"slideInterval":3,"showWhenEmpty":true},"textColor":"#ffffff","textStyle":{"fontFamily":"\\"DM Sans\\", sans-serif","fontSize":30,"color":"#ffffff","fontWeight":700,"italic":false,"uppercase":true},"speed":52,"heightPx":50,"itemSizePx":30}', '[{"icon":"/uploads/visual/nav-icon-1776806785848-762872364.webp","label":"BRINQUEDOS","id":"1"},{"icon":"/uploads/visual/nav-icon-1776826369387-646205605.webp","label":"EDUCACIONAL","id":"5"},{"icon":"","label":"ELETRÃ”NICOS","id":"4"},{"icon":"","label":"PROMOÃ‡Ã•ES","id":"6"},{"icon":"","label":"ROUPAS","id":"2"},{"icon":"","label":"JORGE ARMANI","id":"7"}]', '[]', '{"enabled":false,"type":"gradient","solid":"#d97706","gradientFrom":"#f7f7f7","gradientTo":"#000000","height":3}', NULL, NULL, '#ffffff', '/uploads/visual/instagramicon-1776548619032-456813755.webp', '/uploads/visual/tiktokicon-1776548613400-672456095.webp', '/uploads/visual/youtubeicon-1776548608230-366068542.webp', '/uploads/visual/shopeeicon-1776548623413-549092928.webp', '/uploads/visual/mercadolivreicon-1776548627240-188869212.webp', '/uploads/visual/amazonicon-1776548633215-833830048.webp', '{"variant":"soft","shimmerColor":"#fcfcfc","borderColor":"#8e5c06","glowColor":"#f0a338","disableBorder":false,"intensity":70,"addIcon":"custom","addIconUrl":"/uploads/visual/add-button-icon-1776815546978-957931444.webp","addIconSize":25,"cartIcon":"custom","cartIconUrl":"/uploads/visual/cart-button-icon-1776815539603-322047758.webp","cartIconSize":36,"cartLabel":"Minha Sacola","cartPanelTitle":"Sacola de Compras","cartClearButtonLabel":"Esvaziar Sacola","cartEmptyTitle":"Sua sacola estÃ¡ vazia","cartEmptyMessage":"VocÃª ainda nÃ£o adicionou nenhum produto Ã  sacola :(","cartEmptyCtaLabel":"Continuar Comprando","cartEmptyIconUrl":"/uploads/visual/cart-empty-icon-1777085332018-925499304.webp","transparentHeaderOverCarousel":true,"transparentHeaderOpacity":24,"transparentSearchOpacity":45,"transparentHeaderBlur":0,"heroCarouselControlsOffsetY":76}', '{"variant":"classic","backgroundColor":"#ffffff","borderColor":"#e5e7eb","borderWidth":1,"radius":999,"textColor":"#4b5563","placeholderColor":"#9ca3af","placeholderText":"Encontre aqui um mundo de beleza","shadowStrength":20,"glowColor":"#f59e0b","glowStrength":50,"hoverScale":1.01,"focusScale":1,"focusRingColor":"#a855f7","focusRingWidth":2,"buttonFrom":"#502626","buttonTo":"#b3886f","buttonIconColor":"#ffffff","buttonBorderColor":"#ff0000","buttonBorderAlpha":0.5,"buttonHoverScale":1.05,"buttonActiveScale":0.98,"buttonShimmer":true}', '{"enabled":false,"opacity":20,"animationSpeed":"normal","image":"https://www.transparenttextures.com/patterns/stardust.png"}', NULL, NULL, NULL, 'Bela Amori', 'contato@belamori.com.br', 1, '142121947006-jad2dhvk8pgm7n5qh53sotr5js81vvfn.apps.googleusercontent.com', '', '', 0, 'Estamos em manutenÃ§Ã£o', 'Estamos realizando melhorias para oferecer uma experiÃªncia melhor. Tente novamente em alguns instantes.', NULL, 1, '', '', '', '', 0, NULL, NULL, NULL, '', '', '', '', '', '', '[{"id":"showcase-1777420493671-734535","active":true,"name":"vitrine ricardo","productIds":[],"bannerImage":"","bannerAlt":"","bannerHeight":320,"bannerGapToCards":16,"matchBannerHeightToCards":false,"showBannerOnHome":true,"showProductsOnHome":true,"titleImage":"","titleImageAlt":"","bannerLayout":"top","showTitleWithBanner":false,"brandCarousel":{"enabled":false,"displayMode":"marquee","scrollDuration":40,"logoHeight":56,"logoGap":12,"slides":[]},"roundImageLinks":{"enabled":true,"imageSize":240,"labelSize":15,"displayShape":"rectangle","fitImageToCircle":true,"rectangleWidth":150,"rectangleHeight":300,"showLabel":true,"previewOnScrollEnabled":true,"previewMuted":true,"previewStartSeconds":0,"previewDurationSeconds":3,"items":[{"id":"round-option-1777422789122-152630","image":"","video":"","youtubeUrl":"https://www.youtube.com/shorts/1gySIYvr8MM","alt":"","label":"OPÃ‡ÃƒO3","productIds":["14","12","11","10","9","8"]},{"id":"round-option-1777510877170-211736","image":"","video":"/uploads/visual/category-showcase-round-video-1777510882272-896055254.mp4","youtubeUrl":"","alt":"","label":"","productIds":["14","11","9"]}]},"titleStyle":{"fontFamily":"\\"DM Sans\\", sans-serif","fontSize":36,"color":"#6b21a8","fontWeight":700,"italic":false,"letterSpacing":0,"uppercase":true,"align":"center","spacingAboveTitle":0,"spacingToBanner":8,"spacingToCards":16},"insertAfter":8,"productsPerView":4,"order":0},{"id":"showcase-1777253826509-228517","active":true,"name":"vitrini 3","productIds":["14","12","11","10","9","8"],"bannerImage":"/uploads/visual/category-showcase-1777333518801-562723520.avif","bannerAlt":"","bannerHeight":320,"bannerGapToCards":16,"matchBannerHeightToCards":false,"showBannerOnHome":true,"showProductsOnHome":true,"titleImage":"","titleImageAlt":"","bannerLayout":"top","showTitleWithBanner":false,"brandCarousel":{"enabled":false,"displayMode":"marquee","scrollDuration":40,"logoHeight":56,"logoGap":12,"slides":[{"id":"brand-slide-1777253852971-657687","image":"/uploads/visual/category-showcase-brand-1777253859914-173587113.avif","alt":"","label":"","productIds":[]}]},"roundImageLinks":{"enabled":false,"imageSize":100,"labelSize":11,"displayShape":"circle","fitImageToCircle":true,"rectangleWidth":180,"rectangleHeight":260,"showLabel":true,"previewOnScrollEnabled":true,"previewMuted":true,"previewStartSeconds":0,"previewDurationSeconds":3,"items":[]},"titleStyle":{"fontFamily":"\\"DM Sans\\", sans-serif","fontSize":36,"color":"#6b21a8","fontWeight":700,"italic":false,"letterSpacing":0,"uppercase":true,"align":"center","spacingAboveTitle":0,"spacingToBanner":8,"spacingToCards":16},"insertAfter":8,"productsPerView":4,"order":2},{"id":"showcase-1777253620545-661176","active":true,"name":"Vitrini 2","productIds":["12","11","10","9","8"],"bannerImage":"/uploads/visual/category-showcase-1777253696134-800070706.avif","bannerAlt":"","bannerHeight":320,"bannerGapToCards":16,"matchBannerHeightToCards":true,"showBannerOnHome":true,"showProductsOnHome":true,"titleImage":"","titleImageAlt":"","bannerLayout":"side","showTitleWithBanner":false,"brandCarousel":{"enabled":false,"displayMode":"marquee","scrollDuration":40,"logoHeight":56,"logoGap":12,"slides":[]},"roundImageLinks":{"enabled":false,"imageSize":100,"labelSize":11,"displayShape":"circle","fitImageToCircle":true,"rectangleWidth":180,"rectangleHeight":260,"showLabel":true,"previewOnScrollEnabled":true,"previewMuted":true,"previewStartSeconds":0,"previewDurationSeconds":3,"items":[]},"titleStyle":{"fontFamily":"\\"DM Sans\\", sans-serif","fontSize":36,"color":"#6b21a8","fontWeight":700,"italic":false,"letterSpacing":0,"uppercase":true,"align":"center","spacingAboveTitle":0,"spacingToBanner":8,"spacingToCards":16},"insertAfter":8,"productsPerView":4,"order":1},{"id":"showcase-1777085767156-78551","active":true,"name":"Eudora","productIds":["12","11","10","9","8"],"bannerImage":"/uploads/visual/category-showcase-1777085966857-868616571.avif","bannerAlt":"","bannerHeight":320,"bannerGapToCards":6,"matchBannerHeightToCards":true,"showBannerOnHome":true,"showProductsOnHome":true,"titleImage":"","titleImageAlt":"","bannerLayout":"side","showTitleWithBanner":false,"brandCarousel":{"enabled":false,"displayMode":"marquee","scrollDuration":40,"logoHeight":56,"logoGap":12,"slides":[{"id":"brand-slide-1777085808827-522054","image":"/uploads/visual/category-showcase-brand-1777085860968-851354886.avif","alt":"","label":"","productIds":[]}]},"roundImageLinks":{"enabled":false,"imageSize":100,"labelSize":11,"displayShape":"circle","fitImageToCircle":true,"rectangleWidth":180,"rectangleHeight":260,"showLabel":true,"previewOnScrollEnabled":true,"previewMuted":true,"previewStartSeconds":0,"previewDurationSeconds":3,"items":[]},"titleStyle":{"fontFamily":"\\"DM Sans\\", sans-serif","fontSize":36,"color":"#6b21a8","fontWeight":700,"italic":false,"letterSpacing":0,"uppercase":true,"align":"center","spacingAboveTitle":0,"spacingToBanner":8,"spacingToCards":16},"insertAfter":1,"productsPerView":4,"order":3}]', 0, 'Bela Amori | Loja Online de CosmÃ©ticos e Beleza', 'icon_only');

DROP TABLE IF EXISTS `user_sessions`;
CREATE TABLE `user_sessions` (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_id` int NOT NULL,
  `session_token` varchar(255) NOT NULL,
  `device_type` varchar(50) DEFAULT NULL,
  `browser` varchar(100) DEFAULT NULL,
  `os` varchar(100) DEFAULT NULL,
  `ip_address` varchar(45) DEFAULT NULL,
  `last_active` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `user_id` (`user_id`),
  CONSTRAINT `user_sessions_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=41 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
INSERT INTO `user_sessions` (`id`, `user_id`, `session_token`, `device_type`, `browser`, `os`, `ip_address`, `last_active`, `created_at`) VALUES (20, 8, '64650e40-9ac0-4d7d-90bc-c1182ac1c551', 'Desktop', 'Electron 37.6.1', 'Windows 10', '::1', '2026-01-25 02:11:39', '2026-01-25 02:11:39');
INSERT INTO `user_sessions` (`id`, `user_id`, `session_token`, `device_type`, `browser`, `os`, `ip_address`, `last_active`, `created_at`) VALUES (21, 8, '07d94c39-624d-49e4-8fc6-288b57bf727c', 'Desktop', 'Electron 37.6.1', 'Windows 10', '::1', '2026-01-25 02:19:33', '2026-01-25 02:19:33');
INSERT INTO `user_sessions` (`id`, `user_id`, `session_token`, `device_type`, `browser`, `os`, `ip_address`, `last_active`, `created_at`) VALUES (22, 8, '7c1d2def-2cda-46a7-9b5b-4b06ad5b2841', 'Desktop', 'Electron 37.6.1', 'Windows 10', '::1', '2026-01-25 02:21:25', '2026-01-25 02:21:25');
INSERT INTO `user_sessions` (`id`, `user_id`, `session_token`, `device_type`, `browser`, `os`, `ip_address`, `last_active`, `created_at`) VALUES (23, 8, 'ccf8ca5d-19f4-483b-9063-2364dd350897', 'Desktop', 'Chrome 144.0.0.0', 'Windows 10', '::1', '2026-01-25 02:47:25', '2026-01-25 02:47:25');
INSERT INTO `user_sessions` (`id`, `user_id`, `session_token`, `device_type`, `browser`, `os`, `ip_address`, `last_active`, `created_at`) VALUES (24, 8, 'd808a374-4dd6-4f9c-a360-97bd879c82ea', 'Desktop', 'Electron 37.6.1', 'Windows 10', '::1', '2026-01-26 21:12:01', '2026-01-26 21:12:01');
INSERT INTO `user_sessions` (`id`, `user_id`, `session_token`, `device_type`, `browser`, `os`, `ip_address`, `last_active`, `created_at`) VALUES (26, 8, '59807a98-bb6d-416c-9f3d-ed95033bc633', 'Desktop', 'Electron 39.2.7', 'Windows 10', '::1', '2026-01-31 10:26:26', '2026-01-31 10:26:26');
INSERT INTO `user_sessions` (`id`, `user_id`, `session_token`, `device_type`, `browser`, `os`, `ip_address`, `last_active`, `created_at`) VALUES (27, 8, '9478bca1-43ad-434b-99fe-659ed1cc8743', 'Desktop', 'Electron 39.2.7', 'Windows 10', '::1', '2026-01-31 11:55:03', '2026-01-31 11:55:03');
INSERT INTO `user_sessions` (`id`, `user_id`, `session_token`, `device_type`, `browser`, `os`, `ip_address`, `last_active`, `created_at`) VALUES (28, 8, 'e3a2f222-7ecb-4982-bda4-8c6cdaeb836b', 'Desktop', 'Electron 39.2.7', 'Windows 10', '::1', '2026-01-31 21:25:14', '2026-01-31 21:25:14');
INSERT INTO `user_sessions` (`id`, `user_id`, `session_token`, `device_type`, `browser`, `os`, `ip_address`, `last_active`, `created_at`) VALUES (29, 8, 'b6343b06-b373-4e3f-b057-455ddae356bc', 'Desktop', 'Electron 39.2.7', 'Windows 10', '::1', '2026-02-01 19:58:19', '2026-02-01 19:58:19');
INSERT INTO `user_sessions` (`id`, `user_id`, `session_token`, `device_type`, `browser`, `os`, `ip_address`, `last_active`, `created_at`) VALUES (30, 8, '71fb3545-20dc-4d54-a66a-09d6f2294cff', 'Desktop', 'Chrome 144.0.0.0', 'Windows 10', '::1', '2026-02-01 20:11:59', '2026-02-01 20:11:59');
INSERT INTO `user_sessions` (`id`, `user_id`, `session_token`, `device_type`, `browser`, `os`, `ip_address`, `last_active`, `created_at`) VALUES (32, 10, '69e59631-e062-4686-bfa2-eb5273d78bed', 'Desktop', 'Electron 39.2.7', 'Windows 10', '::1', '2026-02-18 23:59:56', '2026-02-18 23:59:56');
INSERT INTO `user_sessions` (`id`, `user_id`, `session_token`, `device_type`, `browser`, `os`, `ip_address`, `last_active`, `created_at`) VALUES (33, 10, '9088be02-4048-4b22-bbd4-859b42921717', 'Desktop', 'Chrome 145.0.0.0', 'Windows 10', '::1', '2026-02-27 01:22:35', '2026-02-27 01:22:35');
INSERT INTO `user_sessions` (`id`, `user_id`, `session_token`, `device_type`, `browser`, `os`, `ip_address`, `last_active`, `created_at`) VALUES (34, 10, '2fc4e386-ac23-4bc8-9dd7-174f0d2ed767', 'Desktop', 'Electron 39.2.7', 'Windows 10', '::1', '2026-03-02 00:37:08', '2026-03-02 00:37:08');
INSERT INTO `user_sessions` (`id`, `user_id`, `session_token`, `device_type`, `browser`, `os`, `ip_address`, `last_active`, `created_at`) VALUES (35, 10, 'b1afb9f0-9155-4a2d-8fc5-5667aedf31e0', 'Desktop', 'Chrome 145.0.0.0', 'Windows 10', '::1', '2026-03-07 01:31:52', '2026-03-07 01:31:52');
INSERT INTO `user_sessions` (`id`, `user_id`, `session_token`, `device_type`, `browser`, `os`, `ip_address`, `last_active`, `created_at`) VALUES (36, 10, 'ee9e9664-f7dc-4a5f-ba21-9fa19ad01755', 'Desktop', 'Electron 39.2.7', 'Windows 10', '::1', '2026-03-15 01:26:18', '2026-03-15 01:26:18');
INSERT INTO `user_sessions` (`id`, `user_id`, `session_token`, `device_type`, `browser`, `os`, `ip_address`, `last_active`, `created_at`) VALUES (37, 10, '4a57aca0-d87d-438b-b6ea-daa72e3dbce2', 'mobile', 'Mobile Chrome 146.0.0.0', 'Android 10', '::1', '2026-03-20 00:17:15', '2026-03-20 00:17:15');
INSERT INTO `user_sessions` (`id`, `user_id`, `session_token`, `device_type`, `browser`, `os`, `ip_address`, `last_active`, `created_at`) VALUES (38, 8, '8a9c63b3-e734-44eb-9583-81e70e59e376', 'Desktop', 'Electron 39.2.7', 'Windows 10', '::1', '2026-03-21 02:03:56', '2026-03-21 02:03:56');
INSERT INTO `user_sessions` (`id`, `user_id`, `session_token`, `device_type`, `browser`, `os`, `ip_address`, `last_active`, `created_at`) VALUES (40, 12, '3ecf8a63-fe21-4a24-bf58-09d340ca401a', 'Desktop', 'Chrome 147.0.0.0', 'Windows 10', '::1', '2026-04-18 21:08:59', '2026-04-18 21:08:59');

DROP TABLE IF EXISTS `user_wallets`;
CREATE TABLE `user_wallets` (
  `user_id` int NOT NULL,
  `balance_available` decimal(10,2) DEFAULT '0.00',
  `balance_pending` decimal(10,2) DEFAULT '0.00',
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`user_id`),
  CONSTRAINT `user_wallets_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
INSERT INTO `user_wallets` (`user_id`, `balance_available`, `balance_pending`, `updated_at`) VALUES (8, '0.00', '0.00', '2026-02-01 19:44:15');
INSERT INTO `user_wallets` (`user_id`, `balance_available`, `balance_pending`, `updated_at`) VALUES (10, '0.00', '0.00', '2026-02-15 23:46:15');

DROP TABLE IF EXISTS `users`;
CREATE TABLE `users` (
  `id` int NOT NULL AUTO_INCREMENT,
  `first_name` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `last_name` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `email` varchar(150) COLLATE utf8mb4_unicode_ci NOT NULL,
  `password_hash` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `cpf` char(11) COLLATE utf8mb4_unicode_ci NOT NULL,
  `gender` enum('masculino','feminino','outro','nao_informar') COLLATE utf8mb4_unicode_ci DEFAULT 'nao_informar',
  `birth_date` date DEFAULT NULL,
  `phone` varchar(20) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `newsletter_optin` tinyint(1) DEFAULT '0',
  `is_active` tinyint(1) DEFAULT '1',
  `is_verified` tinyint(1) DEFAULT '0',
  `verification_token` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `verification_token_expires` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `verification_code` varchar(10) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `verification_code_expires_at` timestamp NULL DEFAULT NULL,
  `is_admin` tinyint(1) DEFAULT '0',
  `pending_change_type` varchar(20) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `pending_change_value` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `email` (`email`),
  UNIQUE KEY `cpf` (`cpf`)
) ENGINE=InnoDB AUTO_INCREMENT=13 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
INSERT INTO `users` (`id`, `first_name`, `last_name`, `email`, `password_hash`, `cpf`, `gender`, `birth_date`, `phone`, `newsletter_optin`, `is_active`, `is_verified`, `verification_token`, `verification_token_expires`, `created_at`, `updated_at`, `verification_code`, `verification_code_expires_at`, `is_admin`, `pending_change_type`, `pending_change_value`) VALUES (8, 'Ricardo', 'Gomes da Silva', 'rg142silva@gmail.com', '$2b$10$WrMFBjemTuU7aNN9QeYPKecB8W7h51rXs32n6U31.vyysKTmZ6IV6', '35277938877', 'masculino', '1988-02-15 03:00:00', '14996043968', 1, 1, 1, NULL, NULL, '2026-01-25 02:11:39', '2026-02-11 00:58:41', '591016', '2026-01-25 02:28:10', 0, NULL, NULL);
INSERT INTO `users` (`id`, `first_name`, `last_name`, `email`, `password_hash`, `cpf`, `gender`, `birth_date`, `phone`, `newsletter_optin`, `is_active`, `is_verified`, `verification_token`, `verification_token_expires`, `created_at`, `updated_at`, `verification_code`, `verification_code_expires_at`, `is_admin`, `pending_change_type`, `pending_change_value`) VALUES (10, 'Ricardo', 'Gomes', 'rg142silva2@gmail.com', '$2b$10$dRRHdRRka5oqcIBxAS4QAOHWd89AFGVsSFAfgL7h6yOjajIzq.G5a', '35277938878', 'masculino', '1988-02-15 03:00:00', '14996043969', 0, 1, 1, NULL, NULL, '2026-02-15 23:46:15', '2026-03-20 00:16:58', NULL, NULL, 0, NULL, NULL);
INSERT INTO `users` (`id`, `first_name`, `last_name`, `email`, `password_hash`, `cpf`, `gender`, `birth_date`, `phone`, `newsletter_optin`, `is_active`, `is_verified`, `verification_token`, `verification_token_expires`, `created_at`, `updated_at`, `verification_code`, `verification_code_expires_at`, `is_admin`, `pending_change_type`, `pending_change_value`) VALUES (11, '&lt;script&gt;alert(&#x27;hack&#x27;)&lt;&#x2F;script&gt;', 'Silva', 'seguranca@teste.com', '$2b$10$TsOMZpsaKBhxoId1hugTleLl4irjcSj3evWO2vVsOw1IBlgM58.rK', '12345678901', 'masculino', '1990-01-01 02:00:00', '14999999999', 0, 1, 0, '1a6cee13725b63eec4397a6c7ebb36e39e3af35eb7b69f799fed6b63a68bd9ea', '2026-04-19 03:46:05', '2026-04-18 03:46:05', '2026-04-18 03:46:05', NULL, NULL, 0, NULL, NULL);
INSERT INTO `users` (`id`, `first_name`, `last_name`, `email`, `password_hash`, `cpf`, `gender`, `birth_date`, `phone`, `newsletter_optin`, `is_active`, `is_verified`, `verification_token`, `verification_token_expires`, `created_at`, `updated_at`, `verification_code`, `verification_code_expires_at`, `is_admin`, `pending_change_type`, `pending_change_value`) VALUES (12, 'Belamori', '', 'belamorisite@gmail.com', '$2b$10$Cbypc3WLZku8RyS0wyHm3.cG9SAsMsDA3F4QJkWQd.841DVhbOEZ2', '00000000000', 'nao_informar', NULL, NULL, 0, 1, 1, NULL, NULL, '2026-04-18 21:08:59', '2026-04-18 21:08:59', NULL, NULL, 0, NULL, NULL);

DROP TABLE IF EXISTS `wallet_transactions`;
CREATE TABLE `wallet_transactions` (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_id` int NOT NULL,
  `order_id` int DEFAULT NULL,
  `type` enum('CREDIT','DEBIT','EXPIRE') NOT NULL,
  `origin` varchar(50) DEFAULT 'CASHBACK',
  `amount` decimal(10,2) NOT NULL,
  `status` enum('PENDING','AVAILABLE','USED','EXPIRED') NOT NULL,
  `expires_at` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `user_id` (`user_id`),
  KEY `order_id` (`order_id`),
  CONSTRAINT `wallet_transactions_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  CONSTRAINT `wallet_transactions_ibfk_2` FOREIGN KEY (`order_id`) REFERENCES `orders` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

DROP TABLE IF EXISTS `wishlists`;
CREATE TABLE `wishlists` (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_id` int NOT NULL,
  `product_id` int NOT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `unique_wishlist` (`user_id`,`product_id`),
  KEY `product_id` (`product_id`),
  CONSTRAINT `wishlists_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  CONSTRAINT `wishlists_ibfk_2` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=11 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
INSERT INTO `wishlists` (`id`, `user_id`, `product_id`, `created_at`) VALUES (8, 10, 12, '2026-02-19 00:00:18');
INSERT INTO `wishlists` (`id`, `user_id`, `product_id`, `created_at`) VALUES (9, 10, 8, '2026-03-01 00:58:31');
INSERT INTO `wishlists` (`id`, `user_id`, `product_id`, `created_at`) VALUES (10, 10, 9, '2026-03-17 02:15:48');

SET FOREIGN_KEY_CHECKS=1;





