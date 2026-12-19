package com.qingyue.zhixue.common.constant;

/**
 * 全局固定常量（D6：阈值常量化，不进后台配置）。
 * 依据 docs/design/02.整体架构设计.md 4.2 与需求定稿结论。
 */
public final class AppConstants {

    private AppConstants() {
    }

    /** AI 面试每日配额（结论 96） */
    public static final int DAILY_INTERVIEW_QUOTA = 5;

    /** 面试可选题量档位（结论 118） */
    public static final int[] INTERVIEW_QUESTION_COUNTS = {3, 5, 8, 10, 15};

    /** 单题作答超时（秒）：5 分钟，超时记 0 分 */
    public static final int SINGLE_QUESTION_TIMEOUT_SECONDS = 300;

    /** 简答题 AI 判分通过线（≥6 判对） */
    public static final int SHORT_ANSWER_PASS_SCORE = 6;

    /** 面试追问最大层数（1–2 层） */
    public static final int INTERVIEW_FOLLOW_UP_MAX_DEPTH = 2;

    /** 导入单次最大行数（题库 Excel / 面试题 Markdown 切题） */
    public static final int MAX_IMPORT_ROWS = 500;

    /** 导出同步流最大行数（四类导出，04 §2.7） */
    public static final int MAX_EXPORT_ROWS = 10000;

    /** 创建类接口幂等键有效期（小时，需求 16.1） */
    public static final int IDEMPOTENT_KEY_TTL_HOURS = 24;

    /** 学员重置密码长度（A-U09：服务端生成随机短密码，结论 116） */
    public static final int STUDENT_RESET_PASSWORD_LENGTH = 8;

    /** access 令牌有效期（小时，需求 16.1） */    public static final int ACCESS_TOKEN_TTL_HOURS = 2;

    /** refresh 令牌有效期（天，记住我滚动续期） */
    public static final int REFRESH_TOKEN_TTL_DAYS = 14;

    /** refresh 令牌有效期（小时，未勾选「记住我」：与会话同长，D4-13） */
    public static final int REFRESH_TOKEN_SHORT_TTL_HOURS = 2;

    /** 短信验证码有效期（分钟，04 §2.12） */
    public static final int SMS_CODE_TTL_MINUTES = 5;

    /** 短信验证码发送冷却（秒） */
    public static final int SMS_COOLDOWN_SECONDS = 60;

    /** 同一手机号短信验证码每日上限（次，上海日界） */
    public static final int SMS_DAILY_LIMIT = 10;

    /** 同一验证码连续校验失败次数上限，达到即失效 */
    public static final int SMS_MAX_VERIFY_FAIL_COUNT = 5;

    /** 找回密码一次性重置令牌有效期（分钟） */
    public static final int RESET_TOKEN_TTL_MINUTES = 10;

    /** 找回密码完成后旧令牌失效提醒 */
    public static final int PASSWORD_MIN_LENGTH = 6;
    public static final int PASSWORD_MAX_LENGTH = 20;

    /** 学员端通用接口按 IP 限频：窗口内最大请求次数（04 §2.12） */
    public static final int RATE_LIMIT_WINDOW_SECONDS = 60;
    public static final int RATE_LIMIT_AUTH_IP_PER_MINUTE = 60;
    public static final int RATE_LIMIT_SMS_IP_PER_HOUR = 30;

    /** 登录连续密码错误锁定阈值（次，双端同规则，04 §2.12） */
    public static final int LOGIN_MAX_FAIL_COUNT = 5;

    /** 登录锁定时长（分钟） */
    public static final int LOGIN_LOCK_MINUTES = 5;

    /** 图片上传文件大小上限（字节，A-F01：Logo / 默认头像 / 学员头像） */
    public static final long UPLOAD_IMAGE_MAX_BYTES = 2 * 1024 * 1024;

    /** 图片上传边长上限（像素，防超大图解码；256×256 为建议值而非强校验） */
    public static final int UPLOAD_IMAGE_MAX_PIXELS = 4096;
}
