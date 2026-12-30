import 'package:flutter/material.dart';
import 'package:supabase_flutter/supabase_flutter.dart';
import 'package:url_launcher/url_launcher.dart';
import 'legal_documents.dart';

const violet = Color(0xFF9B75FF);
const ink = Color(0xFF171321);
const surface = Color(0xFF211D2D);
const valvetSupportEmail = 'compancvalvet@gmail.com';
const isDirectDistribution = bool.fromEnvironment('VALVET_DIRECT_DISTRIBUTION', defaultValue: false);
const isPayPalSandboxEnabled = bool.fromEnvironment('VALVET_PAYPAL_SANDBOX_ENABLED', defaultValue: false);
const adultEditionDownloadUrl = String.fromEnvironment(
  'VALVET_ADULT_EDITION_DOWNLOAD_URL',
  defaultValue: 'https://github.com/lochnereugene-alt/valvet/releases/latest',
);

const supabaseUrl = String.fromEnvironment('SUPABASE_URL');
const supabasePublishableKey =
    String.fromEnvironment('SUPABASE_PUBLISHABLE_KEY');

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  if (supabaseUrl.startsWith('https://') &&
      supabasePublishableKey.isNotEmpty) {
    await Supabase.initialize(
      url: supabaseUrl,
      publishableKey: supabasePublishableKey,
    );
  }
  runApp(const ValvetApp());
}

bool get isSupabaseConfigured =>
    supabaseUrl.startsWith('https://') && supabasePublishableKey.isNotEmpty;

SupabaseClient get supabase => Supabase.instance.client;

class ValvetApp extends StatelessWidget {
  const ValvetApp({super.key});

  @override
  Widget build(BuildContext context) => MaterialApp(
        title: 'VALVET',
        debugShowCheckedModeBanner: false,
        theme: ThemeData(
          brightness: Brightness.dark,
          scaffoldBackgroundColor: ink,
          colorScheme:
              ColorScheme.fromSeed(seedColor: violet, brightness: Brightness.dark),
          useMaterial3: true,
          inputDecorationTheme: InputDecorationTheme(
            filled: true,
            fillColor: surface,
            border: OutlineInputBorder(
              borderRadius: BorderRadius.circular(14),
              borderSide: BorderSide.none,
            ),
          ),
        ),
        home: const AuthGate(),
      );
}

class AuthGate extends StatelessWidget {
  const AuthGate({super.key});

  @override
  Widget build(BuildContext context) {
    if (!isSupabaseConfigured) return const SetupScreen();
    return StreamBuilder<AuthState>(
      stream: supabase.auth.onAuthStateChange,
      builder: (context, snapshot) {
        if (snapshot.connectionState == ConnectionState.waiting &&
            supabase.auth.currentSession == null) {
          return const Scaffold(
            body: Center(child: CircularProgressIndicator()),
          );
        }
        final session =
            snapshot.data?.session ?? supabase.auth.currentSession;
        return session == null ? const AuthScreen() : const HomeScreen();
      },
    );
  }
}

class BrandMark extends StatelessWidget {
  const BrandMark({super.key});

  @override
  Widget build(BuildContext context) => const Text(
        'VALVET',
        style: TextStyle(
          fontSize: 32,
          fontWeight: FontWeight.w900,
          letterSpacing: 5,
          color: violet,
        ),
      );
}

class SetupScreen extends StatelessWidget {
  const SetupScreen({super.key});

  @override
  Widget build(BuildContext context) => const Scaffold(
        body: Center(
          child: Padding(
            padding: EdgeInsets.all(28),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                BrandMark(),
                SizedBox(height: 20),
                Text(
                  'VALVET is not configured yet. Add the Supabase URL and public publishable key to the Android build settings.',
                  textAlign: TextAlign.center,
                  style: TextStyle(color: Colors.white70),
                ),
              ],
            ),
          ),
        ),
      );
}

class AuthScreen extends StatefulWidget {
  const AuthScreen({super.key});

  @override
  State<AuthScreen> createState() => _AuthScreenState();
}

