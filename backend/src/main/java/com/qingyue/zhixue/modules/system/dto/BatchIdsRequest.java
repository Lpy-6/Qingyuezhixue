package com.qingyue.zhixue.modules.system.dto;

import jakarta.validation.constraints.NotEmpty;
import lombok.Data;

import java.util.List;

/** A-M06 批量删除（内置账号逐条失败，部分成功语义） */
@Data
public class BatchIdsRequest {

    @NotEmpty(message = "请选择用户")
    private List<Long> ids;
}