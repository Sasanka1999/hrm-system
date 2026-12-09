
package com.acme.hrm.common.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

import jakarta.mail.internet.MimeMessage;

@Slf4j
@Service
@RequiredArgsConstructor
public class EmailService {

    private final JavaMailSender mailSender;

    @Value("${spring.mail.username}")
    private String fromEmail;

    // Existing email calls remain compatible.
    @Async
    public void sendEmail(String to, String subject, String body) {
        sendEmailInternal(to, subject, body, "HRM System");
    }

    // Company-branded emails.
    @Async
    public void sendEmail(String to, String subject, String body, String companyName) {
        sendEmailInternal(to, subject, body, companyName);
    }

    private void sendEmailInternal(
            String to,
            String subject,
            String body,
            String companyName
    ) {
        try {
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper =
                    new MimeMessageHelper(message, true, "UTF-8");

            helper.setFrom(fromEmail);
            helper.setTo(to);
            helper.setSubject(subject);

            String safeCompanyName = escapeHtml(
                    companyName == null || companyName.isBlank()
                            ? "Monik Group of Companies"
                            : companyName
            );

            String safeBody = escapeHtml(body == null ? "" : body)
                    .replace("\r\n", "\n")
                    .replace("\n", "<br/>");

            String htmlContent =
                    "<div style=\"font-family: Arial, sans-serif; " +
                            "max-width: 650px; margin: auto; padding: 25px; color: #333;\">" +

                            "<h2 style=\"color: #1e40af; margin-bottom: 20px;\">" +
                            safeCompanyName +
                            "</h2>" +

                            "<hr style=\"border: 0; border-top: 1px solid #e5e7eb;\"/>" +

                            "<div style=\"font-size: 14px; line-height: 1.7; padding: 15px 0;\">" +
                            safeBody +
                            "</div>" +

                            "<hr style=\"border: 0; border-top: 1px solid #e5e7eb;\"/>" +

                            "<p style=\"font-size: 12px; color: #6b7280;\">" +
                            "This is an automated message. Please do not reply." +
                            "</p>" +

                            "</div>";

            helper.setText(htmlContent, true);
            mailSender.send(message);

            log.info("Email sent successfully to: {}", to);

        } catch (Exception e) {
            log.error("Failed to send email to: {}", to, e);
        }
    }

    private String escapeHtml(String value) {
        return value
                .replace("&", "&amp;")
                .replace("<", "&lt;")
                .replace(">", "&gt;")
                .replace("\"", "&quot;")
                .replace("'", "&#39;");
    }
}
