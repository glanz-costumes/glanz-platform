import 'dart:io';
import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:image_picker/image_picker.dart';
import 'package:go_router/go_router.dart';
import '../../logic/category_provider.dart';
import '../../data/models/category_model.dart';

class CategoriesListTab extends StatefulWidget {
  const CategoriesListTab({super.key});

  @override
  State<CategoriesListTab> createState() => _CategoriesListTabState();
}

class _CategoriesListTabState extends State<CategoriesListTab> {
  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      context.read<CategoryProvider>().fetchCategories();
    });
  }

  void _showAddEditDialog([Category? category]) {
    showDialog(
      context: context,
      builder: (context) => _AddEditCategoryDialog(category: category),
    );
  }

  void _confirmDelete(Category category) {
    showDialog(
      context: context,
      builder: (context) => AlertDialog(
        title: const Text('Delete Category'),
        content: Text('Are you sure you want to delete "${category.name}"? This will also affect subcategories.'),
        actions: [
          TextButton(onPressed: () => Navigator.pop(context), child: const Text('Cancel')),
          TextButton(
            onPressed: () {
              Navigator.pop(context);
              context.read<CategoryProvider>().deleteCategory(category.id);
            },
            child: const Text('Delete', style: TextStyle(color: Colors.red)),
          ),
        ],
      ),
    );
  }

  Widget _buildCategoryTile(Category category) {
    final hasChildren = category.children.isNotEmpty;

    return Theme(
      data: Theme.of(context).copyWith(dividerColor: Colors.transparent),
      child: ExpansionTile(
        key: PageStorageKey<String>(category.id),
        initiallyExpanded: false,
        leading: Container(
          width: 40,
          height: 40,
          decoration: BoxDecoration(
            color: Colors.grey.shade100,
            borderRadius: BorderRadius.circular(8),
            image: category.imageUrl != null
                ? DecorationImage(
                    image: NetworkImage(category.imageUrl!),
                    fit: BoxFit.cover,
                  )
                : null,
          ),
          child: category.imageUrl == null
              ? const Icon(Icons.category_outlined, size: 20, color: Colors.grey)
              : null,
        ),
        title: GestureDetector(
          onTap: () => context.push('/products/category/${category.id}'),
          child: Text(
            '${category.name} (${category.productCount})',
            style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 14, color: Colors.blue),
          ),
        ),
        subtitle: category.description != null 
          ? Text(category.description!, maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 12)) 
          : null,
        trailing: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            IconButton(
              icon: const Icon(Icons.add_circle_outline, size: 20),
              onPressed: () {
                // Pre-select this category as parent
                showDialog(
                  context: context,
                  builder: (context) => _AddEditCategoryDialog(parentId: category.id),
                );
              },
              tooltip: 'Add Subcategory',
            ),
            IconButton(
              icon: const Icon(Icons.edit_outlined, size: 20),
              onPressed: () => _showAddEditDialog(category),
            ),
            IconButton(
              icon: const Icon(Icons.delete_outline, color: Colors.red, size: 20),
              onPressed: () => _confirmDelete(category),
            ),
            if (hasChildren) const Icon(Icons.expand_more),
          ],
        ),
        children: category.children.map((child) => Padding(
          padding: const EdgeInsets.only(left: 16.0),
          child: _buildCategoryTile(child),
        )).toList(),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: Colors.transparent,
      floatingActionButton: FloatingActionButton(
        onPressed: () => _showAddEditDialog(),
        child: const Icon(Icons.add),
      ),
      body: Consumer<CategoryProvider>(
        builder: (context, provider, _) {
          if (provider.isLoading && provider.rootCategories.isEmpty) {
            return const Center(child: CircularProgressIndicator());
          }

          if (provider.error != null) {
            return Center(child: Text('Error: ${provider.error}'));
          }

          if (provider.rootCategories.isEmpty) {
            return const Center(child: Text('No categories found'));
          }

          return RefreshIndicator(
            onRefresh: () async => provider.fetchCategories(),
            child: ListView.builder(
              padding: const EdgeInsets.all(8),
              itemCount: provider.rootCategories.length,
              itemBuilder: (context, index) {
                return Card(
                  margin: const EdgeInsets.only(bottom: 8),
                  elevation: 0,
                  shape: RoundedRectangleBorder(
                    side: BorderSide(color: Colors.grey.shade200),
                    borderRadius: BorderRadius.circular(12),
                  ),
                  child: _buildCategoryTile(provider.rootCategories[index]),
                );
              },
            ),
          );
        },
      ),
    );
  }
}

class _AddEditCategoryDialog extends StatefulWidget {
  final Category? category;
  final String? parentId;

  const _AddEditCategoryDialog({this.category, this.parentId});

