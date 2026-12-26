/// Compares versions as numbers: 1.10.0 is newer than 1.9.0 (RULES Section 4.4).
class AppVersion implements Comparable<AppVersion> {
  const AppVersion(this.major, this.minor, this.patch);

  /// Null when the text is not a version, so a broken setting never blocks anybody.
  static AppVersion? tryParse(String? text) {
    final match = RegExp(r'^(\d{1,6})\.(\d{1,6})\.(\d{1,6})(?:\+\d+)?$').firstMatch(text?.trim() ?? '');
    if (match == null) return null;
    return AppVersion(int.parse(match[1]!), int.parse(match[2]!), int.parse(match[3]!));
  }

  final int major;
  final int minor;
  final int patch;

  @override
  int compareTo(AppVersion other) {
    if (major != other.major) return major.compareTo(other.major);
    if (minor != other.minor) return minor.compareTo(other.minor);
    return patch.compareTo(other.patch);
  }
}

enum UpdateStatus { upToDate, updateAvailable, updateRequired }

UpdateStatus updateStatus({required String current, String? minimum, String? latest}) {
  final own = AppVersion.tryParse(current);
  if (own == null) return UpdateStatus.upToDate;
  bool olderThan(String? text) {
    final other = AppVersion.tryParse(text);
    return other != null && own.compareTo(other) < 0;
  }

  if (olderThan(minimum)) return UpdateStatus.updateRequired;
  return olderThan(latest) ? UpdateStatus.updateAvailable : UpdateStatus.upToDate;
}
