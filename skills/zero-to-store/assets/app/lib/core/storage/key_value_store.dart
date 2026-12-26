/// Small settings and caches. Tokens and personal data belong in secure storage (RULES Section 20.2).
abstract interface class KeyValueStore {
  Future<String?> read(String key);
  Future<void> write(String key, String value);
}
