import 'package:flutter/material.dart';

void main() => runApp(const ValvetApp());

const plum = Color(0xFF211326);
const panel = Color(0xFF302039);
const pink = Color(0xFFE9A0C4);
const gold = Color(0xFFE7C58A);

class ValvetApp extends StatelessWidget {
  const ValvetApp({super.key});
  @override
  Widget build(BuildContext context) => MaterialApp(
    title: 'VALVET',
    debugShowCheckedModeBanner: false,
    theme: ThemeData(
      brightness: Brightness.dark,
      scaffoldBackgroundColor: plum,
      colorScheme: ColorScheme.fromSeed(seedColor: pink, brightness: Brightness.dark, surface: panel),
      useMaterial3: true,
    ),
    home: const AgeGate(),
  );
}

class AgeGate extends StatefulWidget {
  const AgeGate({super.key});
  @override
  State<AgeGate> createState() => _AgeGateState();
}
class _AgeGateState extends State<AgeGate> {
  bool accepted = false;
  @override
  Widget build(BuildContext context) => Scaffold(
    body: SafeArea(
      child: Center(
        child: ConstrainedBox(
          constraints: const BoxConstraints(maxWidth: 480),
          child: SingleChildScrollView(
            padding: const EdgeInsets.all(28),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                const Icon(Icons.favorite, color: pink, size: 58),
                const SizedBox(height: 16),
                const Text('VALVET', style: TextStyle(fontSize: 36, letterSpacing: 7, fontWeight: FontWeight.w700)),
                const SizedBox(height: 12),
                const Text('A world of fictional AI companions', textAlign: TextAlign.center, style: TextStyle(color: Colors.white70)),
                const SizedBox(height: 32),
                const Text('Adults only (18+)', style: TextStyle(fontSize: 22, color: gold, fontWeight: FontWeight.bold)),
                const SizedBox(height: 12),
                const Text('This prototype features fictional AI characters and text-only, non-graphic interactions. It is not a service for meeting real people.', textAlign: TextAlign.center),
                const SizedBox(height: 20),
                CheckboxListTile(
                  value: accepted,
                  onChanged: (v) => setState(() => accepted = v ?? false),
                  title: const Text('I confirm that I am 18 years or older.'),
                  controlAffinity: ListTileControlAffinity.leading,
                  contentPadding: EdgeInsets.zero,
                ),
                const SizedBox(height: 12),
                FilledButton(
                  onPressed: accepted ? () => Navigator.pushReplacement(context, MaterialPageRoute(builder: (_) => const HomeShell())) : null,
                  child: const SizedBox(width: double.infinity, child: Center(child: Text('Continue'))),
                ),
                const SizedBox(height: 12),
                const Text('Age self-confirmation is not independent age verification.', style: TextStyle(fontSize: 11, color: Colors.white54), textAlign: TextAlign.center),
              ],
            ),
          ),
        ),
      ),
    ),
  );
}

class Companion {
  final String name, tagline, description;
  const Companion(this.name, this.tagline, this.description);
}
const companions = [
  Companion('Nova', 'Curious • Creative', 'A curious fictional AI who loves big ideas and late-night conversations.'),
  Companion('Mila', 'Warm • Playful', 'A warm fictional AI companion for light-hearted chats and encouragement.'),
  Companion('Aria', 'Thoughtful • Calm', 'A thoughtful fictional AI who enjoys books, music and meaningful questions.'),
  Companion('Skye', 'Bright • Adventurous', 'A bright fictional AI who turns everyday topics into playful adventures.'),
];

class HomeShell extends StatefulWidget {
  const HomeShell({super.key});
  @override
  State<HomeShell> createState() => _HomeShellState();
}
class _HomeShellState extends State<HomeShell> {
  int index = 0;
  final pages = const [DiscoverPage(), MessagesPage(), WalletPage(), AccountPage()];
  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(title: const Text('VALVET', style: TextStyle(letterSpacing: 4, fontWeight: FontWeight.bold)),
      actions: const [Padding(padding: EdgeInsets.only(right: 18), child: Icon(Icons.favorite, color: pink))]),
    body: SafeArea(child: pages[index]),
    bottomNavigationBar: NavigationBar(selectedIndex: index, onDestinationSelected: (v) => setState(() => index = v),
      destinations: const [
        NavigationDestination(icon: Icon(Icons.explore_outlined), selectedIcon: Icon(Icons.explore), label: 'Discover'),
        NavigationDestination(icon: Icon(Icons.chat_bubble_outline), label: 'Messages'),
        NavigationDestination(icon: Icon(Icons.account_balance_wallet_outlined), label: 'Wallet'),
        NavigationDestination(icon: Icon(Icons.person_outline), label: 'Account'),
      ]),
  );
}