class _AuthScreenState extends State<AuthScreen> {
  final email = TextEditingController();
  final password = TextEditingController();
  final name = TextEditingController();
  bool signup = false;
  bool adult = false;
  bool acceptedTerms = false;
  bool busy = false;
  String? message;
  bool messageIsError = false;
  bool confirmationPending = false;

  void showMessage(String value, {bool isError = false}) {
    if (!mounted) return;
    setState(() {
      message = value;
      messageIsError = isError;
    });
  }

  Future<void> submit() async {
    if (busy) return;
    final cleanEmail = email.text.trim();
    if (!cleanEmail.contains('@')) {
      showMessage('Enter a valid email address.', isError: true);
      return;
    }
    if (password.text.length < 8) {
      showMessage('Password must be at least 8 characters.', isError: true);
      return;
    }
    if (signup && name.text.trim().isEmpty) {
      showMessage('Enter a display name.', isError: true);
      return;
    }
    if (signup && !adult) {
      showMessage('You must confirm that you are 18 or older.',
          isError: true);
      return;
    }
    if (signup && !acceptedTerms) {
      showMessage('Please read and accept the legal terms to continue.',
          isError: true);
      return;
    }

    setState(() {
      busy = true;
      message = null;
    });
    try {
      if (signup) {
        final response = await supabase.auth.signUp(
          email: cleanEmail,
          password: password.text,
          data: {
            'display_name': name.text.trim(),
            'legal_terms_version': valvetLegalVersion,
            'legal_terms_accepted': true,
            'legal_terms_accepted_at': DateTime.now().toUtc().toIso8601String(),
          },
        );
        if (response.session == null) {
          setState(() => confirmationPending = true);
          showMessage(
            'Confirmation email requested. Open the link in your inbox before signing in.',
          );
        } else {
          setState(() => confirmationPending = false);
          showMessage('Your account is ready. Welcome to VALVET.');
        }
      } else {
        await supabase.auth.signInWithPassword(
          email: cleanEmail,
          password: password.text,
        );
      }
    } on AuthException catch (error) {
      showMessage(error.message, isError: true);
    } catch (_) {
      showMessage('Could not complete the request. Please try again.',
          isError: true);
    } finally {
      if (mounted) setState(() => busy = false);
    }
  }

  Future<void> resendConfirmation() async {
    final cleanEmail = email.text.trim();
    if (!cleanEmail.contains('@')) {
      showMessage('Enter your email address first.', isError: true);
      return;
    }
    setState(() {
      busy = true;
      message = null;
    });
    try {
      await supabase.auth.resend(
        type: OtpType.signup,
        email: cleanEmail,
      );
      showMessage('A new confirmation email has been requested. Check your inbox and spam folder.');
    } on AuthException catch (error) {
      showMessage(error.message, isError: true);
    } catch (_) {
      showMessage('Could not resend the confirmation email. Please try again.',
          isError: true);
    } finally {
      if (mounted) setState(() => busy = false);
    }
  }

  Future<void> resetPassword() async {
    final cleanEmail = email.text.trim();
    if (!cleanEmail.contains('@')) {
      showMessage('Enter your email address first.', isError: true);
      return;
    }
    setState(() {
      busy = true;
      message = null;
    });
    try {
      await supabase.auth.resetPasswordForEmail(cleanEmail);
      showMessage('Password reset email sent. Check your inbox.');
    } on AuthException catch (error) {
      showMessage(error.message, isError: true);
    } catch (_) {
      showMessage('Could not send the reset email. Please try again.',
          isError: true);
    } finally {
      if (mounted) setState(() => busy = false);
    }
  }

