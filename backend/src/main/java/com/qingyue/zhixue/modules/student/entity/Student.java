package com.qingyue.zhixue.modules.student.entity;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableLogic;
import com.baomidou.mybatisplus.annotation.TableName;
import com.baomidou.mybatisplus.annotation.Version;
import lombok.Data;

import java.time.LocalDateTime;

/** 学员账号（03 §4.1 student；手机号/邮箱双登录凭证，逻辑删除释放唯一键） */
@Data
@TableName("student")
public class Student {

    @TableId(type = IdType.AUTO)
    private Long id;

    /** 手机号（11 位，注册/登录账号；删除即释放） */
    private String mobile;

    /** 邮箱（可作登录账号；NULL 不参与唯一约束） */
    private String email;

    private String passwordHash;

    /** 昵称（注册时应用层赋默认值） */
    private String nickname;

    /** 头像 URL（对象存储） */
    private String avatar;

    /** 性别：0 保密 / 1 男 / 2 女 */
    private Integer gender;

    /** 技术方向 → subject.id */
    private Long preferredSubjectId;

    /** 新手引导完成/跳过：0 否 / 1 是 */
    private Integer guideFinished;

    /** 状态：1 已启用 / 0 已禁用（禁用即 20005，会话即时失效） */
    private Integer status;

    private LocalDateTime lastLoginAt;

    @Version
    private Integer version;

    private LocalDateTime createdAt;

    private LocalDateTime updatedAt;

    /** 逻辑删除：0 未删除 / 删除时置为行 id（D3-4 唯一键释放） */
    @TableLogic
    private Long deleteFlag;
}
