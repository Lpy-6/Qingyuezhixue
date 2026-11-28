package com.qingyue.zhixue.modules.subject.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import lombok.Data;

/** 上移/下移请求（A-S05/A-S09）：交换相邻 sort_order */
@Data
public class SortDirectionRequest {

    @NotNull(message = "id 不能为空")
    private Long id;

    @Pattern(regexp = "up|down", message = "direction 取值须为 up 或 down")
    private String direction;
}