  @override
  void dispose() {
    email.dispose();
    password.dispose();
    name.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => Scaffold(
        body: SafeArea(
          child: Center(
            child: SingleChildScrollView(
              padding: const EdgeInsets.all(24),
              child: ConstrainedBox(
                constraints: const BoxConstraints(maxWidth: 440),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    const Center(child: BrandMark()),
                    const SizedBox(height: 12),
                    const Text(
                      'Your private AI space',
                      textAlign: TextAlign.center,
                      style: TextStyle(color: Colors.white70),
                    ),
                    const SizedBox(height: 8),
                    const Text(
                      'Real Irrigation Technologies trading as VALVET',
                      textAlign: TextAlign.center,
                      style: TextStyle(color: Colors.white54, fontSize: 11),
                    ),
                    const SizedBox(height: 32),
                    Text(
                      signup ? 'Create your account' : 'Welcome back',
                      style: const TextStyle(
                          fontSize: 26, fontWeight: FontWeight.bold),
                    ),
                    const SizedBox(height: 18),
                    if (signup) ...[
                      TextField(
                        controller: name,
                        textCapitalization: TextCapitalization.words,
                        decoration:
                            const InputDecoration(labelText: 'Display name'),
                      ),
                      const SizedBox(height: 12),
                    ],
                    TextField(
                      controller: email,
                      keyboardType: TextInputType.emailAddress,
                      autocorrect: false,
                      decoration:
                          const InputDecoration(labelText: 'Email address'),
                    ),
                    const SizedBox(height: 12),
                    TextField(
                      controller: password,
                      obscureText: true,
                      decoration:
                          const InputDecoration(labelText: 'Password'),
                      onSubmitted: (_) => submit(),
                    ),
                    if (signup) ...[
                      CheckboxListTile(
                        contentPadding: EdgeInsets.zero,
                        value: adult,
                        onChanged: busy
                            ? null
                            : (value) =>
                                setState(() => adult = value ?? false),
                        title: const Text('I confirm that I am 18 or older.'),
                      ),
                      CheckboxListTile(
                        contentPadding: EdgeInsets.zero,
                        value: acceptedTerms,
                        onChanged: busy
                            ? null
                            : (value) => setState(
                                  () => acceptedTerms = value ?? false,
                                ),
                        title: const Text(
                          'I agree to the Terms & Conditions, Privacy Notice, and subscription and refund terms.',
                        ),
                      ),
                      TextButton.icon(
                        onPressed: busy
                            ? null
                            : () => showValvetLegalDocuments(context),
                        icon: const Icon(Icons.policy_outlined),
                        label: const Text('Read all legal documents'),
                      ),
                      const Card(
                        child: Padding(
                          padding: EdgeInsets.all(12),
                          child: Text(
                            'Planned one-time payments: US\$15 sign-up + US\$20 separate one-time purchase. No recurring billing is active. Checkout remains disabled until verified payment processing is ready.',
                            textAlign: TextAlign.center,
                          ),
                        ),
                      ),
                    ],
                    if (message != null)
                      Padding(
                        padding: const EdgeInsets.symmetric(vertical: 12),
                        child: Text(
                          message!,
                          style: TextStyle(
                            color: messageIsError
                                ? Colors.redAccent
                                : Colors.lightGreenAccent,
                          ),
                        ),
                      ),
                    const SizedBox(height: 14),
                    FilledButton(
                      onPressed: busy ? null : submit,
                      child: Text(
                        busy
                            ? 'Please wait…'
                            : signup
                                ? 'Create account'
                                : 'Sign in',
                      ),
                    ),
                    if (signup && confirmationPending)
                      TextButton(
                        onPressed: busy ? null : resendConfirmation,
                        child: const Text('Resend confirmation email'),
                      ),
                    if (!signup)
                      TextButton(
                        onPressed: busy ? null : resetPassword,
                        child: const Text('Forgot your password?'),
                      ),
                    TextButton(
                      onPressed: busy
                          ? null
                          : () => setState(() {
                                signup = !signup;
                                acceptedTerms = false;
                                adult = false;
                                message = null;
                              }),
                      child: Text(
                        signup
                            ? 'Already registered? Sign in'
                            : 'New to VALVET? Create account',
                      ),
                    ),
                    const SizedBox(height: 18),
                    const Text(
                      '18+ only · Fictional AI characters · No real people',
                      textAlign: TextAlign.center,
                      style: TextStyle(color: Colors.white54, fontSize: 12),
                    ),
                  ],
                ),
              ),
            ),
          ),
        ),
      );
}

