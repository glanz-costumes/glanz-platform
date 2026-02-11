import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../core/utils/network_errors.dart';
import '../../auth/controllers/vendor_auth_controller.dart';
import '../controllers/members_controller.dart';
import '../models/member_models.dart';

class MembersScreen extends ConsumerStatefulWidget {
  const MembersScreen({super.key});

  @override
  ConsumerState<MembersScreen> createState() => _MembersScreenState();
}

class _MembersScreenState extends ConsumerState<MembersScreen> {
  MembersAddMemberNotifier? _addMemberNotifier;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (!mounted) return;
      ref.read(membersControllerProvider.notifier).load();
    });
  }

  @override
  void dispose() {
    final notifier = _addMemberNotifier;
    if (notifier != null) {
      WidgetsBinding.instance.addPostFrameCallback((_) {
        notifier.setCallback(null);
      });
    }
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final state = ref.watch(membersControllerProvider);
    final controller = ref.read(membersControllerProvider.notifier);
    final authState = ref.watch(vendorAuthControllerProvider);
    final isOwner = state.currentUserRole == 'owner';

    // Register FAB callback when owner (FAB is in dashboard shell).
    // Defer to avoid modifying provider during build.
    _addMemberNotifier ??= ref.read(membersAddMemberProvider.notifier);
    Future(() {
      if (!mounted) return;
      _addMemberNotifier!.setCallback(
        isOwner ? () => _showAddMemberDialog(context, controller) : null,
      );
    });

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        if (!isOwner)
          Padding(
            padding: const EdgeInsets.all(16),
            child: _RoleInfoBanner(),
          ),
        Expanded(
          child: state.isLoading && state.members.isEmpty
              ? const Center(
                  child: CircularProgressIndicator(strokeWidth: 2),
                )
              : state.errorMessage != null && state.members.isEmpty
                  ? _ErrorState(
                      message: state.errorMessage!,
                      onRetry: () => controller.load(),
                    )
                  : state.members.isEmpty
                      ? _EmptyState(
                          isOwner: isOwner,
                          onAddFirst: () =>
                              _showAddMemberDialog(context, controller),
                        )
                      : ListView.separated(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 16,
                        vertical: 8,
                      ),
                      itemCount: state.members.length,
                      separatorBuilder: (context, index) =>
                          const SizedBox(height: 8),
                      itemBuilder: (context, index) {
                        final m = state.members[index];
                        return _MemberCard(
                          member: m,
                          isOwner: isOwner,
                          isCurrentUser: _isCurrentUserByEmail(m, authState),
                          onEdit: () => _showEditMemberDialog(
                            context,
                            controller,
                            m,
                          ),
                          onRemove: () => _showDeleteConfirmDialog(
                            context,
                            controller,
                            m,
                          ),
                        );
                      },
                    ),
        ),
      ],
    );
  }

  bool _isCurrentUserByEmail(VendorMember m, VendorAuthState auth) {
    final email = auth.user?.email;
    return email != null &&
        email.toLowerCase() == m.email.toLowerCase();
  }

  Future<void> _showEditMemberDialog(
    BuildContext context,
    MembersController controller,
    VendorMember member,
  ) async {
    final messenger = ScaffoldMessenger.of(context);
    final updates = await showDialog<
        ({String? role, String? email, String? fullName, String? password})?>(
      context: context,
      builder: (context) => _EditMemberDialog(member: member),
    );
    if (updates == null || !mounted) return;
    final ok = await controller.updateMember(
      member.id,
      role: updates.role,
      email: updates.email,
      fullName: updates.fullName,
      password: updates.password,
    );
    if (!mounted) return;
    if (ok) {
      messenger.showSnackBar(
        const SnackBar(content: Text('Member updated successfully')),
      );
    } else {
      final err = ref.read(membersControllerProvider).errorMessage;
      if (err != null) {
        messenger.showSnackBar(
          SnackBar(
            content: Text(userFriendlyNetworkMessage(Exception(err))),
            backgroundColor: Colors.red,
          ),
        );
      }
    }
  }

  Future<void> _showDeleteConfirmDialog(
    BuildContext context,
    MembersController controller,
    VendorMember member,
  ) async {
    final messenger = ScaffoldMessenger.of(context);
    final confirm = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        title: const Text('Remove Team Member?'),
        content: Text(
          '${member.fullName ?? member.email} will no longer have access to your store. This action cannot be undone.',
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context, false),
            child: const Text('Cancel'),
          ),
          FilledButton(
            onPressed: () => Navigator.pop(context, true),
            style: FilledButton.styleFrom(
              backgroundColor: const Color(0xFFDC2626),
            ),
            child: const Text('Remove'),
          ),
        ],
      ),
    );
    if (confirm != true || !mounted) return;
    await controller.removeMember(member.id);
    if (!mounted) return;
    messenger.showSnackBar(
      const SnackBar(content: Text('Member removed successfully')),
    );
  }

  Future<void> _showAddMemberDialog(
    BuildContext context,
    MembersController controller,
  ) async {
    final messenger = ScaffoldMessenger.of(context);
    final result = await showDialog<
        ({String email, String role, String fullName, String password})?>(
      context: context,
      builder: (context) => const _AddMemberModal(),
    );
    if (result == null || !mounted) return;
    final ok = await controller.addMember(
      email: result.email,
      role: result.role,
      fullName: result.fullName.isNotEmpty ? result.fullName : null,
      password: result.password.isNotEmpty ? result.password : null,
    );
    if (!mounted) return;
    if (ok) {
      messenger.showSnackBar(
        const SnackBar(content: Text('Member added successfully')),
      );
    } else {
      final err = ref.read(membersControllerProvider).errorMessage;
      if (err != null) {
        messenger.showSnackBar(
          SnackBar(
            content: Text(userFriendlyNetworkMessage(Exception(err))),
            backgroundColor: Colors.red,
          ),
        );
      }
    }
  }
}

