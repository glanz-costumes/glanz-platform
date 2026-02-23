import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../controllers/vendor_auth_controller.dart';

void _showToast(BuildContext context, String msg, {bool isSuccess = true}) {
  final overlay = Overlay.of(context);
  late OverlayEntry entry;
  entry = OverlayEntry(
    builder: (ctx) => Positioned(
      top: MediaQuery.of(ctx).padding.top + 16,
      left: 16,
      right: 16,
      child: Material(
        color: isSuccess ? const Color(0xFF22C55E) : const Color(0xFFEF4444),
        borderRadius: BorderRadius.circular(8),
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
          child: Text(
            msg,
            style: const TextStyle(color: Colors.white, fontSize: 14),
          ),
        ),
      ),
    ),
  );
  overlay.insert(entry);
  Future.delayed(const Duration(seconds: 3), () => entry.remove());
}

/// Views supported by the login screen (mirrors web-vendor).
enum _LoginView { login, forgotEmail, forgotOtp, forgotReset }

/// Vendor login screen.
///
/// Mirrors the split-card layout and flows from
/// `apps/web-vendor/src/app/(auth)/login/page.tsx`.
class LoginScreen extends ConsumerStatefulWidget {
  const LoginScreen({super.key});

  @override
  ConsumerState<LoginScreen> createState() => _LoginScreenState();
}

class _LoginScreenState extends ConsumerState<LoginScreen> {
  final _loginFormKey = GlobalKey<FormState>();
  final _forgotEmailFormKey = GlobalKey<FormState>();
  final _otpFormKey = GlobalKey<FormState>();
  final _resetFormKey = GlobalKey<FormState>();

  final _loginEmailController = TextEditingController();
  final _loginPasswordController = TextEditingController();

  final _forgotEmailController = TextEditingController();
  final _otpController = TextEditingController();
  final _newPasswordController = TextEditingController();
  final _confirmPasswordController = TextEditingController();

  bool _showPassword = false;
  bool _showNewPassword = false;
  bool _showConfirmPassword = false;

  _LoginView _view = _LoginView.login;

  @override
  void dispose() {
    _loginEmailController.dispose();
    _loginPasswordController.dispose();
    _forgotEmailController.dispose();
    _otpController.dispose();
    _newPasswordController.dispose();
    _confirmPasswordController.dispose();
    super.dispose();
  }

  VendorAuthController get _auth =>
      ref.read(vendorAuthControllerProvider.notifier);

  VendorAuthState get _authState => ref.read(vendorAuthControllerProvider);

  Future<void> _handleLogin() async {
    if (!_loginFormKey.currentState!.validate()) return;

    final success = await _auth.signIn(
      email: _loginEmailController.text,
      password: _loginPasswordController.text,
    );

    if (!mounted) return;

    final state = _authState;
    if (success && state.isVendor) {
      _showToast(context, 'Login successful');
      // No manual navigation here.
      // `AuthGate` listens to auth state and will swap
      // the UI to `DashboardShell` automatically.
    } else if (state.errorMessage != null) {
      _showToast(context, state.errorMessage!, isSuccess: false);
    }
  }

  Future<void> _handleGoogleLogin() async {
    final success = await _auth.signInWithGoogle();

    if (!mounted) return;

    final state = _authState;
    if (success && state.isVendor) {
      _showToast(context, 'Login successful');
    } else if (state.errorMessage != null) {
      _showToast(context, state.errorMessage!, isSuccess: false);
    }
  }

  Future<void> _handleSendOtp() async {
    if (!_forgotEmailFormKey.currentState!.validate()) return;
    final email = _forgotEmailController.text;

    final message = await _auth.sendForgotPasswordEmail(email);
    if (!mounted) return;

    if (message == null) {
      _showToast(context, 'Failed to send OTP', isSuccess: false);
      return;
    }

    _showToast(context, message);

    setState(() {
      _view = _LoginView.forgotOtp;
    });
  }

