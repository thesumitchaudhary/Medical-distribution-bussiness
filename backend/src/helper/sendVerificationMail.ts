import { transporter } from "./sendMail.ts";
import { Verification_Email_Template } from "../template/sendVerifyMailTemplate.ts";

export const SendverificationCode = async (
  email: string,
  otp: string | number,
): Promise<string> => {
  try {
    const { EMAIL_USER, EMAIL_PASS } = process.env;

    if (!EMAIL_USER || !EMAIL_PASS) {
      throw new Error("EMAIL_USER and EMAIL_PASS must be configured");
    }

    const response = await transporter.sendMail({
      from: `"Business" <${EMAIL_USER}>`,
      to: email,
      subject: "Verify your Email",
      text: "Verify your Email",
      html: Verification_Email_Template(email, otp),
    });

    console.log("Email send successfully", response.messageId);
    return response.messageId;
  } catch (err) {
    console.error("Email error", err);
    throw err;
  }
};
