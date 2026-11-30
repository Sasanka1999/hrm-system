package com.acme.hrm.payroll.service;

import com.acme.hrm.organization.domain.Company;
import com.acme.hrm.payroll.domain.Payslip;
import com.acme.hrm.payroll.repository.PayslipRepository;
import com.lowagie.text.*;
import com.lowagie.text.pdf.PdfPCell;
import com.lowagie.text.pdf.PdfPTable;
import com.lowagie.text.pdf.PdfWriter;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.awt.Color;
import java.io.ByteArrayOutputStream;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.text.NumberFormat;
import java.time.format.DateTimeFormatter;
import java.util.Locale;

@Service
@RequiredArgsConstructor
public class PayslipPdfService {

    private final PayslipRepository payslipRepo;

    private static final String[] MONTHS = {
            "January", "February", "March", "April", "May", "June",
            "July", "August", "September", "October", "November", "December"
    };

    private static final Color HEADER_BG = new Color(31, 41, 55);      // slate-800
    private static final Color MUTED = new Color(107, 114, 128);       // gray-500
    private static final Color TEXT = new Color(17, 24, 39);           // gray-900
    private static final Color BORDER_COLOR = new Color(209, 213, 219); // gray-300
    private static final Color LIGHT_BG = new Color(243, 244, 246);    // gray-100

    // ==================== Font helpers (OpenPDF 2.x compatible) ====================
    private static Font bold(float size, Color color) {
        return FontFactory.getFont(FontFactory.HELVETICA_BOLD, size, color);
    }

    private static Font regular(float size, Color color) {
        return FontFactory.getFont(FontFactory.HELVETICA, size, color);
    }

    @Transactional(readOnly = true)
    public byte[] generatePayslipPdf(Long payslipId) {
        Payslip p = payslipRepo.findById(payslipId)
                .orElseThrow(() -> new RuntimeException("Payslip not found: " + payslipId));

        // Touch lazy associations while session is open
        Company company = p.getPayrollRun().getCompany();

        try (ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            Document doc = new Document(PageSize.A4, 40, 40, 36, 40);
            PdfWriter.getInstance(doc, out);
            doc.open();
            buildDocument(doc, p, company);
            doc.close();
            return out.toByteArray();
        } catch (Exception e) {
            throw new RuntimeException("Failed to generate payslip PDF: " + e.getMessage(), e);
        }
    }