  Future<void> _handleVerifyOtp() async {
    if (!_otpFormKey.currentState!.validate()) return;

    final error = await _auth.verifyOtp(_otpController.text);
    if (!mounted) return;

    if (error == null) {
      _showToast(context, 'OTP verified. Please set new password.');
      setState(() {
        _view = _LoginView.forgotReset;
      });
    } else {
      _showToast(context, error, isSuccess: false);
    }
  }

  Future<void> _handleResetPassword() async {
    if (!_resetFormKey.currentState!.validate()) return;

    final newPassword = _newPasswordController.text;
    final confirmPassword = _confirmPasswordController.text;

    if (newPassword != confirmPassword) {
      _showToast(context, 'Passwords do not match', isSuccess: false);
      return;
    }

    final error = await _auth.resetPassword(
      newPassword: newPassword,
      confirmPassword: confirmPassword,
    );

    if (!mounted) return;

    if (error == null) {
      _showToast(context, 'Password reset successfully. Please login.');
      _resetForgotState();
      setState(() {
        _view = _LoginView.login;
      });
    } else {
      _showToast(context, error, isSuccess: false);
    }
  }

  void _resetForgotState() {
    _forgotEmailController.clear();
    _otpController.clear();
    _newPasswordController.clear();
    _confirmPasswordController.clear();
  }

  void _goBackToLogin() {
    _resetForgotState();
    setState(() {
      _view = _LoginView.login;
    });
  }

