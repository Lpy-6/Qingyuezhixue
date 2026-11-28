package com.qingyue.zhixue.modules.interview.entity;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableLogic;
import com.baomidou.mybatisplus.annotation.TableName;
import com.baomidou.mybatisplus.annotation.Version;
import lombok.Data;

import java.time.LocalDateTime;

/** 能力维度字典（scripts/sql/schema.sql · capability_dimension；默认 6 个，结论 83；只停用不删除） */
@Data
@TableName("capability_dimension")
public class CapabilityDimension {

    @TableId(type = IdType.AUTO)
    private Long id;

    private String name;

    private String description;

    private Integer sortOrder;

    /** 状态：1 启用 / 0 停用（停用不参与新模板，不影响历史报告快照） */
    private Integer status;

    @Version
    private Integer version;

    private LocalDateTime createdAt;

    private LocalDateTime updatedAt;

    /** 逻辑删除：不开放删除入口，仅兜底（30013） */
    @TableLogic
    private Long deleteFlag;
}
