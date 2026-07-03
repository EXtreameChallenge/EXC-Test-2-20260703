package com.claw.controller;

import com.claw.common.BusinessException;
import com.claw.common.ErrorCode;
import com.claw.common.PageResult;
import com.claw.entity.SysRole;
import com.claw.mapper.SysRoleMapper;
import com.claw.security.JwtTokenProvider;
import com.claw.common.TokenBlacklist;
import com.claw.service.SysRoleService;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.http.MediaType;
import com.claw.security.WithMockUserId;
import org.springframework.test.web.servlet.MockMvc;

import java.util.List;

import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.doNothing;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;

@AutoConfigureMockMvc
@WebMvcTest(RoleController.class)
@WithMockUserId(userId = 1L)
class RoleControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @MockBean
    private SysRoleService roleService;

    @MockBean
    private JwtTokenProvider jwtTokenProvider;

    @MockBean
    private SysRoleMapper sysRoleMapper;
    @MockBean
    private TokenBlacklist tokenBlacklist;

    @Test
    void list_success() throws Exception {
        SysRole role = new SysRole();
        role.setId(1L);
        role.setRoleKey("admin");
        role.setRoleName("管理员");

        PageResult<SysRole> page = new PageResult<>(List.of(role), 1, 1, 10);
        when(roleService.listRoles(1, 10, null)).thenReturn(page);

        mockMvc.perform(get("/api/v1/roles")
                        .param("page", "1")
                        .param("size", "10"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value(200))
                .andExpect(jsonPath("$.data.list[0].roleKey").value("admin"));
    }

    @Test
    void get_found() throws Exception {
        SysRole role = new SysRole();
        role.setId(1L);
        role.setRoleKey("admin");
        when(roleService.getRoleById(1L)).thenReturn(role);

        mockMvc.perform(get("/api/v1/roles/1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.roleKey").value("admin"));
    }

    @Test
    void get_notFound() throws Exception {
        when(roleService.getRoleById(99L))
                .thenThrow(new BusinessException(ErrorCode.NOT_FOUND, "角色不存在"));

        mockMvc.perform(get("/api/v1/roles/99"))
                .andExpect(status().isNotFound());
    }

    @Test
    void create_success() throws Exception {
        SysRole role = new SysRole();
        role.setRoleKey("operator");
        role.setRoleName("操作员");

        SysRole created = new SysRole();
        created.setId(2L);
        created.setRoleKey("operator");
        when(roleService.createRole(any(SysRole.class))).thenReturn(created);

        mockMvc.perform(post("/api/v1/roles").with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(role)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.id").value(2));
    }

    @Test
    void update_success() throws Exception {
        SysRole role = new SysRole();
        role.setRoleName("更新角色");

        SysRole updated = new SysRole();
        updated.setId(1L);
        updated.setRoleName("更新角色");
        when(roleService.updateRole(eq(1L), any(SysRole.class))).thenReturn(updated);

        mockMvc.perform(put("/api/v1/roles/1").with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(role)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.roleName").value("更新角色"));
    }

    @Test
    void delete_success() throws Exception {
        doNothing().when(roleService).deleteRole(1L);

        mockMvc.perform(delete("/api/v1/roles/1").with(csrf()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value(200));
    }
}