    private void buildDocument(Document doc, Payslip p, Company company) throws DocumentException {
        String currency = (company != null && company.getCurrencyCode() != null)
                ? company.getCurrencyCode() : "LKR";

        // ==================== HEADER ====================
        PdfPTable header = new PdfPTable(1);
        header.setWidthPercentage(100);

        PdfPCell headerCell = new PdfPCell();
        headerCell.setBorder(Rectangle.NO_BORDER);
        headerCell.setPaddingBottom(6f);

        Paragraph companyName = new Paragraph(
                nvl(company != null ? company.getName() : "Company"),
                bold(18f, TEXT));
        companyName.setAlignment(Element.ALIGN_CENTER);
        headerCell.addElement(companyName);

        if (company != null) {
            StringBuilder addr = new StringBuilder();
            if (company.getAddressLine1() != null) addr.append(company.getAddressLine1());
            if (company.getAddressLine2() != null) {
                if (addr.length() > 0) addr.append(", ");
                addr.append(company.getAddressLine2());
            }
            if (company.getCity() != null) {
                if (addr.length() > 0) addr.append(", ");
                addr.append(company.getCity());
            }
            if (addr.length() > 0) {
                Paragraph addrPara = new Paragraph(addr.toString(), regular(9f, MUTED));
                addrPara.setAlignment(Element.ALIGN_CENTER);
                headerCell.addElement(addrPara);
            }
            StringBuilder meta = new StringBuilder();
            if (company.getTaxNo() != null) meta.append("Tax No: ").append(company.getTaxNo());
            if (company.getRegistrationNo() != null) {
                if (meta.length() > 0) meta.append("  |  ");
                meta.append("Reg No: ").append(company.getRegistrationNo());
            }
            if (meta.length() > 0) {
                Paragraph metaPara = new Paragraph(meta.toString(), regular(8f, MUTED));
                metaPara.setAlignment(Element.ALIGN_CENTER);
                headerCell.addElement(metaPara);
            }
        }

        header.addCell(headerCell);
        doc.add(header);

        // Divider
        PdfPTable divider = new PdfPTable(1);
        divider.setWidthPercentage(100);
        PdfPCell dividerCell = new PdfPCell();
        dividerCell.setBorder(Rectangle.BOTTOM);
        dividerCell.setBorderWidthBottom(2f);
        dividerCell.setBorderColor(BORDER_COLOR);
        dividerCell.setFixedHeight(2f);
        divider.addCell(dividerCell);
        doc.add(divider);
        doc.add(new Paragraph(" "));

        // ==================== TITLE ====================
        Paragraph title = new Paragraph("EMPLOYEE PAYSLIP", bold(14f, TEXT));
        title.setAlignment(Element.ALIGN_CENTER);
        doc.add(title);

        int mIdx = Math.max(0, Math.min(11, p.getPayrollRun().getPeriodMonth() - 1));
        Paragraph period = new Paragraph(
                "For the month of " + MONTHS[mIdx] + " " + p.getPayrollRun().getPeriodYear(),
                regular(10f, MUTED));
        period.setAlignment(Element.ALIGN_CENTER);
        period.setSpacingAfter(14f);
        doc.add(period);

        // ==================== EMPLOYEE INFO GRID ====================
        PdfPTable info = new PdfPTable(4);
        info.setWidthPercentage(100);
        info.setWidths(new float[]{2f, 3f, 2f, 3f});
        info.setSpacingAfter(12f);

        addInfoPair(info, "Employee No", nvl(p.getEmpNo()));
        addInfoPair(info, "Name", nvl(p.getEmployeeName()));
        addInfoPair(info, "Designation", nvl(p.getDesignation()));
        addInfoPair(info, "Department", nvl(p.getDepartment()));
        addInfoPair(info, "Payment Method",
                nvl(p.getPaymentMethod() != null ? p.getPaymentMethod() : "Bank Transfer"));
        addInfoPair(info, "Payment Ref", nvl(p.getPaymentReference()));

        doc.add(info);

        // ==================== EARNINGS & DEDUCTIONS ====================
        PdfPTable tablesWrapper = new PdfPTable(2);
        tablesWrapper.setWidthPercentage(100);
        tablesWrapper.setWidths(new float[]{1f, 1f});
        tablesWrapper.setSpacingAfter(12f);

        // Earnings
        PdfPTable earnings = new PdfPTable(2);
        earnings.setWidthPercentage(100);
        earnings.setWidths(new float[]{5f, 3f});

        addTableHeader(earnings, "EARNINGS", "AMOUNT (" + currency + ")");
        addAmountRow(earnings, "Basic Salary", p.getBasicSalary());
        addAmountRowIfPositive(earnings, "House Rent Allowance", p.getHra());
        addAmountRowIfPositive(earnings, "Transport Allowance", p.getTransportAllowance());
        addAmountRowIfPositive(earnings, "Other Allowances", p.getOtherAllowances());
        addAmountRowIfPositive(earnings, "Overtime Pay", p.getOvertimePay());
        addTotalRow(earnings, "GROSS SALARY", p.getGrossSalary());

        PdfPCell earnCell = new PdfPCell(earnings);
        earnCell.setBorder(Rectangle.NO_BORDER);
        earnCell.setPaddingRight(6f);
        tablesWrapper.addCell(earnCell);

        // Deductions
        PdfPTable deductions = new PdfPTable(2);
        deductions.setWidthPercentage(100);
        deductions.setWidths(new float[]{5f, 3f});

        addTableHeader(deductions, "DEDUCTIONS", "AMOUNT (" + currency + ")");

        String epfRate = (p.getEpfEmployeeRate() != null)
                ? " (" + p.getEpfEmployeeRate().stripTrailingZeros().toPlainString() + "%)"
                : "";
        addAmountRow(deductions, "EPF - Employee" + epfRate, p.getEpfEmployee());
        addAmountRowIfPositive(deductions, "PAYE Tax", p.getPayeTax());
        addAmountRowIfPositive(deductions, "Welfare", p.getWelfareDeduction());
        addAmountRowIfPositive(deductions, "Loan / Advance", p.getLoanDeduction());
        if (p.getCustomDeduction() != null
                && p.getCustomDeduction().compareTo(BigDecimal.ZERO) > 0) {
            String label = "Other Deductions";
            if (p.getCustomDeductionNotes() != null && !p.getCustomDeductionNotes().isBlank()) {
                label += " (" + p.getCustomDeductionNotes() + ")";
            }
            addAmountRow(deductions, label, p.getCustomDeduction());
        }
        addTotalRow(deductions, "TOTAL DEDUCTIONS", p.getTotalDeductions());

        PdfPCell deductCell = new PdfPCell(deductions);
        deductCell.setBorder(Rectangle.NO_BORDER);
        deductCell.setPaddingLeft(6f);
        tablesWrapper.addCell(deductCell);

        doc.add(tablesWrapper);

        // ==================== NET PAY HIGHLIGHT ====================
        PdfPTable netBox = new PdfPTable(2);
        netBox.setWidthPercentage(100);
        netBox.setWidths(new float[]{3f, 2f});
        netBox.setSpacingAfter(14f);

        PdfPCell netLabelCell = new PdfPCell(new Phrase("NET PAY (Take Home)",
                bold(12f, Color.WHITE)));
        netLabelCell.setBackgroundColor(HEADER_BG);
        netLabelCell.setPadding(12f);
        netLabelCell.setBorder(Rectangle.NO_BORDER);
        netLabelCell.setVerticalAlignment(Element.ALIGN_MIDDLE);
        netBox.addCell(netLabelCell);

        PdfPCell netAmountCell = new PdfPCell(new Phrase(
                currency + " " + fmt(p.getNetPay()),
                bold(14f, Color.WHITE)));
        netAmountCell.setBackgroundColor(HEADER_BG);
        netAmountCell.setPadding(12f);
        netAmountCell.setBorder(Rectangle.NO_BORDER);
        netAmountCell.setHorizontalAlignment(Element.ALIGN_RIGHT);
        netAmountCell.setVerticalAlignment(Element.ALIGN_MIDDLE);
        netBox.addCell(netAmountCell);

        doc.add(netBox);

        // ==================== EMPLOYER CONTRIBUTIONS ====================
        Paragraph empTitle = new Paragraph("EMPLOYER CONTRIBUTIONS (For Information)",
                bold(9f, MUTED));
        empTitle.setSpacingAfter(6f);
        doc.add(empTitle);

        PdfPTable empTable = new PdfPTable(4);
        empTable.setWidthPercentage(100);
        empTable.setWidths(new float[]{3f, 2f, 3f, 2f});
        empTable.setSpacingAfter(14f);

        String epfERate = (p.getEpfEmployerRate() != null)
                ? " (" + p.getEpfEmployerRate().stripTrailingZeros().toPlainString() + "%)" : "";
        String etfERate = (p.getEtfEmployerRate() != null)
                ? " (" + p.getEtfEmployerRate().stripTrailingZeros().toPlainString() + "%)" : "";

        addInfoPair(empTable, "EPF Employer" + epfERate, fmt(p.getEpfEmployer()));
        addInfoPair(empTable, "ETF Employer" + etfERate, fmt(p.getEtfEmployer()));
        addInfoPair(empTable, "Welfare Employer", fmt(p.getWelfareEmployer()));
        addInfoPair(empTable, "Cost to Company", currency + " " + fmt(p.getCostToCompany()));

        doc.add(empTable);

        // ==================== FOOTER ====================
        PdfPTable footer = new PdfPTable(1);
        footer.setWidthPercentage(100);
        PdfPCell footerCell = new PdfPCell();
        footerCell.setBorder(Rectangle.TOP);
        footerCell.setBorderWidthTop(1f);
        footerCell.setBorderColor(BORDER_COLOR);
        footerCell.setPaddingTop(8f);

        Paragraph footerText = new Paragraph(
                "This is a computer-generated payslip and does not require a signature.\n"
                        + "Generated on " + java.time.LocalDateTime.now()
                        .format(DateTimeFormatter.ofPattern("dd MMM yyyy, HH:mm", Locale.ENGLISH)),
                regular(8f, MUTED));
        footerText.setAlignment(Element.ALIGN_CENTER);
        footerCell.addElement(footerText);
        footer.addCell(footerCell);
        doc.add(footer);
    }

