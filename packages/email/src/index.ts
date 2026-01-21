/**
 * @glanz/email
 *
 * Email service package using Gmail SMTP for transactional emails
 */

export {
    sendPasswordResetOTP,
    sendEmail,
    sendOrderConfirmationEmail,
    sendOrderStatusUpdateEmail,
} from "./resend";
export { getPasswordResetEmailHtml, getPasswordResetEmailText } from "./templates/password-reset";
export {
    getOrderCreatedEmailHtml,
    getOrderCreatedEmailText,
    getOrderStatusUpdateEmailHtml,
    getOrderStatusUpdateEmailText,
    type OrderEmailData,
} from "./templates/order-notifications";