package com.acme.hrm.employee.service;

import com.acme.hrm.employee.domain.Employee;
import com.acme.hrm.employee.domain.EmployeeLanguage;
import com.acme.hrm.employee.domain.EmployeeSkill;
import com.acme.hrm.employee.dto.EmployeeAnalyticsResponse;
import com.acme.hrm.employee.dto.EmployeeAnalyticsResponse.DeptStats;
import com.acme.hrm.employee.dto.EmployeeAnalyticsResponse.NameCount;
import com.acme.hrm.employee.repository.EmployeeRepository;
import com.acme.hrm.organization.dto.CompanyResponse;
import com.acme.hrm.organization.service.CompanyService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.Period;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class EmployeeAnalyticsService {

    private final EmployeeRepository employeeRepository;
    private final CompanyService companyService; // 🆕 Inject කරගන්නවා

    @Transactional(readOnly = true)
    public EmployeeAnalyticsResponse getAnalytics() {
        // 🆕 1. ලොග් වෙච්ච කෙනාට අදාළ Companies ටික ගන්නවා
        List<CompanyResponse> allowedCompanies = companyService.getAllCompanies();
        Set<Long> allowedCompanyIds = allowedCompanies.stream()
                .map(CompanyResponse::id)
                .collect(Collectors.toSet());

        // 🆕 2. ඒ Companies වල ඉන්න Employees විතරක් Filter කරනවා
        List<Employee> employees = employeeRepository.findAll().stream()
                .filter(e -> !e.isDeleted() && e.isActive())
                .filter(e -> e.getCompany() != null && allowedCompanyIds.contains(e.getCompany().getId()))
                .toList();

        int total = employees.size();

        // 3. Basic Counts (Gender)
        int maleCount = (int) employees.stream().filter(e -> "MALE".equals(genderOf(e))).count();
        int femaleCount = (int) employees.stream().filter(e -> "FEMALE".equals(genderOf(e))).count();
        int otherCount = total - maleCount - femaleCount;

        // 4. Ages & Retirement
        List<Integer> ages = employees.stream()
                .map(this::ageOf)
                .filter(Objects::nonNull)
                .toList();

        int avgAge = ages.isEmpty() ? 0 : (int) Math.round(ages.stream().mapToInt(i -> i).average().orElse(0));
        int retirementRisk = (int) ages.stream().filter(a -> a >= 55).count();

        // 5. Gender Distribution
        List<NameCount> genderDist = List.of(
                new NameCount("Male", maleCount),
                new NameCount("Female", femaleCount),
                new NameCount("Other", otherCount)
        );

        // 6. Age Distribution
        int[][] ranges = {{20,25},{26,30},{31,35},{36,40},{41,45},{46,50},{51,55},{56,60},{61,200}};
        String[] labels = {"20-25","26-30","31-35","36-40","41-45","46-50","51-55","56-60","60+"};
        List<NameCount> ageDist = new ArrayList<>();
        for (int i = 0; i < ranges.length; i++) {
            final int min = ranges[i][0], max = ranges[i][1];
            int cnt = (int) ages.stream().filter(a -> a >= min && a <= max).count();
            ageDist.add(new NameCount(labels[i], cnt));
        }

        // 7. Education Distribution
        Map<String, Long> eduMap = employees.stream()
                .collect(Collectors.groupingBy(
                        e -> e.getHighestEducationLevel() == null ? "Unknown" : e.getHighestEducationLevel(),
                        Collectors.counting()));
        List<NameCount> eduDist = eduMap.entrySet().stream()
                .map(en -> new NameCount(en.getKey(), en.getValue().intValue()))
                .sorted(Comparator.comparing(NameCount::value).reversed())
                .toList();

        // 8. Employment Type Distribution
        Map<String, Long> empTypeMap = employees.stream()
                .collect(Collectors.groupingBy(
                        e -> e.getEmploymentType() == null ? "UNKNOWN" : e.getEmploymentType(),
                        Collectors.counting()));
        List<NameCount> empTypeDist = empTypeMap.entrySet().stream()
                .map(en -> new NameCount(en.getKey(), en.getValue().intValue()))
                .toList();

        // 9. Retirement Forecast
        List<NameCount> retForecast = new ArrayList<>();
        String[] retLabels = {"≤ 1 Yr","1-2 Yrs","2-3 Yrs","3-4 Yrs","4-5 Yrs","5+ Yrs"};
        double[][] retRanges = {{0,1},{1.01,2},{2.01,3},{3.01,4},{4.01,5},{5.01,100}};
        for (int i = 0; i < retRanges.length; i++) {
            final double min = retRanges[i][0], max = retRanges[i][1];
            int cnt = 0;
            for (Employee e : employees) {
                Integer a = ageOf(e);
                if (a != null) {
                    int yearsToRet = Math.max(0, 60 - a);
                    if (yearsToRet >= min && yearsToRet <= max) cnt++;
                }
            }
            retForecast.add(new NameCount(retLabels[i], cnt));
        }

        // 10. Department Breakdown
        Map<String, List<Employee>> deptMap = employees.stream()
                .collect(Collectors.groupingBy(
                        e -> e.getDepartment() == null ? "Unassigned" : e.getDepartment().getName()));
        List<DeptStats> deptStats = deptMap.entrySet().stream()
                .map(en -> {
                    List<Employee> emps = en.getValue();
                    List<Integer> deptAges = emps.stream().map(this::ageOf).filter(Objects::nonNull).toList();
                    List<Integer> deptExp = emps.stream().map(Employee::getTotalExperienceYears).filter(Objects::nonNull).toList();
                    return new DeptStats(
                            en.getKey(),
                            emps.size(),
                            (int) emps.stream().filter(e -> "MALE".equals(genderOf(e))).count(),
                            (int) emps.stream().filter(e -> "FEMALE".equals(genderOf(e))).count(),
                            deptAges.isEmpty() ? 0 : (int) Math.round(deptAges.stream().mapToInt(i -> i).average().orElse(0)),
                            deptExp.isEmpty() ? 0 : (int) Math.round(deptExp.stream().mapToInt(i -> i).average().orElse(0))
                    );
                })
                .sorted(Comparator.comparing(DeptStats::count).reversed())
                .toList();

        // 11. Top Skills (Limit to 10)
        Map<String, Long> skillMap = employees.stream()
                .flatMap(e -> e.getSkills().stream())
                .collect(Collectors.groupingBy(EmployeeSkill::getSkillName, Collectors.counting()));
        List<NameCount> topSkills = skillMap.entrySet().stream()
                .map(en -> new NameCount(en.getKey(), en.getValue().intValue()))
                .sorted(Comparator.comparing(NameCount::value).reversed())
                .limit(10)
                .toList();

        // 12. Language Distribution
        Map<String, Long> langMap = employees.stream()
                .flatMap(e -> e.getLanguages().stream())
                .collect(Collectors.groupingBy(EmployeeLanguage::getLanguage, Collectors.counting()));
        List<NameCount> langDist = langMap.entrySet().stream()
                .map(en -> new NameCount(en.getKey(), en.getValue().intValue()))
                .sorted(Comparator.comparing(NameCount::value).reversed())
                .toList();

        // 13. Branch Distribution
        Map<String, Long> branchMap = employees.stream()
                .collect(Collectors.groupingBy(
                        e -> e.getBranch() == null ? "Unassigned" : e.getBranch().getName(),
                        Collectors.counting()));
        List<NameCount> branchDist = branchMap.entrySet().stream()
                .map(en -> new NameCount(en.getKey(), en.getValue().intValue()))
                .sorted(Comparator.comparing(NameCount::value).reversed())
                .toList();

        // Build Final Response
        return new EmployeeAnalyticsResponse(
                total, maleCount, femaleCount, avgAge, retirementRisk,
                genderDist, ageDist, eduDist, empTypeDist, retForecast, deptStats,
                topSkills, langDist, branchDist
        );
    }

    // Helpers
    private Integer ageOf(Employee e) {
        if (e.getDateOfBirth() == null) return null;
        return Period.between(e.getDateOfBirth(), LocalDate.now()).getYears();
    }

    private String genderOf(Employee e) {
        return e.getGender() == null ? null : e.getGender().name();
    }
}