class _ErrorState extends StatelessWidget {
  const _ErrorState({
    required this.message,
    required this.onRetry,
  });

  final String message;
  final VoidCallback onRetry;

  @override
  Widget build(BuildContext context) {
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(32),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Icon(
              Icons.error_outline,
              size: 64,
              color: Colors.red[300],
            ),
            const SizedBox(height: 16),
            const Text(
              'Failed to load team members',
              style: TextStyle(
                fontSize: 18,
                fontWeight: FontWeight.w600,
                color: Color(0xFF202223),
              ),
            ),
            const SizedBox(height: 8),
            Text(
              message,
              textAlign: TextAlign.center,
              style: TextStyle(
                fontSize: 14,
                color: Colors.grey[600],
              ),
            ),
            const SizedBox(height: 24),
            FilledButton.icon(
              onPressed: onRetry,
              icon: const Icon(Icons.refresh, size: 20),
              label: const Text('Retry'),
            ),
          ],
        ),
      ),
    );
  }
}

class _RoleInfoBanner extends StatelessWidget {
  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: const Color(0xFFE2E8F0)),
      ),
      child: Row(
        children: [
          Icon(
            Icons.info_outline,
            size: 20,
            color: Colors.grey[600],
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Text(
              'Only the store owner can add, edit, or remove team members.',
              style: TextStyle(
                fontSize: 14,
                color: Colors.grey[700],
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _EmptyState extends StatelessWidget {
  const _EmptyState({
    required this.isOwner,
    required this.onAddFirst,
  });

  final bool isOwner;
  final VoidCallback onAddFirst;

  @override
  Widget build(BuildContext context) {
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(32),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Icon(
              Icons.people_outline,
              size: 64,
              color: Colors.grey[400],
            ),
            const SizedBox(height: 16),
            const Text(
              'No team members yet',
              style: TextStyle(
                fontSize: 18,
                fontWeight: FontWeight.w600,
                color: Color(0xFF202223),
              ),
            ),
            const SizedBox(height: 8),
            Text(
              'Add team members to help manage your store',
              textAlign: TextAlign.center,
              style: TextStyle(
                fontSize: 14,
                color: Colors.grey[600],
              ),
            ),
            if (isOwner) ...[
              const SizedBox(height: 24),
              FilledButton.icon(
                onPressed: onAddFirst,
                icon: const Icon(Icons.add, size: 20),
                label: const Text('Add Your First Team Member'),
                style: FilledButton.styleFrom(
                  backgroundColor: const Color(0xFF2563EB),
                ),
              ),
            ],
          ],
        ),
      ),
    );
  }
}

class _MemberCard extends StatelessWidget {
  const _MemberCard({
    required this.member,
    required this.isOwner,
    required this.isCurrentUser,
    required this.onEdit,
    required this.onRemove,
  });

  final VendorMember member;
  final bool isOwner;
  final bool isCurrentUser;
  final VoidCallback onEdit;
  final VoidCallback onRemove;

  @override
  Widget build(BuildContext context) {
    final initial = (member.fullName?.isNotEmpty == true
            ? member.fullName![0]
            : member.email.isNotEmpty
                ? member.email[0]
                : '?')
        .toUpperCase();

    return Card(
      elevation: 0,
      margin: EdgeInsets.zero,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(12),
        side: const BorderSide(color: Color(0xFFE1E3E5)),
      ),
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            CircleAvatar(
              radius: 24,
              backgroundColor: const Color(0xFF2563EB),
              child: Text(
                initial,
                style: const TextStyle(
                  color: Colors.white,
                  fontWeight: FontWeight.w600,
                  fontSize: 18,
                ),
              ),
            ),
            const SizedBox(width: 16),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    member.fullName?.isNotEmpty == true
                        ? member.fullName!
                        : 'Unknown User',
                    style: const TextStyle(
                      fontWeight: FontWeight.w600,
                      fontSize: 15,
                      color: Color(0xFF202223),
                    ),
                  ),
                  const SizedBox(height: 2),
                  Text(
                    member.email,
                    style: const TextStyle(
                      fontSize: 13,
                      color: Color(0xFF6D7175),
                    ),
                  ),
                  const SizedBox(height: 8),
                  Wrap(
                    spacing: 8,
                    runSpacing: 4,
                    crossAxisAlignment: WrapCrossAlignment.center,
                    children: [
                      _RoleBadge(role: member.role),
                      if (member.createdAt != null)
                        Text(
                          _formatDate(member.createdAt!),
                          style: const TextStyle(
                            fontSize: 12,
                            color: Color(0xFF6D7175),
                          ),
                        ),
                      if (isCurrentUser)
                        Text(
                          '(You)',
                          style: TextStyle(
                            fontSize: 12,
                            color: Colors.grey[600],
                          ),
                        ),
                    ],
                  ),
                ],
              ),
            ),
            if (isOwner && member.role != 'owner')
              Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  IconButton(
                    icon: const Icon(Icons.edit_outlined, size: 20),
                    onPressed: onEdit,
                    tooltip: 'Edit role',
                  ),
                  IconButton(
                    icon: const Icon(Icons.delete_outline, size: 20),
                    color: const Color(0xFFDC2626),
                    onPressed: onRemove,
                    tooltip: 'Remove member',
                  ),
                ],
              ),
          ],
        ),
      ),
    );
  }

  String _formatDate(DateTime d) {
    const months = [
      'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
      'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'
    ];
    return '${d.day} ${months[d.month - 1]} ${d.year}';
  }
}

