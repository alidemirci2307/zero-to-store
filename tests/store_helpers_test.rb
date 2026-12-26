# Store text and screenshot validation (fastlane-store-helpers.rb.template): limits, policy words, sets.
#   ruby tests/store_helpers_test.rb
require "minitest/autorun"
require "tmpdir"
load File.expand_path("../skills/zero-to-store/assets/templates/fastlane-store-helpers.rb.template", __dir__)

class StoreHelpersTest < Minitest::Test
  LOCALES = { "en" => { android: "en-US", ios: "en-US" }, "tr" => { android: "tr-TR", ios: "tr" } }.freeze

  def setup
    @root = Dir.mktmpdir("zts ğ ")
    @cfg = { root: @root, locales: LOCALES, default_lang: "en" }
    put "fastlane/metadata/ios/copyright.txt", "2026 Demo"
    put "fastlane/metadata/ios/primary_category.txt", "FOOD_AND_DRINK"
    LOCALES.each_value do |l|
      { "name" => "Planner", "subtitle" => "Weekly meals", "keywords" => "recipe,grocery", "description" => "d", "privacy_url" => "https://e.com/p", "support_url" => "https://e.com/s" }
        .each { |k, v| ios l[:ios], k, v }
      { "title" => "Planner", "short_description" => "Plan your week", "full_description" => "d" }.each { |k, v| android l[:android], k, v }
      shots l[:ios], "ios69", 4
      shots l[:ios], "ios63", 4
      4.times { |i| put "fastlane/metadata/android/#{l[:android]}/images/phoneScreenshots/0#{i}.jpg", "x" }
      %w[icon featureGraphic].each { |n| put "fastlane/metadata/android/#{l[:android]}/images/#{n}.png", "x" }
    end
  end

  def teardown = FileUtils.rm_rf(@root)
  def put(path, text) = File.join(@root, path).then { |f| FileUtils.mkdir_p(File.dirname(f)); File.write(f, text) }
  def ios(locale, field, text) = put("fastlane/metadata/ios/#{locale}/#{field}.txt", text)
  def android(locale, field, text) = put("fastlane/metadata/android/#{locale}/#{field}.txt", text)
  def shots(locale, set, count) = count.times { |i| put(format("fastlane/screenshots/%s/%02d_%s.jpg", locale, i + 1, set), "x") }
  def errors(strict: true, platform: "all") = StoreHelpers.metadata_report(@cfg, strict: strict, platform: platform)[0]
  def warnings = StoreHelpers.metadata_report(@cfg, strict: true)[1]

  def test_complete_metadata_has_no_errors = assert_empty(errors)

  def test_each_device_size_is_its_own_screenshot_set
    shots "tr", "ipad13", 5 # 4 + 4 + 5 = 13 files in one folder, every set within 3..10
    assert_empty errors
    shots "en-US", "ipad13", 2
    assert_equal ["ios/en-US: 2 screenshots for ipad13 (must be 3..10)"], errors
    shots "tr", "ios69", 11
    assert_includes errors, "ios/tr: 11 screenshots for ios69 (must be 3..10)"
  end

  def test_missing_screenshots_block_production_but_not_a_test_build
    FileUtils.rm_rf File.join(@root, "fastlane/screenshots/tr")
    assert_equal ["ios/tr: no screenshots"], errors
    assert_empty errors(strict: false)
  end

  def test_text_limits_at_and_above_the_maximum
    ios "tr", "name", "ş" * 30
    android "tr-TR", "short_description", "ğ" * 80
    assert_empty errors
    ios "tr", "name", "ş" * 31
    android "tr-TR", "short_description", "ğ" * 81
    assert_equal 2, errors.size, errors.inspect
  end

  def test_apple_keywords_are_counted_in_bytes
    ios "tr", "keywords", "k" * 100
    assert_empty errors
    ["k" * 101, "ş" * 51, "家" * 34, "م" * 51, "क" * 34].each { |k| ios "tr", "keywords", k; assert_match(%r{keywords \d+/100 bytes}, errors.join, k) }
    ["ş" * 50, "家" * 33].each { |k| ios "tr", "keywords", k; assert_empty errors, k }
  end

  def test_keyword_separators_of_other_scripts_are_refused
    ["予算、支出", "予算，支出", "ميزانية،مصروف", "a;b"].each { |k| ios "en-US", "keywords", k; assert_match(/plain comma/, errors.join, k) }
    ios "en-US", "keywords", "予算,支出"
    assert_empty errors
  end

  def test_titles_in_scripts_without_upper_case_are_not_called_uppercase
    ["家計簿アプリ", "ميزانية الأسرة", "बजट योजना", "תקציב משפחתי", "가계부 플래너", "งบประมาณครอบครัว", "Бюджет семьи"].each { |t| android "en-US", "title", t; assert_empty errors, t }
    ["БЮДЖЕТ СЕМЬИ", "ΟΙΚΟΓΕΝΕΙΑ"].each { |t| android "en-US", "title", t; assert_match(/UPPERCASE/, errors.join, t) }
  end

  def test_promotional_words_in_each_language
    hit = { "es-MX" => "Mejor plan", "pt-BR" => "Plano grátis", "de-DE" => "Kostenlos planen", "fr-FR" => "Budget gratuit", "ja-JP" => "完全無料の家計簿", "ko-KR" => "무료가계부", "zh-CN" => "免费记账", "ar" => "ميزانية مجاني", "hi-IN" => "मुफ़्त बजट", "ru-RU" => "Бюджет бесплатно", "iw-IL" => "תקציב חינם", "th" => "งบฟรี", "ja" => "Best 家計簿" }
    hit.each { |loc, title| assert_equal 1, title_report(loc, title)[0].size, "#{loc}: #{title}" }
    { "de-DE" => "Bestandsliste", "es-MX" => "Mejorana y tomillo", "ja-JP" => "家計簿", "ko-KR" => "가계부", "fr-FR" => "Gratuité" }.each { |loc, title| assert_empty title_report(loc, title)[0], "#{loc}: #{title}" }
  end

  def test_a_language_without_a_word_list_is_not_silently_accepted
    assert_match(/no word list for "sw"/, title_report("sw", "Mpango wa bajeti")[1].join)
    refute_match(/no word list/, title_report("iw-IL", "תקציב")[1].join)
  end

  # Only the Android title of one locale: [errors, warnings]
  def title_report(locale, title)
    root = Dir.mktmpdir("zts")
    file = File.join(root, "fastlane/metadata/android", locale, "title.txt")
    FileUtils.mkdir_p(File.dirname(file)); File.write(file, title)
    StoreHelpers.metadata_report({ root: root, locales: { "x" => { android: locale, ios: "x" } }, default_lang: "x" }, strict: false, platform: "android")
  ensure
    FileUtils.rm_rf(root)
  end

  def test_an_android_only_app_needs_no_ios_texts
    FileUtils.rm_rf [File.join(@root, "fastlane/metadata/ios"), File.join(@root, "fastlane/screenshots")]
    assert_empty errors(platform: "android")
    refute_empty errors(platform: "ios")
    refute_empty errors
  end

  def test_empty_file_counts_as_missing
    ios "tr", "description", " \n"
    assert_includes errors, "ios/tr: description.txt missing"
  end

  def test_keyword_mistakes
    ios "en-US", "keywords", "recipe, grocery"
    assert_match(/space after a comma/, errors.join)
    ios "en-US", "keywords", "recipe,Recipe"
    assert_match(/duplicate keywords: recipe/, errors.join)
    ios "en-US", "keywords", "planner,app"
    assert_empty errors
    assert_equal 2, warnings.size
  end

  def test_play_title_policy
    ["Best Planner", "Planner #1", "Free Planner", "PLANNER APP", "Planner 🍎"].each { |t| android "en-US", "title", t; refute_empty errors, t }
    ["ÜCRETSİZ Plan", "En İyi Plan", "indirim takibi"].each { |t| android "tr-TR", "title", t; android "en-US", "title", "Planner"; refute_empty errors, t }
    android "tr-TR", "title", "Plan"
    ["Freedom Planner", "Bestseller Books", "Planner #10", "Topaz"].each { |t| android "en-US", "title", t; assert_empty errors, t }
  end

  def test_insecure_url
    ios "tr", "privacy_url", "http://e.com/p"
    assert_equal ["ios/tr: privacy_url must start with https://"], errors
  end

  def test_release_notes
    put "CHANGELOG.md", "## [Unreleased]\n### Added\n- Weekly plan\n\n## [1.0.0] - 2026-01-01\n- Old\n"
    e = assert_raises(RuntimeError) { StoreHelpers.release_notes(@cfg, "1.1.0", "Unreleased") }
    assert_match(%r{release_notes/1.1.0/tr.txt}, e.message)
    put "fastlane/release_notes/1.1.0/tr.txt", "ı" * 500
    notes = StoreHelpers.release_notes(@cfg, "1.1.0", "Unreleased")
    assert_equal ["• Weekly plan", 500], [notes["en"], notes["tr"].length]
    put "fastlane/release_notes/1.1.0/tr.txt", "ı" * 501
    assert_match(/exceeding 500/, assert_raises(RuntimeError) { StoreHelpers.release_notes(@cfg, "1.1.0", "Unreleased") }.message)
  end

  def test_build_flags_and_firebase_app_id
    refute_includes StoreHelpers.build_flags(@cfg, "ios"), "dart-define"
    put "env/prod.json", "{}"
    assert_equal "--release --obfuscate --split-debug-info=build/symbols/android --dart-define-from-file=env/prod.json", StoreHelpers.build_flags(@cfg, "android")
    assert_nil StoreHelpers.firebase_app_id(@cfg, "com.a") # no file
    client = ->(pkg, id) { { client_info: { mobilesdk_app_id: id, android_client_info: { package_name: pkg } } } }
    put "android/app/google-services.json", JSON.generate(client: [client["com.a.dev", "1:dev"], client["com.a", "1:prod"]])
    assert_equal "1:prod", StoreHelpers.firebase_app_id(@cfg, "com.a") # not the dev app, not the first one
    assert_nil StoreHelpers.firebase_app_id(@cfg, "com.b")
    put "android/app/google-services.json", "<html>"
    assert_nil StoreHelpers.firebase_app_id(@cfg, "com.a")
  end

  def test_pubspec_version
    put "pubspec.yaml", "name: x\nversion: 1.2.0+42\n"
    assert_equal ["1.2.0", 42], StoreHelpers.pubspec_version(@cfg)
    put "pubspec.yaml", "name: x\n"
    assert_raises(RuntimeError) { StoreHelpers.pubspec_version(@cfg) }
  end
end
