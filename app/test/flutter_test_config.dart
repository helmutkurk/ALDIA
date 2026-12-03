import 'dart:async';

import 'package:intl/date_symbol_data_local.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';

/// Loads Spanish date data before every test file, like main() does.
Future<void> testExecutable(FutureOr<void> Function() testMain) async {
  await initializeDateFormatting('es');
  final binding = TestWidgetsFlutterBinding.ensureInitialized();
  setUp(() {
    binding.platformDispatcher.localesTestValue = const [Locale('es', 'GT')];
    addTearDown(binding.platformDispatcher.clearLocalesTestValue);
  });
  await testMain();
}
