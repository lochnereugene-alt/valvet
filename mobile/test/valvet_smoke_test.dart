import 'package:flutter_test/flutter_test.dart';
import 'package:valvet/main.dart';

void main() {
  testWidgets('VALVET shows a safe setup screen when Supabase is not configured', (tester) async {
    await tester.pumpWidget(const ValvetApp());

    expect(find.text('VALVET'), findsOneWidget);
    expect(find.textContaining('not configured yet'), findsOneWidget);
  });
}
