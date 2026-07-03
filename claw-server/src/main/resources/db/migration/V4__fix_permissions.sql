-- ============================================
-- V4__fix_permissions.sql
-- 补齐Controller中@PreAuthorize使用但V2未seed的权限key
-- ============================================

-- 补齐缺失的权限定义
INSERT INTO sys_permission (id, permission_key, permission_name, description) VALUES
(7,  'PERM_task:dispatch',   '任务调度', '调度任务分配与执行'),
(8,  'PERM_fleet:manage',    '车队管理', '车队与地理围栏管理'),
(9,  'PERM_energy:manage',   '能源管理', '充电站与能耗管理'),
(10, 'PERM_analytics:view',  '运营分析', '数据报表与导出'),
(11, 'PERM_fault:manage',    '故障管理', '故障工单与维护预测'),
(12, 'PERM_system:settings', '系统设置', '系统配置与角色管理')
ON DUPLICATE KEY UPDATE permission_name=VALUES(permission_name), description=VALUES(description);

-- 管理员拥有全部权限（包含新增的6个）
INSERT INTO sys_role_permission (role_id, permission_id) VALUES
(1, 7), (1, 8), (1, 9), (1, 10), (1, 11), (1, 12)
ON DUPLICATE KEY UPDATE role_id=VALUES(role_id);

-- 操作员权限扩充：车辆管理 + 任务调度 + 运营分析 + 故障管理 + 能源管理
INSERT INTO sys_role_permission (role_id, permission_id) VALUES
(2, 7), (2, 9), (2, 10), (2, 11)
ON DUPLICATE KEY UPDATE role_id=VALUES(role_id);
