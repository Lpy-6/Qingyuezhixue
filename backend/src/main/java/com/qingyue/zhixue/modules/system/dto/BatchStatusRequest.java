package com.qingyue.zhixue.modules.system.dto;

import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.util.List;

/** A-M04 批量启用/禁用 */
@Data
public class BatchStatusRequest {

    @NotEmpty(message = "请选择用户")
    private List<Long> ids;

    @NotNull(message = "状态不能为空")
    private Integer status;
}