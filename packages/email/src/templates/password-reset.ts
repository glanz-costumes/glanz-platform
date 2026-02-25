/**
 * Password Reset Email Template
 *
 * Beautiful, responsive HTML email template for OTP delivery
 */

/**
 * Generate HTML email for password reset OTP
 */
/**
 * Generate HTML email for password reset OTP
 */
export function getPasswordResetEmailHtml(otp: string, appName: string = "Vendor Portal"): string {
    return `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta http-equiv="X-UA-Compatible" content="IE=edge">
    <title>Reset Your Password</title>
    <!--[if mso]>
    <noscript>
        <xml>
            <o:OfficeDocumentSettings>
                <o:PixelsPerInch>96</o:PixelsPerInch>
            </o:OfficeDocumentSettings>
        </xml>
    </noscript>
    <![endif]-->
</head>
<body style="margin: 0; padding: 0; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #f4f7fa;">
    <table role="presentation" cellspacing="0" cellpadding="0" border="0" align="center" width="100%" style="max-width: 600px; margin: 0 auto;">
        <!-- Header -->
        <tr>
            <td style="padding: 40px 20px 30px 20px; text-align: center; background: linear-gradient(135deg, #0d9488 0%, #14b8a6 100%); border-radius: 16px 16px 0 0;">
                <table role="presentation" cellspacing="0" cellpadding="0" border="0" align="center">
                    <tr>
                        <td style="width: 60px; height: 60px; background-color: rgba(255, 255, 255, 0.2); border-radius: 12px; text-align: center; vertical-align: middle;">
                            <span style="font-size: 28px; font-weight: bold; color: #ffffff;">G</span>
                        </td>
                    </tr>
                </table>
                <h1 style="margin: 20px 0 0 0; font-size: 24px; font-weight: 600; color: #ffffff;">
                    ${appName}
                </h1>
            </td>
        </tr>
        
        <!-- Body -->
        <tr>
            <td style="padding: 40px 30px; background-color: #ffffff;">
                <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%">
                    <tr>
                        <td style="text-align: center;">
                            <!-- Lock Icon -->
                            <div style="width: 70px; height: 70px; margin: 0 auto 24px auto; background: linear-gradient(135deg, #f0fdfa 0%, #ccfbf1 100%); border-radius: 50%; display: flex; align-items: center; justify-content: center; line-height: 70px;">
                                <span style="font-size: 32px;">🔐</span>
                            </div>
                            
                            <h2 style="margin: 0 0 16px 0; font-size: 22px; font-weight: 600; color: #1e293b;">
                                Reset Your Password
                            </h2>
                            
                            <p style="margin: 0 0 30px 0; font-size: 15px; line-height: 1.6; color: #64748b;">
                                We received a request to reset your password. Use the verification code below to complete the process.
                            </p>
                            
                            <!-- OTP Box -->
                            <div style="margin: 0 auto 30px auto; padding: 24px 40px; background: linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%); border-radius: 12px; border: 2px dashed #e2e8f0;">
                                <p style="margin: 0 0 8px 0; font-size: 12px; text-transform: uppercase; letter-spacing: 1.5px; color: #94a3b8; font-weight: 600;">
                                    Verification Code
                                </p>
                                <p style="margin: 0; font-size: 36px; font-weight: 700; letter-spacing: 8px; color: #0d9488; font-family: 'Courier New', Courier, monospace;">
                                    ${otp}
                                </p>
                            </div>
                            
                            <!-- Timer Notice -->
                            <div style="margin: 0 0 30px 0; padding: 16px 20px; background-color: #fef3c7; border-radius: 8px; border-left: 4px solid #f59e0b;">
                                <p style="margin: 0; font-size: 14px; color: #92400e;">
                                    ⏱️ This code expires in <strong>10 minutes</strong>
                                </p>
                            </div>
                            
                            <p style="margin: 0; font-size: 14px; line-height: 1.6; color: #94a3b8;">
                                If you didn't request this password reset, please ignore this email or contact support if you have concerns.
                            </p>
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
        
        <!-- Footer -->
        <tr>
            <td style="padding: 30px; background-color: #f8fafc; border-radius: 0 0 16px 16px; border-top: 1px solid #e2e8f0;">
                <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%">
                    <tr>
                        <td style="text-align: center;">
                            <p style="margin: 0 0 10px 0; font-size: 13px; color: #64748b;">
                                This is an automated message from Glanz ${appName}
                            </p>
                            <p style="margin: 0; font-size: 12px; color: #94a3b8;">
                                © ${new Date().getFullYear()} Glanz. All rights reserved.
                            </p>
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
        
        <!-- Spacing -->
        <tr>
            <td style="height: 40px;"></td>
        </tr>
    </table>
</body>
</html>
`;
}

/**
 * Generate plain text email for password reset OTP (fallback)
 */
export function getPasswordResetEmailText(otp: string, appName: string = "Vendor Portal"): string {
    const upperAppName = appName.toUpperCase();
    return `
GLANZ ${upperAppName}
${"=".repeat(6 + upperAppName.length)}

Reset Your Password
--------------------

We received a request to reset your password. Use the verification code below to complete the process.

Your Verification Code: ${otp}

⏱️ This code expires in 10 minutes.

If you didn't request this password reset, please ignore this email or contact support if you have concerns.

---
This is an automated message from Glanz ${appName}
© ${new Date().getFullYear()} Glanz. All rights reserved.
`;
}