class HomeScreen extends StatefulWidget {
  const HomeScreen({super.key});

  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> {
  int tab = 0;
  String selectedGroup = 'Women';
  final companions = <String, List<Map<String, String>>>{
    'Women': [
      {'name': 'Nova', 'description': 'A thoughtful night owl who loves big ideas and little details.'},
      {'name': 'Mila', 'description': 'Quick wit, spontaneous energy, and a talent for making you smile.'},
      {'name': 'Aria', 'description': 'An artist at heart who sees a story in almost everything.'},
      {'name': 'Skye', 'description': 'Always planning the next adventure, real or imagined.'},
    ],
    'Men': [
      {'name': 'Luca', 'description': 'Warm, curious and always ready for a thoughtful conversation.'},
      {'name': 'Noah', 'description': 'A calm problem-solver with a quietly playful sense of humour.'},
      {'name': 'Kai', 'description': 'Creative, adventurous and fascinated by new ideas.'},
      {'name': 'Ethan', 'description': 'Confident, considerate and happiest sharing good stories.'},
    ],
  };

  @override
  Widget build(BuildContext context) {
    final pages = [
      _discover(),
      const ConversationsScreen(),
      const WalletScreen(),
      const ProfileScreen(),
    ];
    return Scaffold(
      appBar: AppBar(
        title: const BrandMark(),
        actions: [
          IconButton(
            onPressed: () => showValvetLegalDocuments(context),
            icon: const Icon(Icons.policy_outlined),
            tooltip: 'Legal information',
          ),
          IconButton(
            onPressed: () => supabase.auth.signOut(),
            icon: const Icon(Icons.logout),
            tooltip: 'Sign out',
          ),
        ],
      ),
      body: pages[tab],
      bottomNavigationBar: NavigationBar(
        selectedIndex: tab,
        onDestinationSelected: (value) => setState(() => tab = value),
        destinations: const [
          NavigationDestination(
              icon: Icon(Icons.explore_outlined), label: 'Discover'),
          NavigationDestination(
              icon: Icon(Icons.chat_bubble_outline), label: 'Messages'),
          NavigationDestination(
              icon: Icon(Icons.account_balance_wallet_outlined),
              label: 'Wallet'),
          NavigationDestination(
              icon: Icon(Icons.person_outline), label: 'Account'),
        ],
      ),
    );
  }


  Future<void> _openAdultEditionDownload() async {
    final downloadUri = Uri.tryParse(adultEditionDownloadUrl);
    if (downloadUri == null || !downloadUri.hasScheme ||
        !{'https', 'http'}.contains(downloadUri.scheme)) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('The adult-edition download link is not configured.')),
      );
      return;
    }
    try {
      if (!await launchUrl(downloadUri, mode: LaunchMode.externalApplication)) {
        throw Exception('Could not open the download page.');
      }
    } catch (error) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(error.toString().replaceFirst('Exception: ', ''))),
      );
    }
  }

  Widget _discover() {
    final choices = companions[selectedGroup]!;
    return ListView(
      padding: const EdgeInsets.all(20),
      children: [
        const Text(
          'Connection, on your terms.',
          style: TextStyle(fontSize: 30, fontWeight: FontWeight.w800),
        ),
        const SizedBox(height: 8),
        const Text(
          'Choose from eight fictional AI companions. Every character is clearly labelled as AI.',
          style: TextStyle(color: Colors.white70),
        ),
        const SizedBox(height: 20),
        SegmentedButton<String>(
          segments: const [
            ButtonSegment(value: 'Women', label: Text('Women'), icon: Icon(Icons.female)),
            ButtonSegment(value: 'Men', label: Text('Men'), icon: Icon(Icons.male)),
          ],
          selected: {selectedGroup},
          onSelectionChanged: (selection) =>
              setState(() => selectedGroup = selection.first),
        ),
        const SizedBox(height: 18),
        for (final companion in choices)
          Card(
            color: surface,
            child: ListTile(
              contentPadding: const EdgeInsets.all(16),
              leading: CircleAvatar(
                radius: 26,
                backgroundColor: violet.withValues(alpha: .2),
                child: Text(companion['name']![0],
                    style: const TextStyle(color: violet, fontSize: 20)),
              ),
              title: Text(companion['name']!,
                  style: const TextStyle(fontWeight: FontWeight.bold)),
              subtitle: Padding(
                padding: const EdgeInsets.only(top: 6),
                child: Text(
                  '${companion['description']}\nAI CHARACTER · FICTIONAL · 18+',
                  style: const TextStyle(height: 1.5, color: Colors.white70),
                ),
              ),
              trailing: const Icon(Icons.arrow_forward_ios, size: 16),
              onTap: () async {
                try {
                  final row = await supabase
                      .from('conversations')
                      .insert({
                        'user_id': supabase.auth.currentUser!.id,
                        'companion_key': companion['name']!,
                      })
                      .select('id')
                      .single();
                  if (!context.mounted) return;
                  await Navigator.of(context).push(
                    MaterialPageRoute<void>(
                      builder: (_) => ChatScreen(
                        conversationId: row['id'] as String,
                        companionName: companion['name']!,
                      ),
                    ),
                  );
                } catch (_) {
                  if (!context.mounted) return;
                  ScaffoldMessenger.of(context).showSnackBar(
                    const SnackBar(content: Text('Could not start this conversation. Please try again.')),
                  );
                }
              },
            ),
          ),
      ],
    );
  }

  Widget _placeholder(String title, String message) => Center(
        child: Padding(
          padding: const EdgeInsets.all(28),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Text(title,
                  style: const TextStyle(
                      fontSize: 28, fontWeight: FontWeight.bold)),
              const SizedBox(height: 12),
              Text(message,
                  textAlign: TextAlign.center,
                  style: const TextStyle(color: Colors.white70)),
            ],
          ),
        ),
      );
}


