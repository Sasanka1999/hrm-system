package com.acme.hrm.fleet.service;

import com.acme.hrm.employee.domain.Employee;
import com.acme.hrm.employee.repository.EmployeeRepository;
import com.acme.hrm.fleet.domain.MeterReading;
import com.acme.hrm.fleet.dto.MeterReadingRequest;
import com.acme.hrm.fleet.dto.MeterReadingResponse;
import com.acme.hrm.fleet.repository.MeterReadingRepository;
import com.acme.hrm.security.service.SecurityUtils;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.RestClient;
import org.springframework.web.multipart.MultipartFile;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Service
@RequiredArgsConstructor
public class MeterReadingService {

    private final MeterReadingRepository meterRepo;
    private final EmployeeRepository employeeRepo;

    // 🆕 application.properties එකෙන් API Key එක ගන්නවා
    @Value("${ocr.api.key}")
    private String ocrApiKey;

    @Transactional
    public void saveReading(MeterReadingRequest req) {
        Long employeeId = SecurityUtils.getCurrentUser().getEmployeeId();
        Employee employee = employeeRepo.findById(employeeId)
                .orElseThrow(() -> new RuntimeException("Employee not found"));

        MeterReading reading = MeterReading.builder()
                .employee(employee)
                .readingDate(req.readingDate() != null ? req.readingDate() : LocalDate.now())
                .odometerValue(req.odometerValue())
                .readingType(req.readingType() != null ? req.readingType() : "START")
                .photoUrl(req.photoUrl())
                .isAiVerified(req.odometerValue() != null)
                .build();

        meterRepo.save(reading);
    }

    @Transactional(readOnly = true)
    public List<MeterReadingResponse> getAllReadings() {
        return meterRepo.findAll().stream()
                .map(m -> new MeterReadingResponse(
                        m.getId(),
                        m.getEmployee().getId(),
                        m.getEmployee().getFirstName() + " " + m.getEmployee().getLastName(),
                        m.getReadingDate(),
                        m.getReadingType(),
                        m.getOdometerValue(),
                        m.getPhotoUrl(),
                        m.isAiVerified()
                )).toList();
    }

    // 🆕 AI OCR Function එක (Fixed)
    public String extractOdometerValue(MultipartFile file) {
        try {
            RestClient restClient = RestClient.create();

            MultiValueMap<String, Object> body = new LinkedMultiValueMap<>();
            body.add("file", new ByteArrayResource(file.getBytes()) {
                @Override
                public String getFilename() {
                    return "odometer.jpg";
                }
            });
            body.add("apikey", ocrApiKey);
            body.add("language", "eng");
            body.add("isOverlayRequired", "false");

            // 🆕 මෙතන තමයි වැරැද්ද තිබ්බේ. bodyToMap() වෙනුවට body(Map.class) දැම්මා
            Map response = restClient.post()
                    .uri("https://api.ocr.space/parse/image")
                    .contentType(MediaType.MULTIPART_FORM_DATA)
                    .body(body)
                    .retrieve()
                    .body(Map.class);

            if (response != null && response.containsKey("ParsedResults")) {
                List<Map<String, Object>> results = (List<Map<String, Object>>) response.get("ParsedResults");
                if (!results.isEmpty()) {
                    String text = (String) results.get(0).get("ParsedText");

                    // කියවගත්තු අකුරු අතරින් ලොකුම අංකය වෙන් කරගන්නවා
                    Pattern pattern = Pattern.compile("\\d+");
                    Matcher matcher = pattern.matcher(text);
                    String largestNumber = "";
                    while (matcher.find()) {
                        String num = matcher.group();
                        if (num.length() > largestNumber.length()) {
                            largestNumber = num;
                        }
                    }
                    return largestNumber;
                }
            }
            return "";
        } catch (Exception e) {
            System.err.println("OCR Error: " + e.getMessage());
            return "";
        }
    }
}