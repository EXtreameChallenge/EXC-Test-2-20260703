package com.claw.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.claw.entity.SysUser;
import java.util.List;
import org.apache.ibatis.annotations.Insert;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;
import org.apache.ibatis.annotations.Select;

@Mapper
public interface SysUserMapper
extends BaseMapper<SysUser> {
    @Insert(value={"INSERT INTO sys_user_role(user_id, role_id) VALUES(#{userId}, #{roleId})"})
    public int insertUserRole(@Param("userId") Long userId, @Param("roleId") Long roleId);

    @Select(value={"SELECT DISTINCT ur.user_id FROM sys_user_role ur INNER JOIN sys_role r ON ur.role_id = r.id WHERE r.role_key = 'admin'"})
    public List<Long> selectAdminUserIds();
}