class ConversationsScreen extends StatefulWidget {
  const ConversationsScreen({super.key});

  @override
  State<ConversationsScreen> createState() => _ConversationsScreenState();
}

class _ConversationsScreenState extends State<ConversationsScreen> {
  late Future<List<Map<String, dynamic>>> conversations = _load();

  Future<List<Map<String, dynamic>>> _load() async {
    final rows = await supabase
        .from('conversations')
        .select('id, companion_key, updated_at')
        .eq('user_id', supabase.auth.currentUser!.id)
        .order('updated_at', ascending: false);
    return List<Map<String, dynamic>>.from(rows);
  }

  Future<void> _refresh() async {
    setState(() => conversations = _load());
    await conversations;
  }

  @override
  Widget build(BuildContext context) => RefreshIndicator(
        onRefresh: _refresh,
        child: FutureBuilder<List<Map<String, dynamic>>>(
          future: conversations,
          builder: (context, snapshot) {
            if (snapshot.connectionState == ConnectionState.waiting) {
              return const Center(child: CircularProgressIndicator());
            }
            if (snapshot.hasError) {
              return const Center(child: Text('Could not load conversations. Pull down to retry.'));
            }
            final rows = snapshot.data ?? [];
            if (rows.isEmpty) {
              return const Center(
                child: Padding(
                  padding: EdgeInsets.all(28),
                  child: Text(
                    'Your conversations will appear here. Choose a companion in Discover to start a saved conversation.',
                    textAlign: TextAlign.center,
                    style: TextStyle(color: Colors.white70),
                  ),
                ),
              );
            }
            return ListView.builder(
              physics: const AlwaysScrollableScrollPhysics(),
              itemCount: rows.length,
              itemBuilder: (context, index) {
                final row = rows[index];
                final name = row['companion_key'] as String? ?? 'VALVET companion';
                return ListTile(
                  leading: const CircleAvatar(
                    backgroundColor: surface,
                    child: Icon(Icons.chat_bubble_outline, color: violet),
                  ),
                  title: Text(name),
                  subtitle: const Text('Saved conversation · AI preview only'),
                  trailing: const Icon(Icons.chevron_right),
                  onTap: () => Navigator.of(context).push(
                    MaterialPageRoute<void>(
                      builder: (_) => ChatScreen(
                        conversationId: row['id'] as String,
                        companionName: name,
                      ),
                    ),
                  ).then((_) => _refresh()),
                );
              },
            );
          },
        ),
      );
}

class ChatScreen extends StatefulWidget {
  const ChatScreen({
    super.key,
    required this.conversationId,
    required this.companionName,
  });

  final String conversationId;
  final String companionName;

  @override
  State<ChatScreen> createState() => _ChatScreenState();
}

