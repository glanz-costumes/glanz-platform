import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../controllers/members_controller.dart';

class MembersScreen extends ConsumerStatefulWidget {
  const MembersScreen({super.key});

  @override
  ConsumerState<MembersScreen> createState() => _MembersScreenState();
}

class _MembersScreenState extends ConsumerState<MembersScreen> {
  @override
  void initState() {
    super.initState();
    Future.microtask(() {
      if (!mounted) return;
      ref.read(membersControllerProvider.notifier).load();
    });
  }

  @override
  Widget build(BuildContext context) {
    final state = ref.watch(membersControllerProvider);
    final controller = ref.read(membersControllerProvider.notifier);

    final canManage =
        state.currentUserRole == 'owner' || state.currentUserRole == 'admin';

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Padding(
          padding: const EdgeInsets.all(16),
          child: Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              const Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    'Team members',
                    style: TextStyle(
                      fontSize: 20,
                      fontWeight: FontWeight.w600,
                      color: Color(0xFF202223),
                    ),
                  ),
                  SizedBox(height: 4),
                  Text(
                    'Manage who can access your vendor portal',
                    style: TextStyle(
                      fontSize: 13,
                      color: Color(0xFF6D7175),
                    ),
                  ),
                ],
              ),
              if (canManage)
                FilledButton.icon(
                  onPressed: () => _showAddMemberDialog(context, controller),
                  icon: const Icon(Icons.person_add_alt_1_outlined),
                  label: const Text('Add member'),
                ),
            ],
          ),
        ),
        Expanded(
          child: state.isLoading && state.members.isEmpty
              ? const Center(
                  child: CircularProgressIndicator(strokeWidth: 2),
                )
              : ListView.separated(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 16,
                    vertical: 8,
                  ),
                  itemCount: state.members.length,
                  separatorBuilder: (_, __) => const SizedBox(height: 8),
                  itemBuilder: (context, index) {
                    final m = state.members[index];
                    return Card(
                      elevation: 0,
                      margin: EdgeInsets.zero,
                      shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(12),
                        side: const BorderSide(color: Color(0xFFE1E3E5)),
                      ),
                      child: ListTile(
                        title: Text(
                          m.fullName?.isNotEmpty == true
                              ? m.fullName!
                              : m.email,
                          style: const TextStyle(
                            fontWeight: FontWeight.w500,
                            color: Color(0xFF202223),
                          ),
                        ),
                        subtitle: Text(
                          m.role,
                          style: const TextStyle(
                            fontSize: 12,
                            color: Color(0xFF6D7175),
                          ),
                        ),
                        trailing: canManage && m.role != 'owner'
                            ? IconButton(
                                icon: const Icon(
                                  Icons.delete_outline,
                                  color: Color(0xFFDC2626),
                                ),
                                onPressed: () async {
                                  final confirm = await showDialog<bool>(
                                    context: context,
                                    builder: (context) => AlertDialog(
                                      title: const Text('Remove member?'),
                                      content: Text(
                                        'Are you sure you want to remove ${m.fullName ?? m.email}?',
                                      ),
                                      actions: [
                                        TextButton(
                                          onPressed: () =>
                                              Navigator.pop(context, false),
                                          child: const Text('Cancel'),
                                        ),
                                        TextButton(
                                          onPressed: () =>
                                              Navigator.pop(context, true),
                                          child: const Text(
                                            'Remove',
                                            style: TextStyle(
                                              color: Color(0xFFDC2626),
                                            ),
                                          ),
                                        ),
                                      ],
                                    ),
                                  );
                                  if (confirm == true) {
                                    await controller.removeMember(m.id);
                                  }
                                },
                              )
                            : null,
                      ),
                    );
                  },
                ),
        ),
      ],
    );
  }

  Future<void> _showAddMemberDialog(
    BuildContext context,
    MembersController controller,
  ) async {
    final emailController = TextEditingController();
    String role = 'basic';

    await showDialog<void>(
      context: context,
      builder: (context) {
        return AlertDialog(
          title: const Text('Add team member'),
          content: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              TextField(
                controller: emailController,
                keyboardType: TextInputType.emailAddress,
                decoration: const InputDecoration(
                  labelText: 'Email',
                ),
              ),
              const SizedBox(height: 12),
              DropdownButtonFormField<String>(
                value: role,
                items: const [
                  DropdownMenuItem(
                    value: 'basic',
                    child: Text('Basic'),
                  ),
                  DropdownMenuItem(
                    value: 'admin',
                    child: Text('Admin'),
                  ),
                ],
                onChanged: (value) {
                  role = value ?? 'basic';
                },
                decoration: const InputDecoration(
                  labelText: 'Role',
                ),
              ),
            ],
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.pop(context),
              child: const Text('Cancel'),
            ),
            TextButton(
              onPressed: () async {
                final email = emailController.text.trim();
                if (email.isEmpty || !email.contains('@')) {
                  return;
                }
                final ok = await controller.addMember(email, role);
                if (ok && context.mounted) {
                  Navigator.pop(context);
                }
              },
              child: const Text('Add'),
            ),
          ],
        );
      },
    );
  }
}

