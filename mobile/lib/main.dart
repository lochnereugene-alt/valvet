import 'package:firebase_auth/firebase_auth.dart';
import 'package:firebase_core/firebase_core.dart';
import 'package:flutter/material.dart';
import 'firebase_options.dart';

const violet = Color(0xFF9B75FF);
const ink = Color(0xFF171321);
const surface = Color(0xFF211D2D);

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  if (ValvetFirebaseOptions.isConfigured) {
    await Firebase.initializeApp(options: ValvetFirebaseOptions.currentPlatform);
  }
  runApp(const ValvetApp());
}

class ValvetApp extends StatelessWidget {
  const ValvetApp({super.key});
  @override
  Widget build(BuildContext context) => MaterialApp(
    title: 'VALVET', debugShowCheckedModeBanner: false,
    theme: ThemeData(
      brightness: Brightness.dark, scaffoldBackgroundColor: ink,
      colorScheme: ColorScheme.fromSeed(seedColor: violet, brightness: Brightness.dark),
      useMaterial3: true,
      inputDecorationTheme: InputDecorationTheme(
        filled: true, fillColor: surface,
        border: OutlineInputBorder(borderRadius: BorderRadius.circular(14), borderSide: BorderSide.none),
      ),
    ),
    home: const AuthGate(),
  );
}

class AuthGate extends StatelessWidget {
  const AuthGate({super.key});
  @override
  Widget build(BuildContext context) {
    if (!ValvetFirebaseOptions.isConfigured) return const SetupScreen();
    return StreamBuilder<User?>(
      stream: FirebaseAuth.instance.authStateChanges(),
      builder: (context, snap) {
        if (snap.connectionState == ConnectionState.waiting) {
          return const Scaffold(body: Center(child: CircularProgressIndicator()));
        }
        return snap.data == null ? const AuthScreen() : const HomeScreen();
      },
    );
  }
}

class BrandMark extends StatelessWidget {
  const BrandMark({super.key});
  @override
  Widget build(BuildContext context) => const Text('VALVET',
    style: TextStyle(fontSize: 32, fontWeight: FontWeight.w900, letterSpacing: 5, color: violet));
}

class SetupScreen extends StatelessWidget {
  const SetupScreen({super.key});
  @override
  Widget build(BuildContext context) => const Scaffold(body: Center(
    child: Padding(padding: EdgeInsets.all(28), child: Column(mainAxisSize: MainAxisSize.min, children: [
      BrandMark(), SizedBox(height: 20),
      Text('Add the Firebase Android app configuration to enable sign-in.',
        textAlign: TextAlign.center, style: TextStyle(color: Colors.white70)),
    ]))));
}

class AuthScreen extends StatefulWidget {
  const AuthScreen({super.key});
  @override
  State<AuthScreen> createState() => _AuthScreenState();
}
class _AuthScreenState extends State<AuthScreen> {
  final email = TextEditingController(), password = TextEditingController(), name = TextEditingController();
  bool signup = false, adult = false, busy = false;
  String? error;
  Future<void> submit() async {
    if (busy) return;
    if (signup && !adult) { setState(() => error = 'You must confirm that you are 18 or older.'); return; }
    if (signup && password.text.length < 8) { setState(() => error = 'Password must be at least 8 characters.'); return; }
    setState(() { busy = true; error = null; });
    try {
      final auth = FirebaseAuth.instance;
      if (signup) {
        final credential = await auth.createUserWithEmailAndPassword(email: email.text.trim(), password: password.text);
        await credential.user?.updateDisplayName(name.text.trim());
        await credential.user?.sendEmailVerification();
      } else {
        await auth.signInWithEmailAndPassword(email: email.text.trim(), password: password.text);
      }
    } on FirebaseAuthException catch (e) {
      setState(() => error = e.message ?? 'Authentication failed.');
    } catch (_) {
      setState(() => error = 'Could not complete sign-in. Please try again.');
    } finally { if (mounted) setState(() => busy = false); }
  }
  @override
  void dispose() { email.dispose(); password.dispose(); name.dispose(); super.dispose(); }
  @override
  Widget build(BuildContext context) => Scaffold(body: SafeArea(child: Center(
    child: SingleChildScrollView(padding: const EdgeInsets.all(24),
      child: ConstrainedBox(constraints: const BoxConstraints(maxWidth: 440),
        child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
          const Center(child: BrandMark()), const SizedBox(height: 12),
          const Text('Your private AI space', textAlign: TextAlign.center, style: TextStyle(color: Colors.white70)),
          const SizedBox(height: 32),
          Text(signup ? 'Create your account' : 'Welcome back', style: const TextStyle(fontSize: 26, fontWeight: FontWeight.bold)),
          const SizedBox(height: 18),
          if (signup) ...[TextField(controller: name, decoration: const InputDecoration(labelText: 'Display name')), const SizedBox(height: 12)],
          TextField(controller: email, keyboardType: TextInputType.emailAddress, decoration: const InputDecoration(labelText: 'Email address')),
          const SizedBox(height: 12),
          TextField(controller: password, obscureText: true, decoration: const InputDecoration(labelText: 'Password')),
          if (signup) CheckboxListTile(contentPadding: EdgeInsets.zero, value: adult,
            onChanged: (v) => setState(() => adult = v ?? false),
            title: const Text('I confirm that I am 18 or older.')),
          if (error != null) Padding(padding: const EdgeInsets.symmetric(vertical: 12), child: Text(error!, style: const TextStyle(color: Colors.redAccent))),
          const SizedBox(height: 14),
          FilledButton(onPressed: busy ? null : submit, child: Text(busy ? 'Please wait…' : signup ? 'Create account' : 'Sign in')),
          TextButton(onPressed: busy ? null : () => setState(() { signup = !signup; error = null; }),
            child: Text(signup ? 'Already registered? Sign in' : 'New to VALVET? Create account')),
          const SizedBox(height: 18),
          const Text('18+ only · Fictional AI characters · No real people', textAlign: TextAlign.center,
            style: TextStyle(color: Colors.white54, fontSize: 12)),
        ]))))));
}

