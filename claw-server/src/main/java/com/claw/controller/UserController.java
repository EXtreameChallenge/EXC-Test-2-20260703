package com.claw.controller;

import com.claw.common.Result;
import com.claw.dto.request.CreateUserRequest;
import com.claw.entity.SysUser;
import com.claw.service.UserService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@Tag(name = "用户管理")
@RestController
@RequestMapping(value = {"/api/v1/users"})
public class UserController {
    private final UserService userService;

    public UserController(UserService userService) {
        this.userService = userService;
    }

    @Operation(summary = "根据ID查询用户信息")
    @PreAuthorize("hasAuthority('PERM_user:manage')")
    @GetMapping(value = {"/{id}"})
    public Result<SysUser> getUserById(@PathVariable Long id) {
        return Result.success(userService.getUserById(id));
    }

    @Operation(summary = "查询所有用户")
    @PreAuthorize("hasAuthority('PERM_user:manage')")
    @GetMapping
    public Result<List<SysUser>> getAllUsers() {
        return Result.success(userService.getAllUsers());
    }

    @Operation(summary = "新增用户")
    @PreAuthorize("hasAuthority('PERM_user:manage')")
    @PostMapping
    public Result<SysUser> createUser(@Valid @RequestBody CreateUserRequest body) {
        SysUser user = new SysUser();
        user.setUsername(body.getUsername());
        user.setPassword(body.getPassword());
        user.setName(body.getName());
        user.setEmail(body.getEmail());
        user.setPhone(body.getPhone());
        user.setStatus(body.getStatus());
        return Result.success(userService.createUser(user, body.getRoleId()));
    }

    @Operation(summary = "更新用户")
    @PreAuthorize("hasAuthority('PERM_user:manage')")
    @PutMapping(value = {"/{id}"})
    public Result<SysUser> updateUser(@PathVariable Long id, @RequestBody SysUser user) {
        return Result.success(userService.updateUser(id, user));
    }

    @Operation(summary = "删除用户")
    @PreAuthorize("hasAuthority('PERM_user:manage')")
    @DeleteMapping(value = {"/{id}"})
    public Result<Void> deleteUser(@PathVariable Long id) {
        userService.deleteUser(id);
        return Result.success();
    }
}