  @override
  Widget build(BuildContext context) {
    final authState = ref.watch(vendorAuthControllerProvider);

    return AnnotatedRegion<SystemUiOverlayStyle>(
      value: SystemUiOverlayStyle.dark.copyWith(
        statusBarColor: const Color(0xFFF6F6F7),
      ),
      child: Scaffold(
        backgroundColor: const Color(0xFFF6F6F7), // --admin-bg
        body: LayoutBuilder(
          builder: (context, constraints) {
            final isMobile = constraints.maxWidth < 720;

            final card = Container(
              width: double.infinity,
              constraints: const BoxConstraints(maxWidth: 960),
              decoration: BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.circular(24),
                boxShadow: const [
                  BoxShadow(
                    color: Color(0x1F000000),
                    blurRadius: 25,
                    offset: Offset(0, 10),
                  ),
                ],
              ),
              child: isMobile
                  ? Column(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        _buildBrandingPanel(isMobile: true),
                        _buildFormPanel(authState),
                      ],
                    )
                  : Row(
                      children: [
                        Expanded(
                          flex: 10,
                          child: _buildBrandingPanel(isMobile: false),
                        ),
                        Expanded(flex: 12, child: _buildFormPanel(authState)),
                      ],
                    ),
            );

            return Center(
              child: SingleChildScrollView(
                padding: const EdgeInsets.all(16),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    card,
                    const SizedBox(height: 16),
                    Text.rich(
                      TextSpan(
                        text: 'Having trouble? ',
                        style: const TextStyle(
                          fontSize: 11,
                          color: Color(0xFF8C9196), // --admin-text-muted
                        ),
                        children: [
                          const TextSpan(
                            text: 'Contact Glanz support',
                            style: TextStyle(
                              fontWeight: FontWeight.w600,
                              color: Color(0xFF2563EB), // --admin-secondary
                            ),
                          ),
                          const TextSpan(text: ' · '),
                          TextSpan(
                            text: '© ${DateTime.now().year} Glanz Costumes',
                          ),
                        ],
                      ),
                      textAlign: TextAlign.center,
                    ),
                  ],
                ),
              ),
            );
          },
        ),
      ),
    );
  }

  Widget _buildBrandingPanel({required bool isMobile}) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 32),
      decoration: const BoxDecoration(
        color: Color(0xFF1E40AF), // --admin-secondary-dark
        borderRadius: BorderRadius.all(
          Radius.circular(24),
          // topLeft: Radius.circular(24),
          // bottomLeft: Radius.circular(24),
        ),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        mainAxisSize: MainAxisSize.min,
        children: [
          Center(
            child: Container(
              width: 56,
              height: 56,
              decoration: BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.circular(28),
              ),
              padding: const EdgeInsets.all(7),
              child: Image.network(
                'https://dekelkpmdmskcewkwmqb.supabase.co/storage/v1/object/public/logo/glanzlogo.png',
                fit: BoxFit.contain,
              ),
            ),
          ),
          const SizedBox(height: 24),
          const Text(
            'Glanz Vendor',
            style: TextStyle(
              color: Colors.white,
              fontSize: 24,
              fontWeight: FontWeight.bold,
            ),
          ),
          const SizedBox(height: 4),
          const Text(
            'Vendor Portal',
            style: TextStyle(color: Color(0xCCFFFFFF), fontSize: 13),
          ),
          const SizedBox(height: 24),
          const _FeatureList(),
        ],
      ),
    );
  }

  Widget _buildFormPanel(VendorAuthState authState) {
    Widget content;
    switch (_view) {
      case _LoginView.forgotEmail:
        content = _ForgotEmailView(
          formKey: _forgotEmailFormKey,
          emailController: _forgotEmailController,
          isLoading: authState.isLoading,
          onSubmit: _handleSendOtp,
          onBackToLogin: _goBackToLogin,
        );
        break;
      case _LoginView.forgotOtp:
        content = _ForgotOtpView(
          formKey: _otpFormKey,
          otpController: _otpController,
          isLoading: authState.isLoading,
          email: _forgotEmailController.text,
          onSubmit: _handleVerifyOtp,
          onBackToLogin: _goBackToLogin,
          onResend: _handleSendOtp,
        );
        break;
      case _LoginView.forgotReset:
        content = _ForgotResetView(
          formKey: _resetFormKey,
          newPasswordController: _newPasswordController,
          confirmPasswordController: _confirmPasswordController,
          showNewPassword: _showNewPassword,
          showConfirmPassword: _showConfirmPassword,
          isLoading: authState.isLoading,
          onToggleNewPassword: () {
            setState(() => _showNewPassword = !_showNewPassword);
          },
          onToggleConfirmPassword: () {
            setState(() => _showConfirmPassword = !_showConfirmPassword);
          },
          onSubmit: _handleResetPassword,
          onBackToLogin: _goBackToLogin,
        );
        break;
      case _LoginView.login:
        content = _LoginFormView(
          formKey: _loginFormKey,
          emailController: _loginEmailController,
          passwordController: _loginPasswordController,
          showPassword: _showPassword,
          isLoading: authState.isLoading,
          onTogglePassword: () {
            setState(() => _showPassword = !_showPassword);
          },
          onSubmit: _handleLogin,
          onGoogleSignIn: _handleGoogleLogin,
          onForgotPassword: () {
            setState(() {
              _view = _LoginView.forgotEmail;
            });
          },
        );
        break;
    }

    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 32),
      child: Center(
        child: ConstrainedBox(
          constraints: const BoxConstraints(maxWidth: 360),
          child: content,
        ),
      ),
    );
  }
}

class _FeatureList extends StatelessWidget {
  const _FeatureList();

  static const _features = [
    'Secure Authentication',
    'Your Store Dashboard',
    'Order Management',
  ];

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        for (final label in _features) ...[
          Row(
            children: [
              Container(
                width: 24,
                height: 24,
                decoration: BoxDecoration(
                  color: Colors.white.withValues(alpha: 0.2),
                  borderRadius: BorderRadius.circular(12),
                ),
                child: const Icon(Icons.check, size: 16, color: Colors.white),
              ),
              const SizedBox(width: 8),
              Flexible(
                child: Text(
                  label,
                  style: const TextStyle(
                    color: Colors.white,
                    fontSize: 13,
                    fontWeight: FontWeight.w500,
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 12),
        ],
      ],
    );
  }
}

class _LoginFormView extends StatelessWidget {
  const _LoginFormView({
    required this.formKey,
    required this.emailController,
    required this.passwordController,
    required this.showPassword,
    required this.isLoading,
    required this.onTogglePassword,
    required this.onSubmit,
    required this.onGoogleSignIn,
    required this.onForgotPassword,
  });

