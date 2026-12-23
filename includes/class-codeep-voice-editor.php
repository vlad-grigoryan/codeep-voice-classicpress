<?php
/**
 * Панель в редакторе статьи.
 *
 * Вход, а не замена экрану «Voice». Смысл один: убрать шаг между установкой
 * плагина и первым созданным файлом. Главный риск проекта — не плохой отзыв,
 * а мёртвая установка: человек поставил и ничего не сделал, потому что
 * не заметил пункт в меню.
 *
 * Длинная работа и массовый прогон остаются на отдельном экране: редактор
 * для минут ожидания плохое место — автосохранение, случайный уход,
 * и вкладка нужна автору для работы.
 */

if (!defined('ABSPATH')) {
    exit;
}

class Codeep_Voice_Editor {

    public static function init() {
        add_action('enqueue_block_editor_assets', [__CLASS__, 'assets']);
        add_action('add_meta_boxes', [__CLASS__, 'meta_box'], 10, 2);
    }

    public static function assets() {
        if (!current_user_can('edit_posts')) {
            return;
        }

        $screen = function_exists('get_current_screen') ? get_current_screen() : null;
        if ($screen && !in_array($screen->post_type, ['post', 'page'], true)) {
            return;
        }

        // Обычный скрипт, а не модуль: движок он подтянет динамическим import()
        // уже внутри. Так панель не тянет за собой сборку — ни webpack, ни JSX.
        wp_enqueue_script(
            'codeep-voice-editor',
            CODEEP_VOICE_URL . 'assets/js/editor/panel.js',
            ['wp-plugins', 'wp-element', 'wp-components', 'wp-data', 'wp-i18n'],
            CODEEP_VOICE_VERSION,
            true
        );

        wp_add_inline_script('codeep-voice-editor', self::data_script(), 'before');
    }

    /** window.WPV для обоих редакторов. */
    private static function data_script() {
        return 'window.WPV = ' . wp_json_encode(Codeep_Voice_Admin::js_data([
            'root'      => esc_url_raw(rest_url()),
            'nonce'     => wp_create_nonce('wp_rest'),
            'plugin'    => CODEEP_VOICE_URL,
            'screen'    => admin_url('admin.php?page=' . Codeep_Voice_Admin::SLUG),
            'settings'  => Codeep_Voice_Settings::all(),
            'voices'    => Codeep_Voice_Settings::voices(),
            'i18n'      => array_merge(Codeep_Voice_Admin::strings(), self::strings()),
        ], 'editor')) . ';';
    }

    /**
     * Тот же вход в классическом редакторе: ClassicPress и Classic Editor.
     *
     * Блочного редактора в ClassicPress нет, и панель выше там не появляется
     * никогда. Пометка __back_compat_meta_box прячет блок там, где есть панель.
     */
    public static function meta_box($post_type, $post = null) {
        if (!in_array($post_type, ['post', 'page'], true) || !($post instanceof WP_Post)) {
            return;
        }
        // Без права загружать файлы готовый mp3 было бы некуда положить
        if (!current_user_can('edit_post', $post->ID) || !current_user_can('upload_files')) {
            return;
        }
        add_meta_box(
            'codeep-voice-box',
            __('Codeep Voice', 'codeep-voice-for-posts'),
            [__CLASS__, 'render_meta_box'],
            $post_type,
            'side',
            'default',
            ['__back_compat_meta_box' => true]
        );
    }

    public static function render_meta_box($post) {
        // Новая статья ещё не сохранена, озвучивать нечего
        if ($post->post_status === 'auto-draft') {
            echo '<p>' . esc_html__('Publish or save the post first, then voice it.', 'codeep-voice-for-posts') . '</p>';
            return;
        }

        // Подключаем здесь, а не на admin_enqueue_scripts: тогда скрипт
        // приезжает ровно туда, где блок действительно нарисован
        wp_enqueue_style('codeep-voice-admin', CODEEP_VOICE_URL . 'assets/css/admin.css', [], CODEEP_VOICE_VERSION);
        wp_enqueue_script('codeep-voice-classic', CODEEP_VOICE_URL . 'assets/js/editor/classic.js', [], CODEEP_VOICE_VERSION, true);
        wp_add_inline_script('codeep-voice-classic', self::data_script(), 'before');

        printf(
            '<div id="codeep-voice-classic" class="codeep-voice" data-post="%d"><p>%s</p></div>',
            (int) $post->ID,
            esc_html__('Loading…', 'codeep-voice-for-posts')
        );
    }

    /** Строки, которых нет на большом экране. */
    public static function strings() {
        return [
            'panelTitle'   => __('Voice', 'codeep-voice-for-posts'),
            'notSavedYet'  => __('Publish or save the post first, then voice it.', 'codeep-voice-for-posts'),
            'openScreen'   => __('Open the Voice screen', 'codeep-voice-for-posts'),
            'longerHere'   => __('This one is long. Voicing it on the Voice screen is safer, because the editor may reload under you.', 'codeep-voice-for-posts'),
            'listen'       => __('Listen', 'codeep-voice-for-posts'),
            'checkMachine' => __('checking your computer…', 'codeep-voice-for-posts'),
            'estimateButton' => __('How long will it take?', 'codeep-voice-for-posts'),
            /* translators: 1: current chunk, 2: total chunks */
            'chunkShort'   => __('chunk %1$s of %2$s', 'codeep-voice-for-posts'),
        ];
    }
}