class _RoleBadge extends StatelessWidget {
  const _RoleBadge({required this.role});

  final String role;

  @override
  Widget build(BuildContext context) {
    final (bg, fg) = _roleColors(role);
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
      decoration: BoxDecoration(
        color: bg,
        borderRadius: BorderRadius.circular(20),
      ),
      child: Text(
        role.toUpperCase(),
        style: TextStyle(
          fontSize: 11,
          fontWeight: FontWeight.w600,
          color: fg,
        ),
      ),
    );
  }

  (Color, Color) _roleColors(String role) {
    switch (role.toLowerCase()) {
      case 'owner':
        return (const Color(0xFF2563EB), Colors.white);
      case 'admin':
        return (const Color(0xFFF59E0B), Colors.white);
      default:
        return (const Color(0xFFE2E8F0), const Color(0xFF64748B));
    }
  }
}

class _AddMemberModal extends StatefulWidget {
  const _AddMemberModal();

  @override
  State<_AddMemberModal> createState() => _AddMemberModalState();
}

class _AddMemberModalState extends State<_AddMemberModal> {
  final _emailController = TextEditingController();
  final _fullNameController = TextEditingController();
  final _passwordController = TextEditingController();
  String _role = 'basic';
  bool _obscurePassword = true;

  @override
  void dispose() {
    _emailController.dispose();
    _fullNameController.dispose();
    _passwordController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return AlertDialog(
      title: const Text('Add Team Member'),
      content: SingleChildScrollView(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            TextField(
              controller: _emailController,
              keyboardType: TextInputType.emailAddress,
              decoration: const InputDecoration(
                labelText: 'Email Address *',
                hintText: "Enter member's email",
              ),
            ),
            const SizedBox(height: 16),
            TextField(
              controller: _fullNameController,
              decoration: const InputDecoration(
                labelText: 'Full Name *',
                hintText: 'Enter full name',
              ),
            ),
            const SizedBox(height: 4),
            Text(
              'Required for creating the user account',
              style: TextStyle(fontSize: 11, color: Colors.grey[600]),
            ),
            const SizedBox(height: 16),
            TextField(
              controller: _passwordController,
              obscureText: _obscurePassword,
              decoration: InputDecoration(
                labelText: 'Password *',
                hintText: 'Min 6 characters',
                suffixIcon: IconButton(
                  icon: Icon(
                    _obscurePassword ? Icons.visibility_off : Icons.visibility,
                    color: Colors.grey[600],
                  ),
                  onPressed: () => setState(() => _obscurePassword = !_obscurePassword),
                ),
              ),
            ),
            const SizedBox(height: 4),
            Text(
              'Minimum 6 characters required for new users',
              style: TextStyle(fontSize: 11, color: Colors.grey[600]),
            ),
            const SizedBox(height: 16),
            DropdownButtonFormField<String>(
              value: _role,
              isExpanded: true,
              items: const [
                DropdownMenuItem(
                  value: 'basic',
                  child: Text('Basic - Limited access'),
                ),
                DropdownMenuItem(
                  value: 'admin',
                  child: Text(
                    'Admin - Full access (except member management)',
                  ),
                ),
              ],
              onChanged: (v) => setState(() => _role = v ?? 'basic'),
              decoration: const InputDecoration(labelText: 'Role'),
            ),
          ],
        ),
      ),
      actions: [
        TextButton(
          onPressed: () => Navigator.pop(context),
          child: const Text('Cancel'),
        ),
        FilledButton(
          onPressed: () {
            final email = _emailController.text.trim();
            final fullName = _fullNameController.text.trim();
            final password = _passwordController.text;

            if (email.isEmpty || !email.contains('@')) return;
            if (fullName.isEmpty) {
              ScaffoldMessenger.of(context).showSnackBar(
                const SnackBar(content: Text('Full name is required')),
              );
              return;
            }
            if (password.length < 6) {
              ScaffoldMessenger.of(context).showSnackBar(
                const SnackBar(
                  content: Text(
                    'Password is required and must be at least 6 characters',
                  ),
                ),
              );
              return;
            }
            Navigator.pop(context, (
              email: email,
              role: _role,
              fullName: fullName,
              password: password,
            ));
          },
          child: const Text('Add Member'),
        ),
      ],
    );
  }
}