  final GlobalKey<FormState> formKey;
  final TextEditingController emailController;
  final TextEditingController passwordController;
  final bool showPassword;
  final bool isLoading;
  final VoidCallback onTogglePassword;
  final Future<void> Function() onSubmit;
  final Future<void> Function() onGoogleSignIn;
  final VoidCallback onForgotPassword;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      mainAxisSize: MainAxisSize.min,
      children: [
        const Text(
          'Welcome Back',
          style: TextStyle(
            fontSize: 22,
            fontWeight: FontWeight.bold,
            color: Color(0xFF202223), // --admin-text
          ),
        ),
        const SizedBox(height: 4),
        const Text(
          'Sign in to access your vendor dashboard!',
          style: TextStyle(
            fontSize: 13,
            color: Color(0xFF6D7175), // --admin-text-muted
          ),
        ),
        const SizedBox(height: 24),
        Form(
          key: formKey,
          child: Column(
            children: [
              TextFormField(
                controller: emailController,
                keyboardType: TextInputType.emailAddress,
                decoration: const InputDecoration(
                  labelText: 'Email address',
                  prefixIcon: Icon(Icons.email_outlined),
                ),
                validator: (value) {
                  if (value == null || value.trim().isEmpty) {
                    return 'Please enter your email';
                  }
                  if (!value.contains('@')) {
                    return 'Please enter a valid email';
                  }
                  return null;
                },
              ),
              const SizedBox(height: 16),
              TextFormField(
                controller: passwordController,
                obscureText: !showPassword,
                decoration: InputDecoration(
                  labelText: 'Password',
                  prefixIcon: const Icon(Icons.lock_outline),
                  suffixIcon: IconButton(
                    icon: Icon(
                      showPassword
                          ? Icons.visibility_off_outlined
                          : Icons.visibility_outlined,
                    ),
                    onPressed: isLoading ? null : onTogglePassword,
                  ),
                ),
                validator: (value) {
                  if (value == null || value.isEmpty) {
                    return 'Please enter your password';
                  }
                  return null;
                },
              ),
              Align(
                alignment: Alignment.centerRight,
                child: TextButton(
                  onPressed: isLoading ? null : onForgotPassword,
                  child: const Text('Forgot password?'),
                ),
              ),
              const SizedBox(height: 8),
              SizedBox(
                width: double.infinity,
                child: FilledButton(
                  onPressed: isLoading ? null : onSubmit,
                  child: isLoading
                      ? const SizedBox(
                          width: 18,
                          height: 18,
                          child: CircularProgressIndicator(strokeWidth: 2),
                        )
                      : const Text('Sign in'),
                ),
              ),
              const SizedBox(height: 16),
              Row(
                children: [
                  Expanded(child: Divider(color: Colors.grey.shade300)),
                  Padding(
                    padding: const EdgeInsets.symmetric(horizontal: 16),
                    child: Text(
                      'or',
                      style: TextStyle(
                        color: Colors.grey.shade500,
                        fontSize: 14,
                      ),
                    ),
                  ),
                  Expanded(child: Divider(color: Colors.grey.shade300)),
                ],
              ),
              const SizedBox(height: 16),
              SizedBox(
                width: double.infinity,
                child: OutlinedButton(
                  onPressed: isLoading ? null : onGoogleSignIn,
                  style: OutlinedButton.styleFrom(
                    padding: const EdgeInsets.symmetric(vertical: 16),
                    side: BorderSide(color: Colors.grey.shade300, width: 2),
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(12),
                    ),
                  ),
                  child: Row(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      Image.network(
                        'https://upload.wikimedia.org/wikipedia/commons/thumb/c/c1/Google_%22G%22_logo.svg/1200px-Google_%22G%22_logo.svg.png',
                        height: 20,
                      ),
                      const SizedBox(width: 12),
                      const Text(
                        'Continue with Google',
                        style: TextStyle(
                          fontSize: 16,
                          fontWeight: FontWeight.w600,
                          color: Color(0xFF374151),
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            ],
          ),
        ),
      ],
    );
  }
}

class _ForgotEmailView extends StatelessWidget {
  const _ForgotEmailView({
    required this.formKey,
    required this.emailController,
    required this.isLoading,
    required this.onSubmit,
    required this.onBackToLogin,
  });

  final GlobalKey<FormState> formKey;
  final TextEditingController emailController;
  final bool isLoading;
  final Future<void> Function() onSubmit;
  final VoidCallback onBackToLogin;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      mainAxisSize: MainAxisSize.min,
      children: [
        const SizedBox(height: 4),
        const Text(
          'Forgot password?',
          style: TextStyle(
            fontSize: 20,
            fontWeight: FontWeight.bold,
            color: Color(0xFF202223),
          ),
        ),
        const SizedBox(height: 4),
        const Text(
          'Enter your email to receive a verification code.',
          style: TextStyle(fontSize: 13, color: Color(0xFF6D7175)),
        ),
        const SizedBox(height: 24),
        Form(
          key: formKey,
          child: Column(
            children: [
              TextFormField(
                controller: emailController,
                keyboardType: TextInputType.emailAddress,
                decoration: const InputDecoration(labelText: 'Email address'),
                validator: (value) {
                  if (value == null || value.trim().isEmpty) {
                    return 'Please enter your email';
                  }
                  if (!value.contains('@')) {
                    return 'Please enter a valid email';
                  }
                  return null;
                },
              ),
              const SizedBox(height: 16),
              SizedBox(
                width: double.infinity,
                child: FilledButton(
                  onPressed: isLoading ? null : onSubmit,
                  child: isLoading
                      ? const SizedBox(
                          width: 18,
                          height: 18,
                          child: CircularProgressIndicator(strokeWidth: 2),
                        )
                      : const Text('Send code'),
                ),
              ),
            ],
          ),
        ),
        TextButton(
          onPressed: isLoading ? null : onBackToLogin,
          child: const Text('← Back to login'),
        ),
      ],
    );
  }
}

class _ForgotOtpView extends StatelessWidget {
  const _ForgotOtpView({
    required this.formKey,
    required this.otpController,
    required this.isLoading,
    required this.email,
    required this.onSubmit,
    required this.onBackToLogin,
    required this.onResend,
  });

