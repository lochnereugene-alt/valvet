import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:valvet/main.dart';

void main() {
  testWidgets('VALVET age gate renders without overflow on a standard viewport', (tester) async {
    await tester.pumpWidget(const ValvetApp());

    expect(find.text('VALVET'), findsOneWidget);
    expect(find.text('Adults only (18+)'), findsOneWidget);
    expect(tester.takeException(), isNull);
  });

  testWidgets('VALVET age gate remains scrollable on a small viewport', (tester) async {
    tester.view.physicalSize = const Size(320, 568);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);

    await tester.pumpWidget(const ValvetApp());

    expect(find.text('Adults only (18+)'), findsOneWidget);
    expect(tester.takeException(), isNull);

    await tester.drag(find.byType(Scrollable).first, const Offset(0, -300));
    await tester.pumpAndSettle();

    expect(find.text('Age self-confirmation is not independent age verification.'), findsOneWidget);
    expect(tester.takeException(), isNull);
  });
}
