import 'package:flutter/material.dart';
import 'package:supabase_flutter/supabase_flutter.dart';
import 'package:url_launcher/url_launcher.dart';
import 'legal_documents.dart';

const violet = Color(0xFF9B75FF);
const ink = Color(0xFF171321);
const surface = Color(0xFF211D2D);
const valvetSupportEmail = 'compancvalvet@gmail.com';
const isDirectDistribution = bool.fromEnvironment('VALVET_DIRECT_DISTRIBUTION', defaultValue: false);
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
      _placeholder('Messages', 'Your conversations will appear here.'),
      _wallet(),
      _placeholder('Account', "${supabase.auth.currentUser?.email ?? 'Your account.'}\n\nVALVET support: $valvetSupportEmail"),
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


  Widget _wallet() => Center(
        child: Padding(
          padding: const EdgeInsets.all(24),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              const Icon(Icons.account_balance_wallet_outlined, size: 52, color: violet),
              const SizedBox(height: 16),
              const Text('Your VALVET wallet', style: TextStyle(fontSize: 26, fontWeight: FontWeight.bold)),
              const SizedBox(height: 8),
              const Text('Purchase 100 coins securely through PayPal. Coins are released only after server-side payment verification.', textAlign: TextAlign.center, style: TextStyle(color: Colors.white70)),
              const SizedBox(height: 20),
              if (isDirectDistribution)
                FilledButton.icon(onPressed: _startCoinPurchase, icon: const Icon(Icons.add_card), label: const Text('Buy 100 coins'))
              else
                const Text('Purchases are disabled in this Google Play build. Use the approved Google Play billing flow when it is enabled.', textAlign: TextAlign.center, style: TextStyle(color: Colors.white70)),
              if (isDirectDistribution) ...[
                const SizedBox(height: 18),
                OutlinedButton.icon(
                  onPressed: _openAdultEditionDownload,
                  icon: const Icon(Icons.download),
                  label: const Text('Download 18+ edition'),
                ),
                const SizedBox(height: 6),
                const Text(
                  'Separate direct-download edition · 18+ only. Availability depends on a published release.',
                  textAlign: TextAlign.center,
                  style: TextStyle(color: Colors.white54, fontSize: 12),
                ),
              ],
            ],
          ),
        ),
      );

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

  Future<void> _startCoinPurchase() async {
    try {
      final response = await supabase.functions.invoke('create-coin-checkout');
      final data = response.data;
      if (response.status < 200 || response.status >= 300 || data is! Map || data['approval_url'] is! String) {
        throw Exception('Secure checkout is not configured yet. Please try again later.');
      }
      final approval = Uri.parse(data['approval_url'] as String);
      if (!await launchUrl(approval, mode: LaunchMode.externalApplication)) {
        throw Exception('Could not open PayPal checkout.');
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
              onTap: () => showDialog<void>(
                context: context,
                builder: (context) => AlertDialog(
                  title: Text(companion['name']!),
                  content: const Text(
                    'This fictional AI character is shown in preview mode. Live AI chat is not connected yet.',
                  ),
                  actions: [
                    TextButton(
                      onPressed: () => Navigator.pop(context),
                      child: const Text('Close'),
                    ),
                  ],
                ),
              ),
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
