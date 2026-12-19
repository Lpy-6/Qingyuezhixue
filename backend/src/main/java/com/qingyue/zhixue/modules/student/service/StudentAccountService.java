package com.qingyue.zhixue.modules.student.service;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.qingyue.zhixue.modules.student.entity.Student;
import com.qingyue.zhixue.modules.student.mapper.StudentMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.regex.Pattern;

/**
 * 学员账号基础能力（供 auth / student 模块内部服务调用）：
 * 账号查询、创建与登录时间更新；不直接暴露 Mapper 给其他模块。
 */
@Service
@RequiredArgsConstructor
public class StudentAccountService {

    private static final Pattern MOBILE_PATTERN = Pattern.compile("^1[3-9]\\d{9}$");
    private static final Pattern EMAIL_PATTERN = Pattern.compile("^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}$");

    private final StudentMapper studentMapper;

    public Student findById(Long id) {
        return id == null ? null : studentMapper.selectById(id);
    }

    public Student findByMobile(String mobile) {
        if (mobile == null || mobile.isBlank()) {
            return null;
        }
        return studentMapper.selectOne(new LambdaQueryWrapper<Student>()
                .eq(Student::getMobile, mobile)
                .last("LIMIT 1"));
    }

    /** 登录账号支持手机号或邮箱（不支持昵称） */
    public Student findByAccount(String account) {
        if (account == null || account.isBlank()) {
            return null;
        }
        String value = account.trim();
        if (MOBILE_PATTERN.matcher(value).matches()) {
            return findByMobile(value);
        }
        if (EMAIL_PATTERN.matcher(value).matches()) {
            return studentMapper.selectOne(new LambdaQueryWrapper<Student>()
                    .eq(Student::getEmail, value)
                    .last("LIMIT 1"));
        }
        return null;
    }

    public boolean isMobileTaken(String mobile) {
        return findByMobile(mobile) != null;
    }

    /** 邮箱应用层唯一预检（逻辑删除自动过滤）；excludeId 用于修改资料时排除本人 */
    public boolean isEmailTaken(String email, Long excludeId) {
        if (email == null || email.isBlank()) {
            return false;
        }
        LambdaQueryWrapper<Student> wrapper = new LambdaQueryWrapper<Student>()
                .eq(Student::getEmail, email);
        if (excludeId != null) {
            wrapper.ne(Student::getId, excludeId);
        }
        return studentMapper.selectCount(wrapper) > 0;
    }

    /** 注册：默认昵称「用户 + 手机号后 4 位」、性别保密、启用状态，时间统一 UTC 存储 */
    public Student create(String mobile, String passwordHash) {
        LocalDateTime now = LocalDateTime.now(ZoneOffset.UTC);
        Student student = new Student();
        student.setMobile(mobile);
        student.setPasswordHash(passwordHash);
        student.setNickname("用户" + mobile.substring(mobile.length() - 4));
        student.setGender(0);
        student.setGuideFinished(0);
        student.setStatus(1);
        student.setVersion(0);
        student.setCreatedAt(now);
        student.setUpdatedAt(now);
        student.setDeleteFlag(0L);
        studentMapper.insert(student);
        return student;
    }

    /** 更新密码哈希（注册后改密 / 找回密码重置共用） */
    public void updatePassword(Long id, String passwordHash) {
        studentMapper.update(null, new com.baomidou.mybatisplus.core.conditions.update.LambdaUpdateWrapper<Student>()
                .eq(Student::getId, id)
                .set(Student::getPasswordHash, passwordHash)
                .set(Student::getUpdatedAt, LocalDateTime.now(ZoneOffset.UTC)));
    }

    public void markLogin(Long id) {
        studentMapper.update(null, new com.baomidou.mybatisplus.core.conditions.update.LambdaUpdateWrapper<Student>()
                .eq(Student::getId, id)
                .set(Student::getLastLoginAt, LocalDateTime.now(ZoneOffset.UTC))
                .set(Student::getUpdatedAt, LocalDateTime.now(ZoneOffset.UTC)));
    }
}