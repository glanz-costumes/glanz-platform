import 'package:flutter/material.dart';
import '../data/team_repository.dart';
import '../data/models/team_member_model.dart';

class TeamProvider with ChangeNotifier {
  final TeamRepository _repository;

  TeamProvider(this._repository);

  List<TeamMember> _members = [];
  bool _isLoading = false;
  String? _error;

  List<TeamMember> get members => _members;
  bool get isLoading => _isLoading;
  String? get error => _error;

  Future<void> fetchTeamMembers() async {
    _isLoading = true;
    _error = null;
    notifyListeners();

    try {
      _members = await _repository.fetchTeamMembers();
    } catch (e) {
      _error = e.toString();
    } finally {
      _isLoading = false;
      notifyListeners();
    }
  }

  Future<void> addMember({
    required String email,
    required String fullName,
    required String role,
    String? phone,
  }) async {
    try {
      await _repository.addTeamMember(
        email: email,
        fullName: fullName,
        role: role,
        phone: phone,
      );
      await fetchTeamMembers();
    } catch (e) {
      _error = e.toString();
      notifyListeners();
      rethrow;
    }
  }

  Future<void> updateMember(String id, {
    String? fullName,
    String? role,
    String? phone,
  }) async {
    try {
      await _repository.updateTeamMember(id, fullName: fullName, role: role, phone: phone);
      await fetchTeamMembers();
    } catch (e) {
      _error = e.toString();
      notifyListeners();
      rethrow;
    }
  }

  Future<void> removeMember(String id) async {
    try {
      await _repository.removeTeamMember(id);
      _members.removeWhere((m) => m.id == id);
      notifyListeners();
    } catch (e) {
      _error = e.toString();
      notifyListeners();
      rethrow;
    }
  }
}
