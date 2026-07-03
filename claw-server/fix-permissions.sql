-- ============================================
-- QingClaw 权限数据修复脚本
-- 直接在 MySQL 客户端执行，无需重启后端
-- ============================================

-- 第1步：删除没有 PERM_ 前缀的重复权限及其角色绑定
-- （保留有 PERM_ 前缀的那条记录）
DELETE rp FROM sys_role_permission rp
INNER JOIN sys_permission p ON rp.permission_id = p.id
WHERE p.permission_key NOT LIKE 'PERM_%';

DELETE FROM sys_permission WHERE permission_key NOT LIKE 'PERM_%';

-- 第2步：补齐可能缺失的权限（使用 INSERT IGNORE 避免已存在的报错）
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
(13, 'PERM_ai:chat',          'AI对话',  'AI智能对话');

-- 第3步：重新绑定 admin (role_id=1) 全部权限
DELETE FROM sys_role_permission WHERE role_id = 1;
INSERT INTO sys_role_permission (role_id, permission_id)
SELECT 1, id FROM sys_permission ORDER BY id;

-- 第4步：重新绑定 operator (role_id=2) 权限
DELETE FROM sys_role_permission WHERE role_id = 2;
INSERT INTO sys_role_permission (role_id, permission_id)
SELECT 2, id FROM sys_permission WHERE id IN (1, 2, 7, 8, 9, 10, 11, 12, 13);

-- 第5步：重新绑定 viewer (role_id=3) 权限
DELETE FROM sys_role_permission WHERE role_id = 3;
INSERT INTO sys_role_permission (role_id, permission_id) VALUES (3, 10);

-- 第6步：重新绑定 driver (role_id=4) 权限
DELETE FROM sys_role_permission WHERE role_id = 4;
INSERT INTO sys_role_permission (role_id, permission_id) VALUES (4, 1), (4, 3);

-- 验证：查看 admin 的全部权限
SELECT p.id, p.permission_key, p.permission_name
FROM sys_role_permission rp
JOIN sys_permission p ON rp.permission_id = p.id
WHERE rp.role_id = 1
ORDER BY p.id;