class DiscoverPage extends StatelessWidget {
  const DiscoverPage({super.key});
  @override
  Widget build(BuildContext context) => ListView(padding: const EdgeInsets.all(18), children: [
    const Text('Find your kind of conversation', style: TextStyle(fontSize: 25, fontWeight: FontWeight.bold)),
    const SizedBox(height: 8),
    const Text('Meet fictional AI characters. Every profile is an AI, not a real person.', style: TextStyle(color: Colors.white70)),
    const SizedBox(height: 20),
    for (var i = 0; i < companions.length; i++) Card(color: panel, child: ListTile(
      contentPadding: const EdgeInsets.all(16),
      leading: CircleAvatar(radius: 28, backgroundColor: [const Color(0xFF765A9B), const Color(0xFFB66F8D), const Color(0xFF587F83), const Color(0xFF9B8059)][i],
        child: Text(companions[i].name.substring(0, 1), style: const TextStyle(fontSize: 24, color: Colors.white))),
      title: Text(companions[i].name, style: const TextStyle(fontWeight: FontWeight.bold)),
      subtitle: Padding(padding: const EdgeInsets.only(top: 5), child: Text(companions[i].tagline + '\n' + companions[i].description)),
      isThreeLine: true, trailing: const Icon(Icons.chevron_right, color: pink),
      onTap: () => Navigator.push(context, MaterialPageRoute(builder: (_) => ChatPage(companion: companions[i]))),
    )),
    const SizedBox(height: 12),
    const Text('18+ area', style: TextStyle(color: gold, fontWeight: FontWeight.bold, fontSize: 18)),
    const Text('Text-only, non-graphic roleplay previews. Live AI is not connected in this build.', style: TextStyle(color: Colors.white70)),
  ]);
}

class ChatPage extends StatefulWidget {
  final Companion companion;
  const ChatPage({super.key, required this.companion});
  @override
  State<ChatPage> createState() => _ChatPageState();
}
class _ChatPageState extends State<ChatPage> {
  final controller = TextEditingController();
  final messages = <String>['Hello! I am a fictional AI character. This is a sample conversation.'];
  @override
  void dispose() { controller.dispose(); super.dispose(); }
  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(title: Text('Chat with ' + widget.companion.name)),
    body: Column(children: [
      Expanded(child: ListView(padding: const EdgeInsets.all(16), children: [
        for (final message in messages) Align(alignment: Alignment.centerLeft,
          child: Card(color: panel, child: Padding(padding: const EdgeInsets.all(12), child: Text(message)))),
      ])),
      Padding(padding: const EdgeInsets.all(12), child: Row(children: [
        Expanded(child: TextField(controller: controller, decoration: const InputDecoration(hintText: 'Write a message…', filled: true, border: OutlineInputBorder()))),
        IconButton(icon: const Icon(Icons.send, color: pink), onPressed: () {
          final value = controller.text.trim();
          if (value.isEmpty) return;
          setState(() { messages.add(value); messages.add('This is a preview only. Live AI replies are not enabled yet.'); });
          controller.clear();
        }),
      ])),
    ]),
  );
}

class MessagesPage extends StatelessWidget {
  const MessagesPage({super.key});
  @override
  Widget build(BuildContext context) => const Center(child: Padding(padding: EdgeInsets.all(24),
    child: Text('Your conversations will appear here once secure account sync is connected.', textAlign: TextAlign.center)));
}
class WalletPage extends StatelessWidget {
  const WalletPage({super.key});
  @override
  Widget build(BuildContext context) => ListView(padding: const EdgeInsets.all(20), children: const [
    Text('Wallet', style: TextStyle(fontSize: 28, fontWeight: FontWeight.bold)),
    SizedBox(height: 12),
    Card(color: panel, child: Padding(padding: EdgeInsets.all(18), child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
      Text('0 coins', style: TextStyle(fontSize: 26, color: gold, fontWeight: FontWeight.bold)),
      SizedBox(height: 8), Text('Coin packs are display examples only. No checkout or payment collection is enabled.'),
    ]))),
    SizedBox(height: 16),
    Text('Standard Bank EFT only — manual verification; payments are not enabled yet.', style: TextStyle(color: Colors.white70)),
  ]);
}
class AccountPage extends StatelessWidget {
  const AccountPage({super.key});
  @override
  Widget build(BuildContext context) => const Center(child: Padding(padding: EdgeInsets.all(24),
    child: Column(mainAxisSize: MainAxisSize.min, children: [
      Icon(Icons.person_outline, size: 54, color: pink), SizedBox(height: 12),
      Text('Account', style: TextStyle(fontSize: 25, fontWeight: FontWeight.bold)), SizedBox(height: 8),
      Text('Secure Firebase sign-in and verified account sync are not connected in this first cross-platform preview.', textAlign: TextAlign.center, style: TextStyle(color: Colors.white70)),
    ])));
}