class HomeScreen extends StatefulWidget {
  const HomeScreen({super.key});
  @override
  State<HomeScreen> createState() => _HomeScreenState();
}
class _HomeScreenState extends State<HomeScreen> {
  int tab = 0;
  final names = ['Nova', 'Mila', 'Aria', 'Skye'];
  final descriptions = [
    'A thoughtful night owl who loves big ideas and little details.',
    'Quick wit, spontaneous energy, and a talent for making you smile.',
    'An artist at heart who sees a story in almost everything.',
    'Always planning the next adventure, real or imagined.',
  ];
  @override
  Widget build(BuildContext context) {
    final pages = [_discover(), _placeholder('Messages', 'Your conversations will appear here.'),
      _placeholder('Wallet', 'Coin purchases are not enabled yet. No payments can be made in this preview.'),
      _placeholder('Account', FirebaseAuth.instance.currentUser?.email ?? 'Your account.')];
    return Scaffold(
      appBar: AppBar(title: const BrandMark(), actions: [IconButton(
        onPressed: () => FirebaseAuth.instance.signOut(), icon: const Icon(Icons.logout), tooltip: 'Sign out')]),
      body: pages[tab],
      bottomNavigationBar: NavigationBar(selectedIndex: tab, onDestinationSelected: (v) => setState(() => tab = v),
        destinations: const [
          NavigationDestination(icon: Icon(Icons.explore_outlined), label: 'Discover'),
          NavigationDestination(icon: Icon(Icons.chat_bubble_outline), label: 'Messages'),
          NavigationDestination(icon: Icon(Icons.account_balance_wallet_outlined), label: 'Wallet'),
          NavigationDestination(icon: Icon(Icons.person_outline), label: 'Account'),
        ]),
    );
  }
  Widget _discover() => ListView(padding: const EdgeInsets.all(20), children: [
    const Text('Connection, on your terms.', style: TextStyle(fontSize: 30, fontWeight: FontWeight.w800)),
    const SizedBox(height: 8),
    const Text('Meet fictional AI companions. Every character is clearly labelled as AI.', style: TextStyle(color: Colors.white70)),
    const SizedBox(height: 24),
    for (var i = 0; i < names.length; i++) Card(color: surface, child: ListTile(
      contentPadding: const EdgeInsets.all(16),
      leading: CircleAvatar(backgroundColor: violet.withValues(alpha: .2), child: Text(names[i][0], style: const TextStyle(color: violet))),
      title: Text(names[i], style: const TextStyle(fontWeight: FontWeight.bold)),
      subtitle: Padding(padding: const EdgeInsets.only(top: 6), child: Text('${descriptions[i]}\nAI CHARACTER · FICTIONAL',
        style: const TextStyle(height: 1.5, color: Colors.white70))),
      trailing: const Icon(Icons.arrow_forward_ios, size: 16),
      onTap: () => showDialog<void>(context: context, builder: (context) => AlertDialog(
        title: Text(names[i]), content: const Text('Chat is preview-only. Live AI replies are not connected yet.'),
        actions: [TextButton(onPressed: () => Navigator.pop(context), child: const Text('Close'))])),
    )),
  ]);
  Widget _placeholder(String title, String message) => Center(child: Padding(padding: const EdgeInsets.all(28),
    child: Column(mainAxisSize: MainAxisSize.min, children: [
      Text(title, style: const TextStyle(fontSize: 28, fontWeight: FontWeight.bold)),
      const SizedBox(height: 12), Text(message, textAlign: TextAlign.center, style: const TextStyle(color: Colors.white70)),
    ])));
}