class _ChatScreenState extends State<ChatScreen> {
  final controller = TextEditingController();
  late Future<List<Map<String, dynamic>>> messages = _load();
  bool sending = false;

  Future<List<Map<String, dynamic>>> _load() async {
    final rows = await supabase
        .from('messages')
        .select('id, role, content, created_at')
        .eq('conversation_id', widget.conversationId)
        .order('created_at');
    return List<Map<String, dynamic>>.from(rows);
  }

  Future<void> _send() async {
    final content = controller.text.trim();
    if (content.isEmpty || sending) return;
    setState(() => sending = true);
    try {
      await supabase.from('messages').insert({
        'conversation_id': widget.conversationId,
        'user_id': supabase.auth.currentUser!.id,
        'role': 'user',
        'content': content,
      });
      await supabase
          .from('conversations')
          .update({'updated_at': DateTime.now().toUtc().toIso8601String()})
          .eq('id', widget.conversationId)
          .eq('user_id', supabase.auth.currentUser!.id);
      controller.clear();
      if (mounted) setState(() => messages = _load());
    } catch (_) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Your message could not be saved. Please try again.')),
      );
    } finally {
      if (mounted) setState(() => sending = false);
    }
  }

  @override
  void dispose() {
    controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => Scaffold(
        appBar: AppBar(title: Text(widget.companionName)),
        body: Column(
          children: [
            const Material(
              color: surface,
              child: Padding(
                padding: EdgeInsets.all(12),
                child: Text(
                  'AI preview: messages are saved to your account, but live AI replies are not connected yet.',
                  textAlign: TextAlign.center,
                  style: TextStyle(color: Colors.white70, fontSize: 12),
                ),
              ),
            ),
            Expanded(
              child: FutureBuilder<List<Map<String, dynamic>>>(
                future: messages,
                builder: (context, snapshot) {
                  if (snapshot.connectionState == ConnectionState.waiting) {
                    return const Center(child: CircularProgressIndicator());
                  }
                  if (snapshot.hasError) {
                    return const Center(child: Text('Could not load messages.'));
                  }
                  final rows = snapshot.data ?? [];
                  if (rows.isEmpty) {
                    return const Center(child: Text('Say hello to start your saved conversation.'));
                  }
                  return ListView.builder(
                    padding: const EdgeInsets.all(16),
                    itemCount: rows.length,
                    itemBuilder: (context, index) {
                      final row = rows[index];
                      final mine = row['role'] == 'user';
                      return Align(
                        alignment: mine ? Alignment.centerRight : Alignment.centerLeft,
                        child: Container(
                          constraints: const BoxConstraints(maxWidth: 300),
                          margin: const EdgeInsets.symmetric(vertical: 5),
                          padding: const EdgeInsets.all(12),
                          decoration: BoxDecoration(
                            color: mine ? violet.withValues(alpha: .25) : surface,
                            borderRadius: BorderRadius.circular(14),
                          ),
                          child: Text(row['content'] as String? ?? ''),
                        ),
                      );
                    },
                  );
                },
              ),
            ),
            SafeArea(
              top: false,
              child: Padding(
                padding: const EdgeInsets.fromLTRB(12, 8, 12, 12),
                child: Row(
                  children: [
                    Expanded(
                      child: TextField(
                        controller: controller,
                        minLines: 1,
                        maxLines: 4,
                        textInputAction: TextInputAction.send,
                        onSubmitted: (_) => _send(),
                        decoration: const InputDecoration(hintText: 'Write a message'),
                      ),
                    ),
                    const SizedBox(width: 8),
                    IconButton.filled(
                      onPressed: sending ? null : _send,
                      icon: sending
                          ? const SizedBox(width: 18, height: 18, child: CircularProgressIndicator(strokeWidth: 2))
                          : const Icon(Icons.send),
                    ),
                  ],
                ),
              ),
            ),
          ],
        ),
      );
}

class WalletScreen extends StatefulWidget {
  const WalletScreen({super.key});

  @override
  State<WalletScreen> createState() => _WalletScreenState();
}

class _WalletScreenState extends State<WalletScreen> {
  late Future<List<Map<String, dynamic>>> transactions = _load();
  bool purchasing = false;