  final GlobalKey<FormState> formKey;
  final TextEditingController otpController;
  final bool isLoading;
  final String email;
  final Future<void> Function() onSubmit;
  final VoidCallback onBackToLogin;
  final Future<void> Function() onResend;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      mainAxisSize: MainAxisSize.min,
      children: [
        const Text(
          'Enter verification code',
          style: TextStyle(
            fontSize: 20,
            fontWeight: FontWeight.bold,
            color: Color(0xFF202223),
          ),
        ),
        const SizedBox(height: 4),
        Text(
          'We sent a code to $email',
          style: const TextStyle(fontSize: 13, color: Color(0xFF6D7175)),
        ),
        const SizedBox(height: 24),
        Form(
          key: formKey,
          child: Column(
            children: [
              TextFormField(
                controller: otpController,
                maxLength: 6,
                keyboardType: TextInputType.number,
                textAlign: TextAlign.center,
                decoration: const InputDecoration(
                  labelText: 'Verification code',
                  counterText: '',
                ),
                inputFormatters: [FilteringTextInputFormatter.digitsOnly],
                validator: (value) {
                  if (value == null || value.trim().length != 6) {
                    return 'Enter the 6-digit code';
                  }
                  return null;
                },
              ),
              const SizedBox(height: 16),
              SizedBox(
                width: double.infinity,
                child: FilledButton(
                  onPressed: isLoading ? null : onSubmit,
                  child: isLoading
                      ? const SizedBox(
                          width: 18,
                          height: 18,
                          child: CircularProgressIndicator(strokeWidth: 2),
                        )
                      : const Text('Verify code'),
                ),
              ),
            ],
          ),
        ),
        const SizedBox(height: 8),
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            TextButton(
              onPressed: isLoading ? null : onBackToLogin,
              child: const Text('← Back to login'),
            ),
            TextButton(
              onPressed: isLoading ? null : onResend,
              child: const Text('Resend OTP'),
            ),
          ],
        ),
      ],
    );
  }
}

