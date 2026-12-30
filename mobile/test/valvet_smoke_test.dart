import 'package:flutter_test/flutter_test.dart';
import 'package:valvet/main.dart';

void main() {

  test('DNS lookup failures get a clear connection message', () {
    final message = valvetRequestError(
      Exception("ClientException: SocketException: Failed host lookup: 'rgstwxiivigedgbhhhed.supabase.co'"),
      fallback: 'Generic error',
    );

    expect(message, contains('connection/DNS issue'));
    expect(message, contains('You do not need to change your phone settings'));
  });

  test('ordinary request failures keep their safe fallback message', () {
    expect(
      valvetRequestError(Exception('unexpected failure'), fallback: 'Please retry.'),
      'Please retry.',
    );
  });
  testWidgets('VALVET shows a safe setup screen when Supabase is not configured', (tester) async {
    await tester.pumpWidget(const ValvetApp());

    expect(find.text('VALVET'), findsOneWidget);
    expect(find.textContaining('not configured yet'), findsOneWidget);
  });
}
