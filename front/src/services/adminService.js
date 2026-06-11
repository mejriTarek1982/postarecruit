// adminService.js — délègue vers l'implémentation centralisée dans api.js
import { adminService as _admin } from './api';

const adminService = {
  getDashboard:   ()             => _admin.getDashboard(),
  getUsers:       (params = {})  => _admin.getAllUsers(params),
  getUser:        (id)           => _admin.getUserById(id),
  updateUser:     (id, data)     => _admin.updateUser(id, data),
  deleteUser:     (id)           => _admin.deleteUser(id),
  createUser:     (data)         => _admin.createUser(data),
  suspendUser:    (id, isActive) => _admin.suspendUser(id, isActive),
  getJobs:        (params = {})  => _admin.getAllJobs(params),
  getApplications:(params = {})  => _admin.getAllApplications(params),
  getStats:       ()             => _admin.getSystemStats(),
  moderateJob:    (id, action, comment = '') => _admin.moderateJob(id, action, comment),
  bulkActions:    (data)         => _admin.bulkActions(data),
};

export default adminService;