class _ForgotResetView extends StatelessWidget {
  const _ForgotResetView({
    required this.formKey,
    required this.newPasswordController,
    required this.confirmPasswordController,
    required this.showNewPassword,
    required this.showConfirmPassword,
    required this.isLoading,
    required this.onToggleNewPassword,
    required this.onToggleConfirmPassword,
    required this.onSubmit,
    required this.onBackToLogin,
  });

  final GlobalKey<FormState> formKey;
  final TextEditingController newPasswordController;
  final TextEditingController confirmPasswordController;
  final bool showNewPassword;
  final bool showConfirmPassword;
  final bool isLoading;
  final VoidCallback onToggleNewPassword;
  final VoidCallback onToggleConfirmPassword;
  final Future<void> Function() onSubmit;
  final VoidCallback onBackToLogin;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      mainAxisSize: MainAxisSize.min,
      children: [
        const Text(
          'Reset your password',
          style: TextStyle(
            fontSize: 20,
            fontWeight: FontWeight.bold,
            color: Color(0xFF202223),
          ),
        ),
        const SizedBox(height: 4),
        const Text(
          'Enter your new password.',
          style: TextStyle(fontSize: 13, color: Color(0xFF6D7175)),
        ),
        const SizedBox(height: 24),
        Form(
          key: formKey,
          child: Column(
            children: [
              TextFormField(
                controller: newPasswordController,
                obscureText: !showNewPassword,
                decoration: InputDecoration(
                  labelText: 'New password',
                  suffixIcon: IconButton(
                    icon: Icon(
                      showNewPassword
                          ? Icons.visibility_off_outlined
                          : Icons.visibility_outlined,
                    ),
                    onPressed: isLoading ? null : onToggleNewPassword,
                  ),
                ),
                validator: (value) {
                  if (value == null || value.isEmpty) {
                    return 'Enter a new password';
                  }
                  if (value.length < 8) {
                    return 'Password must be at least 8 characters';
                  }
                  return null;
                },
              ),
              const SizedBox(height: 16),
              TextFormField(
                controller: confirmPasswordController,
                obscureText: !showConfirmPassword,
                decoration: InputDecoration(
                  labelText: 'Confirm password',
                  suffixIcon: IconButton(
                    icon: Icon(
                      showConfirmPassword
                          ? Icons.visibility_off_outlined
                          : Icons.visibility_outlined,
                    ),
                    onPressed: isLoading ? null : onToggleConfirmPassword,
                  ),
                ),
                validator: (value) {
                  if (value == null || value.isEmpty) {
                    return 'Confirm your new password';
                  }
                  return null;
                },
              ),
              const SizedBox(height: 16),
              SizedBox(
                width: double.infinity,
                child: FilledButton(
                  onPressed: isLoading ? null : onSubmit,
                  child: isLoading
                      ? const SizedBox(
                          width: 18,
                          height: 18,
                          child: CircularProgressIndicator(strokeWidth: 2),
                        )
                      : const Text('Reset password'),
                ),
              ),
            ],
          ),
        ),
        TextButton(
          onPressed: isLoading ? null : onBackToLogin,
          child: const Text('← Back to login'),
        ),
      ],
    );
  }
}