  @override
  State<_AddEditCategoryDialog> createState() => _AddEditCategoryDialogState();
}

class _AddEditCategoryDialogState extends State<_AddEditCategoryDialog> {
  final _formKey = GlobalKey<FormState>();
  late TextEditingController _nameController;
  late TextEditingController _descController;
  String? _imageUrl;
  String? _selectedParentId;
  File? _imageFile;
  bool _isLoading = false;

  @override
  void initState() {
    super.initState();
    _nameController = TextEditingController(text: widget.category?.name ?? '');
    _descController = TextEditingController(text: widget.category?.description ?? '');
    _imageUrl = widget.category?.imageUrl;
    _selectedParentId = widget.category?.parentId ?? widget.parentId;
  }

  @override
  void dispose() {
    _nameController.dispose();
    _descController.dispose();
    super.dispose();
  }

  Future<void> _pickImage() async {
    final picker = ImagePicker();
    final image = await picker.pickImage(source: ImageSource.gallery, imageQuality: 70);
    if (image != null) {
      setState(() {
        _imageFile = File(image.path);
      });
    }
  }

  Future<void> _save() async {
    if (!_formKey.currentState!.validate()) return;

    setState(() => _isLoading = true);
    
    try {
      String? finalImageUrl = _imageUrl;

      // Upload image if selected
      if (_imageFile != null) {
        finalImageUrl = await context.read<CategoryProvider>().uploadImage(_imageFile!);
      }

      if (widget.category == null) {
        await context.read<CategoryProvider>().createCategory(
          _nameController.text.trim(),
          _descController.text.trim().isEmpty ? null : _descController.text.trim(),
          finalImageUrl,
          _selectedParentId,
        );
      } else {
        await context.read<CategoryProvider>().updateCategory(
          widget.category!.id,
          _nameController.text.trim(),
          _descController.text.trim().isEmpty ? null : _descController.text.trim(),
          finalImageUrl,
          _selectedParentId,
        );
      }
      if (mounted) Navigator.pop(context);
    } catch (e) {
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('Error: $e')));
    } finally {
      if (mounted) setState(() => _isLoading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final categories = context.watch<CategoryProvider>().categories;
    // Exclude current category and its children from parent selection to avoid loops
    final parentOptions = categories.where((c) => widget.category == null || c.id != widget.category!.id).toList();

    return AlertDialog(
      title: Text(widget.category == null ? 'Add Category' : 'Edit Category'),
      content: Form(
        key: _formKey,
        child: SingleChildScrollView(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              GestureDetector(
                onTap: _pickImage,
                child: Container(
                  width: 100,
                  height: 100,
                  decoration: BoxDecoration(
                    color: Colors.grey.shade100,
                    borderRadius: BorderRadius.circular(12),
                    border: Border.all(color: Colors.grey.shade300),
                    image: _imageFile != null
                        ? DecorationImage(image: FileImage(_imageFile!), fit: BoxFit.cover)
                        : (_imageUrl != null
                            ? DecorationImage(image: NetworkImage(_imageUrl!), fit: BoxFit.cover)
                            : null),
                  ),
                  child: (_imageFile == null && _imageUrl == null)
                      ? const Icon(Icons.add_a_photo_outlined, color: Colors.grey)
                      : null,
                ),
              ),
              const SizedBox(height: 16),
              TextFormField(
                controller: _nameController,
                decoration: const InputDecoration(labelText: 'Name', border: OutlineInputBorder()),
                validator: (v) => v == null || v.isEmpty ? 'Required' : null,
              ),
              const SizedBox(height: 16),
              DropdownButtonFormField<String>(
                value: _selectedParentId,
                decoration: const InputDecoration(labelText: 'Parent Category', border: OutlineInputBorder()),
                items: [
                  const DropdownMenuItem(value: null, child: Text('None (Root)')),
                  ...parentOptions.map((c) => DropdownMenuItem(value: c.id, child: Text(c.name))),
                ],
                onChanged: (v) => setState(() => _selectedParentId = v),
              ),
              const SizedBox(height: 16),
              TextFormField(
                controller: _descController,
                decoration: const InputDecoration(labelText: 'Description', border: OutlineInputBorder()),
                maxLines: 2,
              ),
            ],
          ),
        ),
      ),
      actions: [
        TextButton(onPressed: _isLoading ? null : () => Navigator.pop(context), child: const Text('Cancel')),
        ElevatedButton(
          onPressed: _isLoading ? null : _save,
          child: _isLoading 
            ? const SizedBox(width: 20, height: 20, child: CircularProgressIndicator(strokeWidth: 2))
            : Text(widget.category == null ? 'Add' : 'Save'),
        ),
      ],
    );
  }
}
