/**
 * @glanz/email
 *
 * Email service package using Resend for transactional emails
 */

export { sendPasswordResetOTP, sendEmail } from "./resend";
export { getPasswordResetEmailHtml, getPasswordResetEmailText } from "./templates/password-reset";
