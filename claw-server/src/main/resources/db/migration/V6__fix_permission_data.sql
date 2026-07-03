-- ============================================
-- V6__fix_permission_data.sql
-- 修复权限数据：统一 PERM_ 前缀，删除重复，补缺失
-- ============================================

-- 1. 删除没有 PERM_ 前缀的重复权限行（保留有 PERM_ 前缀的）
DELETE rp FROM sys_role_permission rp
INNER JOIN sys_permission p1 ON rp.permission_id = p1.id
INNER JOIN sys_permission p2
  ON REPLACE(p1.permission_key, 'PERM_', '') = REPLACE(p2.permission_key, 'PERM_', '')
WHERE p1.permission_key NOT LIKE 'PERM_%'
  AND p2.permission_key LIKE 'PERM_%'
  AND p1.id != p2.id;

DELETE p1 FROM sys_permission p1
INNER JOIN sys_permission p2
  ON REPLACE(p1.permission_key, 'PERM_', '') = REPLACE(p2.permission_key, 'PERM_', '')
WHERE p1.permission_key NOT LIKE 'PERM_%'
  AND p2.permission_key LIKE 'PERM_%'
  AND p1.id != p2.id;

-- 2. 统一加 PERM_ 前缀
UPDATE sys_permission SET permission_key = CONCAT('PERM_', permission_key)
WHERE permission_key NOT LIKE 'PERM_%';

-- 3. 补齐缺失的权限定义（INSERT IGNORE 避免重复报错）
INSERT IGNORE INTO sys_permission (id, permission_key, permission_name, description) VALUES
(1,  'PERM_vehicle:manage',   '车辆管理', '车辆增删改查'),
(2,  'PERM_task:manage',      '任务管理', '调度任务管理'),
(3,  'PERM_alert:manage',     '告警管理', '告警管理'),
(4,  'PERM_workorder:manage', '工单管理', '工单管理'),
(5,  'PERM_user:manage',      '用户管理', '用户管理'),
(6,  'PERM_system:config',    '系统配置', '系统配置'),
(7,  'PERM_task:dispatch',    '任务调度', '调度任务分配与执行'),
(8,  'PERM_fleet:manage',     '车队管理', '车队与地理围栏管理'),
(9,  'PERM_energy:manage',    '能源管理', '充电站与能耗管理'),
(10, 'PERM_analytics:view',   '运营分析', '数据报表与导出'),
(11, 'PERM_fault:manage',     '故障管理', '故障工单与维护预测'),
(12, 'PERM_system:settings',  '系统设置', '系统配置与角色管理'),
(13, 'PERM_ai:chat',          'AI对话', 'AI智能对话');

-- 4. 重新绑定 admin 角色全部权限
DELETE FROM sys_role_permission WHERE role_id = 1;
INSERT INTO sys_role_permission (role_id, permission_id)
SELECT 1, id FROM sys_permission ORDER BY id;

-- 5. 重新绑定 operator 角色权限
DELETE FROM sys_role_permission WHERE role_id = 2;
INSERT INTO sys_role_permission (role_id, permission_id)
SELECT 2, id FROM sys_permission WHERE id IN (1, 2, 7, 8, 9, 10, 11, 12, 13);

-- 6. 重新绑定 viewer 角色权限
DELETE FROM sys_role_permission WHERE role_id = 3;
INSERT INTO sys_role_permission (role_id, permission_id) VALUES (3, 10);

-- 7. 重新绑定 driver 角色权限
DELETE FROM sys_role_permission WHERE role_id = 4;
INSERT INTO sys_role_permission (role_id, permission_id) VALUES (4, 1), (4, 3);