    // ==================== HELPERS ====================

    private static String nvl(String s) {
        return (s == null || s.isBlank()) ? "-" : s;
    }

    private static String fmt(BigDecimal value) {
        if (value == null) value = BigDecimal.ZERO;
        NumberFormat nf = NumberFormat.getNumberInstance(Locale.US);
        nf.setMinimumFractionDigits(2);
        nf.setMaximumFractionDigits(2);
        return nf.format(value.setScale(2, RoundingMode.HALF_UP));
    }

    private void addInfoPair(PdfPTable table, String label, String value) {
        PdfPCell labelCell = new PdfPCell(new Phrase(label, regular(8f, MUTED)));
        labelCell.setBorder(Rectangle.NO_BORDER);
        labelCell.setPaddingTop(3f);
        labelCell.setPaddingBottom(3f);

        PdfPCell valueCell = new PdfPCell(new Phrase(value, bold(9f, TEXT)));
        valueCell.setBorder(Rectangle.NO_BORDER);
        valueCell.setPaddingTop(3f);
        valueCell.setPaddingBottom(3f);

        table.addCell(labelCell);
        table.addCell(valueCell);
    }

    private void addTableHeader(PdfPTable table, String left, String right) {
        PdfPCell leftCell = new PdfPCell(new Phrase(left, bold(9f, Color.WHITE)));
        leftCell.setBackgroundColor(HEADER_BG);
        leftCell.setPadding(6f);
        leftCell.setBorder(Rectangle.NO_BORDER);

        PdfPCell rightCell = new PdfPCell(new Phrase(right, bold(9f, Color.WHITE)));
        rightCell.setBackgroundColor(HEADER_BG);
        rightCell.setPadding(6f);
        rightCell.setBorder(Rectangle.NO_BORDER);
        rightCell.setHorizontalAlignment(Element.ALIGN_RIGHT);

        table.addCell(leftCell);
        table.addCell(rightCell);
    }

