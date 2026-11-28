package com.qingyue.zhixue.common.dto;

import jakarta.validation.constraints.NotNull;
import lombok.Data;

/** 启用/停用通用请求体（A-S10 等状态切换接口；取值 1 启用 / 0 停用禁用） */
@Data
public class StatusRequest {

    @NotNull(message = "status 不能为空")
    private Integer status;
}
