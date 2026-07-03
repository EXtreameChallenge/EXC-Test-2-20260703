package com.claw.controller;

import com.claw.entity.CompanyInfo;
import com.claw.mapper.SysRoleMapper;
import com.claw.security.JwtTokenProvider;
import com.claw.common.TokenBlacklist;
import com.claw.service.CompanyInfoService;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.http.MediaType;
import com.claw.security.WithMockUserId;
import org.springframework.test.web.servlet.MockMvc;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;

@AutoConfigureMockMvc
@WebMvcTest(CompanyInfoController.class)
@WithMockUserId(userId = 1L)
class CompanyInfoControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @MockBean
    private CompanyInfoService companyInfoService;

    @MockBean
    private JwtTokenProvider jwtTokenProvider;

    @MockBean
    private SysRoleMapper sysRoleMapper;
    @MockBean
    private TokenBlacklist tokenBlacklist;

    @Test
    void get_success() throws Exception {
        CompanyInfo info = new CompanyInfo();
        info.setId(1L);
        info.setName("QingClaw智行科技有限公司");
        info.setAddress("上海市浦东新区");

        when(companyInfoService.getCompanyInfo()).thenReturn(info);

        mockMvc.perform(get("/api/v1/company-info"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value(200))
                .andExpect(jsonPath("$.data.name").value("QingClaw智行科技有限公司"));
    }

    @Test
    void update_success() throws Exception {
        CompanyInfo info = new CompanyInfo();
        info.setName("更新公司名");

        CompanyInfo updated = new CompanyInfo();
        updated.setId(1L);
        updated.setName("更新公司名");
        when(companyInfoService.updateCompanyInfo(any(CompanyInfo.class))).thenReturn(updated);

        mockMvc.perform(put("/api/v1/company-info").with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(info)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.name").value("更新公司名"));
    }
}