class _EditMemberDialog extends StatefulWidget {
  const _EditMemberDialog({required this.member});

  final VendorMember member;

  @override
  State<_EditMemberDialog> createState() => _EditMemberDialogState();
}

class _EditMemberDialogState extends State<_EditMemberDialog> {
  late TextEditingController _emailController;
  late TextEditingController _fullNameController;
  late TextEditingController _passwordController;
  late String _role;

  @override
  void initState() {
    super.initState();
    _emailController = TextEditingController(
      text: widget.member.email,
    );
    _fullNameController = TextEditingController(
      text: widget.member.fullName ?? '',
    );
    _passwordController = TextEditingController();
    _role = widget.member.role == 'owner' ? 'admin' : widget.member.role;
  }

  bool _obscurePassword = true;

  @override
  void dispose() {
    _emailController.dispose();
    _fullNameController.dispose();
    _passwordController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return AlertDialog(
      title: const Text('Edit Team Member'),
      content: SingleChildScrollView(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            TextField(
              controller: _emailController,
              keyboardType: TextInputType.emailAddress,
              readOnly: widget.member.role == 'owner',
              decoration: const InputDecoration(
                labelText: 'Email Address',
              ),
            ),
            const SizedBox(height: 16),
            TextField(
              controller: _fullNameController,
              decoration: const InputDecoration(labelText: 'Full Name'),
            ),
            const SizedBox(height: 16),
            TextField(
              controller: _passwordController,
              obscureText: _obscurePassword,
              decoration: InputDecoration(
                labelText: 'New Password',
                hintText: 'Leave empty to keep current',
                suffixIcon: IconButton(
                  icon: Icon(
                    _obscurePassword ? Icons.visibility_off : Icons.visibility,
                    color: Colors.grey[600],
                  ),
                  onPressed: () => setState(() => _obscurePassword = !_obscurePassword),
                ),
              ),
            ),
            const SizedBox(height: 4),
            Text(
              'Min 6 characters. Leave empty to keep current password.',
              style: TextStyle(fontSize: 11, color: Colors.grey[600]),
            ),
            if (widget.member.role != 'owner') ...[
              const SizedBox(height: 16),
              DropdownButtonFormField<String>(
                value: _role == 'owner' ? 'basic' : _role,
                isExpanded: true,
                items: const [
                  DropdownMenuItem(
                    value: 'basic',
                    child: Text('Basic - Limited access'),
                  ),
                  DropdownMenuItem(
                    value: 'admin',
                    child: Text(
                      'Admin - Full access (except member management)',
                    ),
                  ),
                ],
                onChanged: (v) => setState(() => _role = v ?? 'basic'),
                decoration: const InputDecoration(labelText: 'Role'),
              ),
            ],
          ],
        ),
      ),
      actions: [
        TextButton(
          onPressed: () => Navigator.pop(context),
          child: const Text('Cancel'),
        ),
        FilledButton(
          onPressed: () {
            final password = _passwordController.text;
            if (password.isNotEmpty && password.length < 6) {
              ScaffoldMessenger.of(context).showSnackBar(
                const SnackBar(
                  content: Text(
                    'Password must be at least 6 characters',
                  ),
                ),
              );
              return;
            }
            Navigator.pop(context, (
              role: _role != widget.member.role ? _role : null,
              email: _emailController.text.trim() != widget.member.email
                  ? _emailController.text.trim()
                  : null,
              fullName: _fullNameController.text.trim() != (widget.member.fullName ?? '')
                  ? _fullNameController.text.trim()
                  : null,
              password: password.isNotEmpty ? password : null,
            ));
          },
          child: const Text('Save Changes'),
        ),
      ],
    );
  }
}