  Future<List<Map<String, dynamic>>> _load() async {
    final allRows = <Map<String, dynamic>>[];
    var offset = 0;
    const pageSize = 500;
    while (true) {
      final page = await supabase
          .from('wallet_transactions')
          .select('amount_coins, entry_type, created_at')
          .eq('user_id', supabase.auth.currentUser!.id)
          .order('created_at', ascending: false)
          .range(offset, offset + pageSize - 1);
      allRows.addAll(List<Map<String, dynamic>>.from(page));
      if (page.length < pageSize) break;
      offset += pageSize;
    }
    return allRows;
  }

  Future<void> _refresh() async {
    setState(() => transactions = _load());
    await transactions;
  }

  Future<void> _purchase() async {
    if (purchasing) return;
    setState(() => purchasing = true);
    try {
      final response = await supabase.functions.invoke('create-coin-checkout');
      final data = response.data;
      if (response.status < 200 ||
          response.status >= 300 ||
          data is! Map ||
          data['approval_url'] is! String) {
        throw Exception('PayPal Sandbox checkout is not configured.');
      }
      final approval = Uri.tryParse(data['approval_url'] as String);
      if (approval == null || approval.scheme != 'https') {
        throw Exception('PayPal returned an invalid checkout link.');
      }
      if (!await launchUrl(approval, mode: LaunchMode.externalApplication)) {
        throw Exception('Could not open PayPal checkout.');
      }
    } catch (error) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(error.toString().replaceFirst('Exception: ', ''))),
      );
    } finally {
      if (mounted) setState(() => purchasing = false);
    }
  }

  @override
  Widget build(BuildContext context) => FutureBuilder<List<Map<String, dynamic>>>(
        future: transactions,
        builder: (context, snapshot) {
          final rows = snapshot.data ?? [];
          final balance = rows.fold<int>(
            0,
            (total, row) => total + ((row['amount_coins'] as num?)?.toInt() ?? 0),
          );
          return RefreshIndicator(
            onRefresh: _refresh,
            child: ListView(
              physics: const AlwaysScrollableScrollPhysics(),
              padding: const EdgeInsets.all(20),
              children: [
                const Icon(Icons.account_balance_wallet_outlined, size: 52, color: violet),
                const SizedBox(height: 12),
                const Text('Your VALVET wallet', textAlign: TextAlign.center, style: TextStyle(fontSize: 26, fontWeight: FontWeight.bold)),
                const SizedBox(height: 6),
                Text('$balance coins', textAlign: TextAlign.center, style: const TextStyle(fontSize: 24, color: violet, fontWeight: FontWeight.bold)),
                const SizedBox(height: 8),
                const Text('Balance calculated from your server-owned transaction ledger.', textAlign: TextAlign.center, style: TextStyle(color: Colors.white70)),
                if (snapshot.connectionState == ConnectionState.waiting)
                  const Padding(padding: EdgeInsets.all(24), child: Center(child: CircularProgressIndicator())),
                if (snapshot.hasError)
                  const Padding(padding: EdgeInsets.all(12), child: Text('Could not load wallet. Pull down to retry.', textAlign: TextAlign.center)),
                if (!snapshot.hasError && isPayPalSandboxEnabled) ...[
                  const SizedBox(height: 18),
                  FilledButton.icon(
                    onPressed: purchasing ? null : _purchase,
                    icon: purchasing ? const SizedBox(width: 18, height: 18, child: CircularProgressIndicator(strokeWidth: 2)) : const Icon(Icons.add_card),
                    label: const Text('Buy 100 coins · PayPal Sandbox'),
                  ),
                  const SizedBox(height: 8),
                  const Text('Test checkout only. No live payments are enabled.', textAlign: TextAlign.center, style: TextStyle(color: Colors.white54, fontSize: 12)),
                ] else if (!isPayPalSandboxEnabled)
                  const Padding(
                    padding: EdgeInsets.only(top: 16),
                    child: Text('Coin purchases are disabled until independent age assurance, payment-provider approval, and end-to-end payment checks are complete.', textAlign: TextAlign.center, style: TextStyle(color: Colors.white70)),
                  ),
                const SizedBox(height: 24),
                const Text('Transaction history', style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold)),
                if (rows.isEmpty && !snapshot.hasError && snapshot.connectionState == ConnectionState.done)
                  const Padding(padding: EdgeInsets.all(12), child: Text('No coin transactions yet.', style: TextStyle(color: Colors.white70))),
                for (final row in rows)
                  ListTile(
                    contentPadding: EdgeInsets.zero,
                    leading: const Icon(Icons.receipt_long_outlined, color: violet),
                    title: Text('${(row['amount_coins'] as num?)?.toInt() ?? 0} coins · ${row['entry_type']}'),
                    subtitle: Text(row['created_at']?.toString() ?? ''),
                  ),
                if (isDirectDistribution) ...[
                  const SizedBox(height: 18),
                  OutlinedButton.icon(
                    onPressed: _openAdultEditionDownload,
                    icon: const Icon(Icons.download),
                    label: const Text('Download 18+ edition'),
                  ),
                ],
              ],
            ),
          );
        },
      );

  Future<void> _openAdultEditionDownload() async {
    final uri = Uri.tryParse(adultEditionDownloadUrl);
    if (uri == null || uri.scheme != 'https') return;
    await launchUrl(uri, mode: LaunchMode.externalApplication);
  }
}


