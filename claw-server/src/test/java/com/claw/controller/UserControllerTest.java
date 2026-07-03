package com.claw.controller;

import com.claw.common.BusinessException;
import com.claw.common.ErrorCode;
import com.claw.entity.SysUser;
import com.claw.mapper.SysRoleMapper;
import com.claw.security.JwtTokenProvider;
import com.claw.common.TokenBlacklist;
import com.claw.service.UserService;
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
@WebMvcTest(UserController.class)
@WithMockUserId(userId = 1L)
class UserControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @MockBean
    private UserService userService;

    @MockBean
    private JwtTokenProvider jwtTokenProvider;

    @MockBean
    private SysRoleMapper sysRoleMapper;
    @MockBean
    private TokenBlacklist tokenBlacklist;

    @Test
    void getUserById_found() throws Exception {
        SysUser user = new SysUser();
        user.setId(1L);
        user.setUsername("admin");
        user.setName("管理员");
        when(userService.getUserById(1L)).thenReturn(user);

        mockMvc.perform(get("/api/v1/users/1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.username").value("admin"));
    }

    @Test
    void getUserById_notFound() throws Exception {
        when(userService.getUserById(99L))
                .thenThrow(new BusinessException(ErrorCode.NOT_FOUND, "用户不存在"));

        mockMvc.perform(get("/api/v1/users/99"))
                .andExpect(status().isNotFound());
    }

    @Test
    void getAllUsers_success() throws Exception {
        SysUser user = new SysUser();
        user.setId(1L);
        user.setUsername("admin");

        when(userService.getAllUsers()).thenReturn(List.of(user));

        mockMvc.perform(get("/api/v1/users"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data[0].username").value("admin"));
    }

    @Test
    void createUser_success() throws Exception {
        SysUser user = new SysUser();
        user.setUsername("newuser");
        user.setName("新用户");

        SysUser created = new SysUser();
        created.setId(2L);
        created.setUsername("newuser");
        when(userService.createUser(any(SysUser.class), any())).thenReturn(created);

        mockMvc.perform(post("/api/v1/users").with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"newuser\",\"password\":\"pass123\",\"name\":\"新用户\",\"roleId\":1}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.id").value(2));
    }

    @Test
    void createUser_duplicate() throws Exception {
        when(userService.createUser(any(SysUser.class), any()))
                .thenThrow(new BusinessException(ErrorCode.USERNAME_EXISTS));

        mockMvc.perform(post("/api/v1/users").with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"existing\",\"password\":\"pass123\",\"name\":\"用户\"}"))
                .andExpect(status().isConflict());
    }

    @Test
    void updateUser_success() throws Exception {
        SysUser user = new SysUser();
        user.setName("更新名称");

        SysUser updated = new SysUser();
        updated.setId(1L);
        updated.setName("更新名称");
        when(userService.updateUser(eq(1L), any(SysUser.class))).thenReturn(updated);

        mockMvc.perform(put("/api/v1/users/1").with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(user)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.name").value("更新名称"));
    }

    @Test
    void deleteUser_success() throws Exception {
        doNothing().when(userService).deleteUser(1L);

        mockMvc.perform(delete("/api/v1/users/1").with(csrf()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value(200));
    }
}
