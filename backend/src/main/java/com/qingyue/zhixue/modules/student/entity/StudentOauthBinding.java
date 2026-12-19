package com.qingyue.zhixue.modules.student.entity;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableLogic;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.time.LocalDateTime;

/** 学员第三方绑定（03 §4.1 student_oauth_binding；删除学员时解除身份关联） */
@Data
@TableName("student_oauth_binding")
public class StudentOauthBinding {

    @TableId(type = IdType.AUTO)
    private Long id;

    private Long studentId;

    /** 1 微信 / 2 QQ / 3 GitHub */
    private Integer provider;

    private String openId;

    private String unionId;

    private LocalDateTime boundAt;

    private LocalDateTime createdAt;

    private LocalDateTime updatedAt;

    @TableLogic
    private Long deleteFlag;
}
