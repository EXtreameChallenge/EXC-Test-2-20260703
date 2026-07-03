package com.claw.service;

import com.claw.common.BusinessException;
import com.claw.common.ErrorCode;
import com.claw.dto.request.LoginRequest;
import com.claw.dto.request.RegisterRequest;
import com.claw.dto.response.LoginResponse;
import com.claw.entity.SysRole;
import com.claw.entity.SysUser;
import com.claw.mapper.SysRoleMapper;
import com.claw.mapper.SysUserMapper;
import com.claw.security.JwtTokenProvider;
import java.util.Arrays;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.password.PasswordEncoder;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AuthServiceTest {

    @Mock
    private SysUserMapper userMapper;

    @Mock
    private SysRoleMapper roleMapper;

    @Mock
    private PasswordEncoder passwordEncoder;

    @Mock
    private JwtTokenProvider tokenProvider;

    @InjectMocks
    private AuthService authService;

    @Test
    void login_success() {
        // Arrange
        LoginRequest request = new LoginRequest();
        request.setUsername("testuser");
        request.setPassword("password123");

        SysUser user = new SysUser();
        user.setId(1L);
        user.setUsername("testuser");
        user.setPassword("$2a$encoded");
        user.setName("Test User");
        user.setPhone("13800138000");
        user.setAvatar("avatar.png");
        user.setStatus(1);

        when(userMapper.selectOne(any())).thenReturn(user);
        when(passwordEncoder.matches("password123", "$2a$encoded")).thenReturn(true);
        when(roleMapper.selectRoleKeysByUserId(1L)).thenReturn(Arrays.asList("admin"));
        when(roleMapper.selectPermissionsByUserId(1L)).thenReturn(Arrays.asList("user:view", "vehicle:manage"));
        when(tokenProvider.generateAccessToken(1L, "admin")).thenReturn("mock-access-token");
        when(tokenProvider.generateRefreshToken(1L)).thenReturn("mock-refresh-token");
        when(tokenProvider.getAccessTokenExpiration()).thenReturn(3600000L);

        // Act
        LoginResponse response = authService.login(request);

        // Assert
        assertNotNull(response);
        assertEquals("mock-access-token", response.getAccessToken());
        assertEquals("mock-refresh-token", response.getRefreshToken());
        assertEquals(3600000L, response.getExpiresIn());
        assertNotNull(response.getUser());
        assertEquals(1L, response.getUser().getId());
        assertEquals("testuser", response.getUser().getUsername());
        assertEquals("admin", response.getUser().getRoleKey());
        assertTrue(response.getUser().getPermissions().contains("user:view"));
        assertTrue(response.getUser().getPermissions().contains("vehicle:manage"));

        verify(userMapper).updateById(any(SysUser.class));
    }

    @Test
    void login_invalidPassword() {
        // Arrange
        LoginRequest request = new LoginRequest();
        request.setUsername("testuser");
        request.setPassword("wrongpassword");

        SysUser user = new SysUser();
        user.setId(1L);
        user.setUsername("testuser");
        user.setPassword("$2a$encoded");
        user.setStatus(1);

        when(userMapper.selectOne(any())).thenReturn(user);
        when(passwordEncoder.matches("wrongpassword", "$2a$encoded")).thenReturn(false);

        // Act & Assert
        BusinessException exception = assertThrows(BusinessException.class,
                () -> authService.login(request));
        assertEquals(ErrorCode.LOGIN_FAILED, exception.getErrorCode());

        verify(userMapper, never()).updateById(any());
    }

    @Test
    void login_userNotFound() {
        // Arrange
        LoginRequest request = new LoginRequest();
        request.setUsername("nonexistent");
        request.setPassword("password123");

        when(userMapper.selectOne(any())).thenReturn(null);

        // Act & Assert
        BusinessException exception = assertThrows(BusinessException.class,
                () -> authService.login(request));
        assertEquals(ErrorCode.LOGIN_FAILED, exception.getErrorCode());

        verify(passwordEncoder, never()).matches(any(), any());
        verify(userMapper, never()).updateById(any());
    }

    @Test
    void register_success() {
        // Arrange
        RegisterRequest request = new RegisterRequest();
        request.setUsername("newuser");
        request.setPassword("password123");
        request.setName("New User");
        request.setPhone("13900139000");

        when(userMapper.selectCount(any())).thenReturn(0L);
        when(passwordEncoder.encode("password123")).thenReturn("$2a$encoded");
        doAnswer(invocation -> {
            SysUser user = invocation.getArgument(0);
            user.setId(100L);
            return 1;
        }).when(userMapper).insert(any(SysUser.class));

        SysRole viewerRole = new SysRole();
        viewerRole.setId(3L);
        viewerRole.setRoleKey("viewer");
        when(roleMapper.selectOne(any())).thenReturn(viewerRole);
        when(userMapper.insertUserRole(any(Long.class), any(Long.class))).thenReturn(1);

        // Act
        Long userId = authService.register(request);

        // Assert
        assertNotNull(userId);
        verify(userMapper).insert(argThat(u -> {
            SysUser inserted = (SysUser) u;
            return "newuser".equals(inserted.getUsername())
                    && "$2a$encoded".equals(inserted.getPassword())
                    && "New User".equals(inserted.getName())
                    && "13900139000".equals(inserted.getPhone())
                    && inserted.getStatus() == 1;
        }));
        verify(userMapper).insertUserRole(eq(userId), eq(3L));
    }

    @Test
    void register_duplicatePhone() {
        // Arrange
        RegisterRequest request = new RegisterRequest();
        request.setUsername("existinguser");
        request.setPassword("password123");

        when(userMapper.selectCount(any())).thenReturn(1L);

        // Act & Assert
        BusinessException exception = assertThrows(BusinessException.class,
                () -> authService.register(request));
        assertEquals(ErrorCode.USERNAME_EXISTS, exception.getErrorCode());

        verify(passwordEncoder, never()).encode(any());
        verify(userMapper, never()).insert(any());
    }
}
