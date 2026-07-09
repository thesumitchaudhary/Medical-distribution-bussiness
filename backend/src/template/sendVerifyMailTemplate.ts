const htmlEntities: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

const escapeHtml = (value: string): string =>
  value.replace(/[&<>"']/g, (char) => htmlEntities[char] ?? char);

export const Verification_Email_Template = (
  email: string,
  verificationCode: string | number,
): string => {
  const safeEmail = escapeHtml(email);
  const safeVerificationCode = escapeHtml(String(verificationCode));

  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Verify Your Email | BISUPPLY</title>

  <style>
    body {
      margin: 0;
      padding: 0;
      background-color: #f4f8fb;
      font-family: Arial, Helvetica, sans-serif;
      color: #333333;
    }

    .container {
      max-width: 600px;
      margin: 40px auto;
      background: #ffffff;
      border-radius: 12px;
      overflow: hidden;
      box-shadow: 0 8px 25px rgba(0,0,0,0.08);
    }

    .header {
      background: linear-gradient(135deg, #0F9D58, #0B6E4F);
      padding: 35px 20px;
      text-align: center;
      color: white;
    }

    .logo {
      font-size: 34px;
      font-weight: bold;
      letter-spacing: 1px;
      margin-bottom: 8px;
    }

    .tagline {
      font-size: 14px;
      opacity: 0.9;
    }

    .content {
      padding: 35px 30px;
      line-height: 1.8;
      color: #555;
    }

    h2 {
      color: #0B6E4F;
      margin-top: 0;
      margin-bottom: 15px;
    }

    .verification-code {
      display: block;
      width: fit-content;
      margin: 30px auto;
      padding: 16px 40px;
      background: #E8F5E9;
      border: 2px dashed #0F9D58;
      border-radius: 10px;
      font-size: 32px;
      font-weight: bold;
      color: #0B6E4F;
      letter-spacing: 6px;
    }

    .note {
      background: #F5FDF8;
      border-left: 4px solid #0F9D58;
      padding: 15px;
      margin-top: 25px;
      border-radius: 6px;
      font-size: 14px;
      color: #555;
    }

    .footer {
      background: #f8f9fa;
      text-align: center;
      padding: 20px;
      color: #777;
      font-size: 13px;
      border-top: 1px solid #e6e6e6;
    }

    .footer strong {
      color: #0B6E4F;
    }

    @media only screen and (max-width: 600px) {
      .content {
        padding: 25px 20px;
      }

      .verification-code {
        font-size: 26px;
        letter-spacing: 4px;
        padding: 14px 25px;
      }

      .logo {
        font-size: 28px;
      }
    }
  </style>
</head>

<body>

  <div class="container">

    <div class="header">
      <div class="logo">BISUPPLY</div>
      <div class="tagline">
        Medical Store Supply Chain Management System
      </div>
    </div>

    <div class="content">

      <h2>Email Verification</h2>

      <p>Hello ${safeEmail},</p>

      <p>
        Welcome to <strong>BISUPPLY</strong>!
        Thank you for registering with our Medical Store Supply Chain platform.
      </p>

      <p>
        To complete your registration and secure your account, please verify your email address using the verification code below:
      </p>

      <div class="verification-code">
        ${safeVerificationCode}
      </div>

      <div class="note">
        <strong>Security Notice:</strong><br>
        This verification code is valid for a limited time. Please do not share it with anyone. BISUPPLY will never ask for your verification code.
      </div>

      <p style="margin-top:30px;">
        If you did not create a BISUPPLY account, you can safely ignore this email.
      </p>

      <p>
        Thank you for choosing <strong>BISUPPLY</strong>.
      </p>

    </div>

    <div class="footer">
      <strong>BISUPPLY</strong><br>
      Smart Medical Store Supply Chain Management<br><br>

      &copy; ${new Date().getFullYear()} BISUPPLY. All Rights Reserved.
    </div>

  </div>

</body>
</html>
`;
};