    private void addAmountRow(PdfPTable table, String label, BigDecimal amount) {
        PdfPCell labelCell = new PdfPCell(new Phrase(label, regular(9f, TEXT)));
        labelCell.setBorder(Rectangle.BOTTOM);
        labelCell.setBorderColor(BORDER_COLOR);
        labelCell.setPadding(5f);

        PdfPCell valueCell = new PdfPCell(new Phrase(fmt(amount), regular(9f, TEXT)));
        valueCell.setBorder(Rectangle.BOTTOM);
        valueCell.setBorderColor(BORDER_COLOR);
        valueCell.setPadding(5f);
        valueCell.setHorizontalAlignment(Element.ALIGN_RIGHT);

        table.addCell(labelCell);
        table.addCell(valueCell);
    }

    private void addAmountRowIfPositive(PdfPTable table, String label, BigDecimal amount) {
        if (amount != null && amount.compareTo(BigDecimal.ZERO) > 0) {
            addAmountRow(table, label, amount);
        }
    }

    private void addTotalRow(PdfPTable table, String label, BigDecimal amount) {
        PdfPCell labelCell = new PdfPCell(new Phrase(label, bold(9f, TEXT)));
        labelCell.setBackgroundColor(LIGHT_BG);
        labelCell.setBorder(Rectangle.TOP);
        labelCell.setBorderWidthTop(1.5f);
        labelCell.setBorderColor(BORDER_COLOR);
        labelCell.setPadding(6f);

        PdfPCell valueCell = new PdfPCell(new Phrase(fmt(amount), bold(9f, TEXT)));
        valueCell.setBackgroundColor(LIGHT_BG);
        valueCell.setBorder(Rectangle.TOP);
        valueCell.setBorderWidthTop(1.5f);
        valueCell.setBorderColor(BORDER_COLOR);
        valueCell.setPadding(6f);
        valueCell.setHorizontalAlignment(Element.ALIGN_RIGHT);

        table.addCell(labelCell);
        table.addCell(valueCell);
    }
}