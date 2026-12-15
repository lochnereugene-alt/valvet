import 'package:flutter_test/flutter_test.dart';
import 'package:valvet/main.dart';

void main() {
  testWidgets('VALVET age gate renders', (tester) async {
    await tester.pumpWidget(const ValvetApp());
    expect(find.text('VALVET'), findsOneWidget);
    expect(find.text('Adults only (18+)'), findsOneWidget);
  });
}
