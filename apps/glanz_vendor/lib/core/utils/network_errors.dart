import 'dart:async';

/// Returns a user-friendly error message for API/network failures.
/// Handles host lookup, socket, and timeout errors.
String userFriendlyNetworkMessage(Object e) {
  if (e is TimeoutException) {
    return 'Request timed out. Check your connection and try again.';
  }
  final s = e.toString().toLowerCase();
  if (s.contains('host lookup') ||
      s.contains('failed host lookup') ||
      s.contains('no address associated with hostname') ||
      s.contains('socketexception') ||
      s.contains('connection refused') ||
      s.contains('network is unreachable')) {
    return 'Cannot reach server. Check your internet connection.';
  }
  if (e is Exception) {
    final msg = e.toString().replaceFirst('Exception: ', '');
    return msg.isEmpty ? 'Something went wrong. Please try again.' : msg;
  }
  return 'Something went wrong. Please try again.';
}
