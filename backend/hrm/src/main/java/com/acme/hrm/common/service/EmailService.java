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

    // 🆕 application.properties එකේ තියෙන username එක (noreply@ceylonmonik.lk) මෙතනට ගන්නවා
    @Value("${spring.mail.username}")
    private String fromEmail;

    @Async
    public void sendEmail(String to, String subject, String body) {
        try {
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");

            // 🆕 මේ පේළිය තමයි අඩුවෙලා තිබ්බේ! (යවන කෙනාගේ ලිපිනය)
            helper.setFrom(fromEmail);

            helper.setTo(to);
            helper.setSubject(subject);

            // ලස්සන HTML Template එකක්
            String htmlContent = "<div style=\"font-family: Arial, sans-serif; padding: 20px; color: #333;\">" +
                    "<h2 style=\"color: #2563eb;\">HRM System</h2>" +
                    "<hr style=\"border: 0; border-top: 1px solid #e5e7eb;\" />" +
                    "<p>" + body.replace("\n", "<br/>") + "</p>" +
                    "<br/>" +
                    "<p style=\"font-size: 12px; color: #6b7280;\">This is an automated message. Please do not reply.</p>" +
                    "</div>";

            helper.setText(htmlContent, true);

            mailSender.send(message);
            log.info("Email sent successfully to: {}", to);
        } catch (Exception e) {
            log.error("Failed to send email to: {}", to, e);
        }
    }
}