class ProfileScreen extends StatefulWidget {
  const ProfileScreen({super.key});

  @override
  State<ProfileScreen> createState() => _ProfileScreenState();
}

class _ProfileScreenState extends State<ProfileScreen> {
  final displayName = TextEditingController();
  bool loading = true;
  bool saving = false;
  String? error;
  String? notice;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    try {
      final user = supabase.auth.currentUser!;
      final profile = await supabase
          .from('profiles')
          .select('display_name')
          .eq('id', user.id)
          .maybeSingle();
      displayName.text = profile?['display_name'] as String? ?? '';
    } catch (_) {
      error = 'Could not load your profile.';
    } finally {
      if (mounted) setState(() => loading = false);
    }
  }

  Future<void> _save() async {
    final value = displayName.text.trim();
    if (value.isEmpty || value.length > 80) {
      setState(() => error = 'Display name must contain 1 to 80 characters.');
      return;
    }
    setState(() {
      saving = true;
      error = null;
      notice = null;
    });
    try {
      await supabase
          .from('profiles')
          .update({'display_name': value})
          .eq('id', supabase.auth.currentUser!.id);
      if (mounted) setState(() => notice = 'Profile updated.');
    } catch (_) {
      if (mounted) setState(() => error = 'Could not update your profile. Please try again.');
    } finally {
      if (mounted) setState(() => saving = false);
    }
  }

  @override
  void dispose() {
    displayName.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final email = supabase.auth.currentUser?.email ?? '';
    if (loading) return const Center(child: CircularProgressIndicator());
    return ListView(
      padding: const EdgeInsets.all(24),
      children: [
        const Icon(Icons.person_outline, size: 52, color: violet),
        const SizedBox(height: 14),
        const Text('Your account', textAlign: TextAlign.center, style: TextStyle(fontSize: 26, fontWeight: FontWeight.bold)),
        const SizedBox(height: 22),
        const Text('Email address', style: TextStyle(color: Colors.white70)),
        const SizedBox(height: 6),
        SelectableText(email),
        const SizedBox(height: 20),
        TextField(
          controller: displayName,
          maxLength: 80,
          textCapitalization: TextCapitalization.words,
          decoration: const InputDecoration(labelText: 'Display name'),
        ),
        if (error != null)
          Padding(
            padding: const EdgeInsets.only(bottom: 12),
            child: Text(error!, style: const TextStyle(color: Colors.redAccent)),
          ),
        if (notice != null)
          Padding(
            padding: const EdgeInsets.only(bottom: 12),
            child: Text(notice!, style: const TextStyle(color: Colors.lightGreenAccent)),
          ),
        FilledButton(
          onPressed: saving ? null : _save,
          child: Text(saving ? 'Saving…' : 'Save profile'),
        ),
        const SizedBox(height: 22),
        Text('VALVET support: $valvetSupportEmail', textAlign: TextAlign.center, style: const TextStyle(color: Colors.white54)),
      ],
    );
  }
}
